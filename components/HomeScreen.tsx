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
         <div className="flex items-end justify-between h-[150px] gap-2 pt-4 pb-2 border-b border-slate-100">
            {data.map((group, idx) => {
               // For Today view, simplistic filter to show relevant hours or condensed view
               if (chartRange === 'today' && (idx < 6 || idx > 20)) {
                   // Optional: hide very early/late hours if needed for space, but for now show all or key ones
                   if (idx % 4 !== 0) return null; // Show every 4th hour label for space?
                   // Actually, logic below handles bars. Let's render bars but maybe skip some labels.
               }
               
               // For Today: Show bars every 3 hours to fit? Or simplify.
               // Let's just show all for Week, and maybe condensed for Today.
               // Actually, 24 bars is too tight for mobile.
               // Simple logic: If today, group by 4 hours? Or just show active hours.
               // Let's stick to standard rendering but careful with width.
               // For the purpose of this request, I will render standard bars.
               if (chartRange === 'today' && idx < 4) return null; // Skip early morning
               
               const total = (Object.values(group) as number[]).reduce((a, b) => a + b, 0);
               const heightPct = (total / maxVal) * 100;
               
               return (
                 <div key={idx} className="flex-1 flex flex-col justify-end h-full relative group">
                    <div className="w-full flex flex-col justify-end rounded-t-sm overflow-hidden min-w-[8px]" style={{ height: `${heightPct}%` }}>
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
                      <div className="absolute -top-4 left-1/2 -translate-x-1/2 text-[9px] text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        {total.toFixed(0)}
                      </div>
                    )}
                 </div>
               );
            })}
         </div>
         
         {/* X Axis Labels */}
         <div className="flex justify-between text-[10px] text-slate-400 mt-1 px-1">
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
         <div className="flex flex-wrap gap-3 mt-4 justify-center">
            {activeProducts.map((pid, idx) => (
              <div key={pid} className="flex items-center gap-1.5">
                 <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                 <span className="text-xs text-slate-600 font-medium">
                   {products.find(p => p.id === pid)?.name}
                 </span>
              </div>
            ))}
         </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-20">
      
      {/* Chart Card (Moved to Top) */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
         <div className="flex justify-between items-center mb-2">
            <div className="flex items-center gap-2">
               <Activity className="w-5 h-5 text-green-600" />
               <h3 className="font-bold text-slate-800">收购走势</h3>
            </div>
            
            {/* Range Toggle */}
            <div className="flex bg-slate-100 rounded-lg p-0.5">
                <button 
                    onClick={() => setChartRange('today')}
                    className={`px-2 py-1 text-[10px] font-bold rounded-md transition ${chartRange === 'today' ? 'bg-white shadow text-slate-800' : 'text-slate-400'}`}
                >
                    今日
                </button>
                <button 
                    onClick={() => setChartRange('week')}
                    className={`px-2 py-1 text-[10px] font-bold rounded-md transition ${chartRange === 'week' ? 'bg-white shadow text-slate-800' : 'text-slate-400'}`}
                >
                    近7天
                </button>
            </div>
         </div>
         <StackedBarChart />
      </div>

      {/* Unpriced Categories Card */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
         <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-green-100 rounded-full text-green-700">
               <Package className="w-6 h-6" />
            </div>
            <div>
               <p className="text-sm text-slate-500 font-medium">待定价品类</p>
               <h3 className="text-2xl font-bold text-slate-800">{stats.unpricedCount} <span className="text-sm font-normal text-slate-400">个组合</span></h3>
            </div>
         </div>
         
         {/* Detail List */}
         {stats.breakdownList.length > 0 && (
           <div className="mt-2 space-y-2 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
             {stats.breakdownList.map((item, idx) => (
               <div key={idx} className="flex justify-between items-center text-sm p-2 bg-slate-50 rounded-lg">
                 <div className="flex items-center gap-2">
                   <span className="font-bold text-slate-700">{item.productName}</span>
                   <div className="flex items-center bg-white px-1.5 py-0.5 rounded border border-slate-200 gap-0.5">
                     <span className="text-[10px] font-bold text-slate-600">{item.grade}</span>
                     <Star className="w-2.5 h-2.5 fill-yellow-400 text-yellow-400" />
                   </div>
                 </div>
                 <span className="text-slate-400 text-xs bg-white px-2 py-0.5 rounded-full border">{item.count} 笔</span>
               </div>
             ))}
           </div>
         )}
      </div>

      {/* Unpriced Weight Card */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
         <div className="flex items-center gap-3 mb-4">
            <div className="p-3 bg-blue-100 rounded-full text-blue-700">
               <Scale className="w-6 h-6" />
            </div>
            <div>
               <p className="text-sm text-slate-500 font-medium">待定价重量</p>
               <h3 className="text-2xl font-bold text-slate-800">{stats.unpricedWeight.toFixed(2)} <span className="text-sm font-normal text-slate-400">kg</span></h3>
            </div>
         </div>

         {/* Detail Weight List */}
         {stats.breakdownList.length > 0 && (
           <div className="mt-2 space-y-2 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
             {stats.breakdownList.map((item, idx) => (
               <div key={idx} className="flex justify-between items-center text-sm p-2 bg-slate-50 rounded-lg">
                 <div className="flex items-center gap-2">
                   <span className="font-medium text-slate-600">{item.productName}</span>
                   <div className="flex items-center gap-0.5 opacity-70">
                     <span className="text-[10px] font-bold">{item.grade}</span>
                     <Star className="w-2.5 h-2.5 fill-slate-400 text-slate-400" />
                   </div>
                 </div>
                 <span className="font-mono font-bold text-blue-700">{item.weight.toFixed(1)} kg</span>
               </div>
             ))}
           </div>
         )}
      </div>
    </div>
  );
};

export default HomeScreen;