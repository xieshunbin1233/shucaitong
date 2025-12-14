import React, { useMemo } from 'react';
import { StorageService } from '../services/storage';
import { RecordStatus, Product } from '../types';
import { Package, Scale, Activity, Star } from 'lucide-react';

// Predefined colors for chart differentiation
const CHART_COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const HomeScreen: React.FC = () => {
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

    // 2. Hourly Data for Stacked Chart
    const today = new Date();
    today.setHours(0,0,0,0);
    const todayStart = today.getTime();
    
    // Only today's procurement records
    const todayRecords = records.filter(r => r.createdAt >= todayStart && r.status !== RecordStatus.PAYMENT);
    
    // Structure: [Hour 0-23] -> { [productId]: weight }
    const hourlyData: Array<Record<string, number>> = Array.from({ length: 24 }, () => ({}));
    const productTotals: Record<string, number> = {}; // For legend

    todayRecords.forEach(r => {
      const hour = new Date(r.createdAt).getHours();
      const pid = r.productId;
      
      if (!hourlyData[hour][pid]) hourlyData[hour][pid] = 0;
      hourlyData[hour][pid] += r.netWeight;

      if (!productTotals[pid]) productTotals[pid] = 0;
      productTotals[pid] += r.netWeight;
    });

    return {
      unpricedCount: breakdownList.length,
      unpricedWeight: totalUnpricedWeight,
      breakdownList,
      hourlyData,
      productTotals,
    };
  }, [records, products]);

  // Stacked Bar Chart Component
  const StackedBarChart = () => {
    const data = stats.hourlyData;
    // Calculate max total weight per hour for scaling
    const maxHourWeight = Math.max(
      ...data.map(hourGroup => (Object.values(hourGroup) as number[]).reduce((a, b) => a + b, 0)),
      10 // Minimum scale
    );

    const activeProducts = Object.keys(stats.productTotals)
      .sort((a, b) => stats.productTotals[b] - stats.productTotals[a]) // Sort by volume
      .slice(0, 6); // Take top 6 for colors

    return (
      <div className="w-full mt-4">
         {/* Chart Area */}
         <div className="flex items-end justify-between h-[150px] gap-1 pt-4 pb-2 border-b border-slate-100">
            {data.map((hourGroup, hourIdx) => {
               // Only show bars for hours 6:00 to 20:00 to save space on mobile, or showing sparse data
               // Let's show representative hours or simplify. Showing all 24 is tight.
               // Let's filter to show only active range or standard business hours (e.g. 4am to 8pm) if needed.
               // For now, simple 24h bar
               if (hourIdx < 4) return null; // Skip early morning for space if needed, or just render all small

               const totalH = (Object.values(hourGroup) as number[]).reduce((a, b) => a + b, 0);
               const heightPct = (totalH / maxHourWeight) * 100;
               
               return (
                 <div key={hourIdx} className="flex-1 flex flex-col justify-end h-full relative group">
                    <div className="w-full flex flex-col justify-end rounded-t-sm overflow-hidden" style={{ height: `${heightPct}%` }}>
                       {activeProducts.map((pid, idx) => {
                          const w = hourGroup[pid] || 0;
                          if (w === 0) return null;
                          const segmentH = (w / totalH) * 100; 
                          return (
                            <div 
                              key={pid} 
                              style={{ 
                                height: `${segmentH}%`, 
                                backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] 
                              }} 
                            />
                          );
                       })}
                    </div>
                    {/* Tooltip-ish label for total */}
                    {totalH > 0 && (
                      <div className="absolute -top-4 left-1/2 -translate-x-1/2 text-[9px] text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        {totalH.toFixed(0)}
                      </div>
                    )}
                 </div>
               );
            })}
         </div>
         
         {/* X Axis Labels */}
         <div className="flex justify-between text-[10px] text-slate-400 mt-1 px-1">
            <span>04:00</span>
            <span>08:00</span>
            <span>12:00</span>
            <span>16:00</span>
            <span>20:00</span>
            <span>24:00</span>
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

      {/* Chart Card */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
         <div className="flex justify-between items-center mb-2">
            <div className="flex items-center gap-2">
               <Activity className="w-5 h-5 text-green-600" />
               <h3 className="font-bold text-slate-800">今日收购走势</h3>
            </div>
            <span className="text-xs text-slate-400">按品类堆叠 (kg)</span>
         </div>
         <StackedBarChart />
      </div>
    </div>
  );
};

export default HomeScreen;