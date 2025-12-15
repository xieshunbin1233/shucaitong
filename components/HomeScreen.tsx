import React, { useMemo, useState } from 'react';
import { StorageService } from '../services/storage';
import { RecordStatus, Product } from '../types';
import { Package, Scale, Activity, Star } from 'lucide-react';

// Predefined colors for chart differentiation
const CHART_COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const HomeScreen: React.FC = () => {
  const [chartRange, setChartRange] = useState<'today' | 'week'>('week'); // Default to week
  const records = StorageService.getRecords();
  const products = StorageService.getProducts();
  
  const stats = useMemo(() => {
    // 1. Unpriced Breakdown
    const unpriced = records.filter(r => r.status === RecordStatus.UNPRICED);
    const breakdownMap: Record<string, { pid: string, grade: number, weight: number, count: number }> = {};
    
    unpriced.forEach(r => {
      const key = `${r.productId}_${r.qualityGrade}`;
      if (!breakdownMap[key]) {
        breakdownMap[key] = { 
          pid: r.productId, 
          grade: r.qualityGrade || 0, 
          weight: 0, 
          count: 0 
        };
      }
      breakdownMap[key].weight += r.netWeight;
      breakdownMap[key].count += 1;
    });

    const breakdownList = Object.values(breakdownMap).map(item => ({
      ...item,
      productName: products.find(p => p.id === item.pid)?.name || '未知'
    })).sort((a, b) => b.weight - a.weight);

    const totalUnpricedWeight = unpriced.reduce((sum, r) => sum + r.netWeight, 0);

    // 2. Chart Data Processing
    // Structure: [TimeSlot] -> { [productId]: weight }
    const chartData: Array<Record<string, number>> = [];
    const chartLabels: string[] = [];
    const productTotals: Record<string, number> = {}; 

    const now = new Date();

    if (chartRange === 'today') {
        const todayStart = new Date(now.setHours(0,0,0,0)).getTime();
        const todayRecords = records.filter(r => r.createdAt >= todayStart && r.status !== RecordStatus.PAYMENT);
        
        // Init 24 hours
        for(let i=0; i<24; i++) {
            chartData.push({});
            chartLabels.push(`${i}:00`);
        }

        todayRecords.forEach(r => {
            const hour = new Date(r.createdAt).getHours();
            const pid = r.productId;
            if (!chartData[hour][pid]) chartData[hour][pid] = 0;
            chartData[hour][pid] += r.netWeight;
            
            if (!productTotals[pid]) productTotals[pid] = 0;
            productTotals[pid] += r.netWeight;
        });
    } else {
        // Last 7 Days
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = `${d.getMonth() + 1}/${d.getDate()}`; // MM/DD
            chartLabels.push(dateStr);
            chartData.push({});
            
            const startOfDay = new Date(d.setHours(0,0,0,0)).getTime();
            const endOfDay = new Date(d.setHours(23,59,59,999)).getTime();
            
            const daysRecords = records.filter(r => 
                r.createdAt >= startOfDay && 
                r.createdAt <= endOfDay && 
                r.status !== RecordStatus.PAYMENT
            );

            daysRecords.forEach(r => {
                const pid = r.productId;
                if (!chartData[chartData.length - 1][pid]) chartData[chartData.length - 1][pid] = 0;
                chartData[chartData.length - 1][pid] += r.netWeight;

                if (!productTotals[pid]) productTotals[pid] = 0;
                productTotals[pid] += r.netWeight;
            });
        }
    }

    return {
      unpricedCount: breakdownList.length,
      unpricedWeight: totalUnpricedWeight,
      breakdownList,
      chartData,
      chartLabels,
      productTotals,
    };
  }, [records, products, chartRange]);

  // Stacked Bar Chart Component
  const StackedBarChart = () => {
    const data = stats.chartData;
    // Calculate max total weight per column for scaling
    const maxVal = Math.max(
      ...data.map(group => (Object.values(group) as number[]).reduce((a, b) => a + b, 0)),
      10 // Minimum scale
    );

    const activeProducts = Object.keys(stats.productTotals)
      .sort((a, b) => stats.productTotals[b] - stats.productTotals[a]) // Sort by volume
      .slice(0, 6); // Take top 6 for colors

    return (
      <div className="w-full mt-4">
         {/* Chart Area */}
         <div className="flex items-end justify-between h-[180px] gap-2 pt-4 pb-2 border-b border-slate-200">
            {data.map((group, idx) => {
               if (chartRange === 'today' && (idx < 6 || idx > 20)) {
                   if (idx % 4 !== 0) return null;
               }
               if (chartRange === 'today' && idx < 4) return null; 
               
               const total = (Object.values(group) as number[]).reduce((a, b) => a + b, 0);
               const heightPct = (total / maxVal) * 100;
               
               return (
                 <div key={idx} className="flex-1 flex flex-col justify-end h-full relative group">
                    <div className="w-full flex flex-col justify-end rounded-t-md overflow-hidden min-w-[12px]" style={{ height: `${heightPct}%` }}>
                       {activeProducts.map((pid, colorIdx) => {
                          const w = group[pid] || 0;
                          if (w === 0) return null;
                          const segmentH = (w / total) * 100; 
                          return (
                            <div 
                              key={pid} 
                              style={{ 
                                height: `${segmentH}%`, 
                                backgroundColor: CHART_COLORS[colorIdx % CHART_COLORS.length] 
                              }} 
                            />
                          );
                       })}
                    </div>
                    {/* Tooltip for total */}
                    {total > 0 && (
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-bold text-slate-600 bg-slate-100 px-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                        {total.toFixed(0)}
                      </div>
                    )}
                 </div>
               );
            })}
         </div>
         
         {/* X Axis Labels */}
         <div className="flex justify-between text-xs font-bold text-slate-500 mt-2 px-1">
            {chartRange === 'today' ? (
                <>
                    <span>04:00</span>
                    <span>10:00</span>
                    <span>16:00</span>
                    <span>22:00</span>
                </>
            ) : (
                stats.chartLabels.map((l, i) => <span key={i}>{l}</span>)
            )}
         </div>

         {/* Legend */}
         <div className="flex flex-wrap gap-4 mt-5 justify-center">
            {activeProducts.map((pid, idx) => (
              <div key={pid} className="flex items-center gap-2">
                 <div className="w-3 h-3 rounded-full" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                 <span className="text-sm text-slate-700 font-bold">
                   {products.find(p => p.id === pid)?.name}
                 </span>
              </div>
            ))}
         </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-24">
      
      {/* Chart Card */}
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200">
         <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2">
               <Activity className="w-6 h-6 text-green-600" />
               <h3 className="text-lg font-extrabold text-slate-800">收购走势</h3>
            </div>
            
            {/* Range Toggle */}
            <div className="flex bg-slate-100 rounded-lg p-1">
                <button 
                    onClick={() => setChartRange('today')}
                    className={`px-4 py-1.5 text-xs font-bold rounded-md transition ${chartRange === 'today' ? 'bg-white shadow text-green-800' : 'text-slate-400'}`}
                >
                    今日
                </button>
                <button 
                    onClick={() => setChartRange('week')}
                    className={`px-4 py-1.5 text-xs font-bold rounded-md transition ${chartRange === 'week' ? 'bg-white shadow text-green-800' : 'text-slate-400'}`}
                >
                    近7天
                </button>
            </div>
         </div>
         <StackedBarChart />
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Unpriced Categories Card */}
        <div className="bg-white rounded-3xl p-5 shadow-sm border-l-4 border-l-green-400 border border-slate-100 flex flex-col justify-between">
            <div className="flex items-start justify-between mb-2">
                <div className="p-3 bg-green-50 rounded-2xl text-green-600">
                   <Package className="w-8 h-8" />
                </div>
            </div>
            <div>
               <p className="text-sm text-slate-500 font-bold mb-1">待定价品类</p>
               <h3 className="text-3xl font-black text-slate-800">{stats.unpricedCount} <span className="text-sm font-bold text-slate-400">组</span></h3>
            </div>
        </div>

        {/* Unpriced Weight Card */}
        <div className="bg-white rounded-3xl p-5 shadow-sm border-l-4 border-l-blue-400 border border-slate-100 flex flex-col justify-between">
            <div className="flex items-start justify-between mb-2">
                <div className="p-3 bg-blue-50 rounded-2xl text-blue-600">
                   <Scale className="w-8 h-8" />
                </div>
            </div>
             <div>
               <p className="text-sm text-slate-500 font-bold mb-1">待定价重量</p>
               <h3 className="text-3xl font-black text-slate-800">{stats.unpricedWeight.toFixed(0)} <span className="text-sm font-bold text-slate-400">kg</span></h3>
            </div>
        </div>
      </div>
         
         {/* Detail List */}
         {stats.breakdownList.length > 0 && (
           <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200">
             <h4 className="font-bold text-slate-700 mb-3">待处理明细</h4>
             <div className="space-y-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                {stats.breakdownList.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center text-base p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-3">
                    <span className="font-extrabold text-slate-800 text-lg">{item.productName}</span>
                    <div className="flex items-center bg-white px-2 py-1 rounded border border-slate-200 gap-1">
                        <span className="text-xs font-bold text-slate-600">{item.grade}</span>
                        <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                    </div>
                    </div>
                    <div className="text-right">
                        <div className="font-mono font-black text-blue-700 text-lg">{item.weight.toFixed(0)} kg</div>
                        <div className="text-xs text-slate-400">{item.count} 笔</div>
                    </div>
                </div>
                ))}
             </div>
           </div>
         )}
    </div>
  );
};

export default HomeScreen;