import React, { useMemo, useState } from 'react';
import { StorageService } from '../services/storage';
import { RecordStatus, Product } from '../types';
import { Package, Scale, Activity, Star, TrendingUp, TrendingDown, Plus, Filter, X } from 'lucide-react';

interface Props {
  onQuickAction: () => void;
}

// Predefined colors for chart differentiation
const CHART_COLORS = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const HomeScreen: React.FC<Props> = ({ onQuickAction }) => {
  const [chartRange, setChartRange] = useState<'today' | 'week'>('week'); // Default to week
  const [selectedTrendProduct, setSelectedTrendProduct] = useState<string>(''); // For filtering trends
  
  const records = StorageService.getRecords();
  const products = StorageService.getProducts();
  
  // Market Trend Data (4-Star Unit Price)
  const marketTrends = useMemo(() => {
      const daysToCheck = selectedTrendProduct ? 7 : 5; // Show more days if detailed view
      const result: { 
          product: Product, 
          history: { date: string, price: number }[], 
          latestPrice: number,
          previousPrice: number,
          changePct: number,
          minPrice: number,
          maxPrice: number
      }[] = [];
      
      const dateLabels: string[] = [];
      const dates: number[] = [];
      const now = new Date();
      
      for(let i=daysToCheck-1; i>=0; i--) {
          const d = new Date(now);
          d.setDate(d.getDate() - i);
          dateLabels.push(`${d.getMonth()+1}/${d.getDate()}`);
          dates.push(new Date(d.setHours(0,0,0,0)).getTime());
      }

      // Filter products if one is selected
      const targetProducts = selectedTrendProduct 
        ? products.filter(p => p.id === selectedTrendProduct) 
        : products;

      targetProducts.forEach(p => {
          const history: { date: string, price: number }[] = [];
          
          dates.forEach((startOfDay, idx) => {
              const endOfDay = startOfDay + 86400000 - 1;
              const daysRecords = records.filter(r => 
                  r.productId === p.id &&
                  r.qualityGrade === 4 &&
                  r.status !== RecordStatus.UNPRICED &&
                  r.status !== RecordStatus.PAYMENT &&
                  r.createdAt >= startOfDay && r.createdAt <= endOfDay
              );

              if (daysRecords.length > 0) {
                  const totalVal = daysRecords.reduce((sum, r) => sum + r.totalPrice, 0);
                  const totalW = daysRecords.reduce((sum, r) => sum + r.netWeight, 0);
                  const avg = totalW > 0 ? totalVal / totalW : 0;
                  history.push({ date: dateLabels[idx], price: parseFloat(avg.toFixed(2)) });
              } else {
                  // Fallback: If no data today, use yesterday's data to keep line continuous, or 0 if start
                  const lastVal = history.length > 0 ? history[history.length-1].price : 0;
                  history.push({ date: dateLabels[idx], price: lastVal });
              }
          });

          // Need at least non-zero data to show interesting chart
          const validPrices = history.filter(h => h.price > 0).map(h => h.price);
          
          if (validPrices.length > 0) {
              const latest = history[history.length - 1].price;
              const prev = history[history.length - 2]?.price || latest; 
              
              let pct = 0;
              if (prev > 0) {
                  pct = ((latest - prev) / prev) * 100;
              }

              result.push({ 
                  product: p, 
                  history, 
                  latestPrice: latest, 
                  previousPrice: prev,
                  changePct: pct,
                  minPrice: Math.min(...validPrices),
                  maxPrice: Math.max(...validPrices)
              });
          }
      });

      // Sort by absolute change magnitude (interesting movers first)
      return result.sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct));
  }, [records, products, selectedTrendProduct]);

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
    const chartData: Array<Record<string, number>> = [];
    const chartLabels: string[] = [];
    const productTotals: Record<string, number> = {}; 

    const now = new Date();

    if (chartRange === 'today') {
        const todayStart = new Date(now.setHours(0,0,0,0)).getTime();
        const todayRecords = records.filter(r => r.createdAt >= todayStart && r.status !== RecordStatus.PAYMENT);
        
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
        for (let i = 6; i >= 0; i--) {
            const d = new Date();
            d.setDate(d.getDate() - i);
            const dateStr = `${d.getMonth() + 1}/${d.getDate()}`;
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
  }, [records, products, chartRange, selectedTrendProduct]);

  // --- Components ---

  const SparkLine = ({ data, color }: { data: number[], color: string }) => {
     const width = 100;
     const height = 40;
     const min = Math.min(...data);
     const max = Math.max(...data);
     const range = max - min || 1; // Avoid divide by zero
     const padding = 2;
     
     if (data.length < 2) return null;

     const points = data.map((val, idx) => {
         const x = (idx / (data.length - 1)) * (width - 2*padding) + padding;
         const normalizedVal = (val - min) / range; 
         const y = (height - 2*padding) - (normalizedVal * (height - 2*padding)) + padding;
         return `${x},${y}`;
     }).join(' ');

     return (
         <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="overflow-visible">
             <polyline 
                points={points} 
                fill="none" 
                stroke={color} 
                strokeWidth="3" 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                vectorEffect="non-scaling-stroke"
             />
             <circle cx={(width - 2*padding) + padding} cy={(height - 2*padding) - ((data[data.length-1]-min)/range)*(height - 2*padding) + padding} r="3" fill={color} />
         </svg>
     );
  };

  const DetailedChart = ({ item }: { item: typeof marketTrends[0] }) => {
      const { history, minPrice, maxPrice } = item;
      const range = maxPrice - minPrice || 1;
      const width = 320;
      const height = 150;
      const paddingX = 25;
      const paddingY = 20;

      // Filter out zero prices for rendering if needed, or keep to show drops. 
      // Assuming we want to show the line.
      
      const points = history.map((h, idx) => {
          const x = (idx / (history.length - 1)) * (width - 2*paddingX) + paddingX;
          const normalizedVal = (h.price - minPrice) / range;
          // Invert Y
          const y = (height - 2*paddingY) - (normalizedVal * (height - 2*paddingY)) + paddingY;
          return { x, y, ...h };
      });

      const polylinePoints = points.map(p => `${p.x},${p.y}`).join(' ');
      const isUp = item.changePct >= 0;
      const color = isUp ? '#ef4444' : '#22c55e';

      return (
          <div className="w-full overflow-x-auto">
            <svg width="100%" height={height + 30} viewBox={`0 0 ${width} ${height + 30}`} className="overflow-visible select-none">
                {/* Line */}
                <polyline 
                    points={polylinePoints} 
                    fill="none" 
                    stroke={color} 
                    strokeWidth="3" 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                />
                
                {/* Area Fill Gradient (Optional aesthetic) */}
                <defs>
                    <linearGradient id={`grad-${item.product.id}`} x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor={color} stopOpacity="0.2" />
                        <stop offset="100%" stopColor={color} stopOpacity="0" />
                    </linearGradient>
                </defs>
                <polygon 
                    points={`${points[0].x},${height} ${polylinePoints} ${points[points.length-1].x},${height}`} 
                    fill={`url(#grad-${item.product.id})`} 
                />

                {/* Points & Labels */}
                {points.map((p, i) => (
                    <g key={i}>
                        {/* Dot */}
                        <circle cx={p.x} cy={p.y} r="4" fill="white" stroke={color} strokeWidth="2" />
                        
                        {/* Price Label (Above) */}
                        {p.price > 0 && (
                            <text 
                                x={p.x} 
                                y={p.y - 12} 
                                textAnchor="middle" 
                                fontSize="10" 
                                fontWeight="bold" 
                                fill="#334155"
                            >
                                {p.price.toFixed(2)}
                            </text>
                        )}

                        {/* Date Label (Below) */}
                        <text 
                            x={p.x} 
                            y={height + 20} 
                            textAnchor="middle" 
                            fontSize="10" 
                            fill="#94a3b8"
                        >
                            {p.date}
                        </text>
                    </g>
                ))}
            </svg>
          </div>
      );
  };

  const StackedBarChart = () => {
    // ... existing StackedBarChart logic kept same ...
    const data = stats.chartData;
    const maxVal = Math.max(
      ...data.map(group => (Object.values(group) as number[]).reduce((a, b) => a + b, 0)),
      10 
    );
    const activeProducts = Object.keys(stats.productTotals)
      .sort((a, b) => stats.productTotals[b] - stats.productTotals[a])
      .slice(0, 6);

    return (
      <div className="w-full mt-4">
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
                    {total > 0 && (
                      <div className="absolute -top-6 left-1/2 -translate-x-1/2 text-xs font-bold text-slate-600 bg-slate-100 px-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                        {total.toFixed(0)}
                      </div>
                    )}
                 </div>
               );
            })}
         </div>
         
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
    <div className="space-y-6 pb-24 relative">
      
      {/* 1. Market Trend Dashboard (4-Star Price) */}
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <TrendingUp className="w-6 h-6 text-red-500" />
                    <h3 className="text-lg font-extrabold text-slate-800">行情看板 <span className="text-xs font-normal text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full ml-1">4星标准</span></h3>
                </div>
                {/* Product Filter Dropdown */}
                <div className="relative">
                    <select
                        value={selectedTrendProduct}
                        onChange={(e) => setSelectedTrendProduct(e.target.value)}
                        className="appearance-none bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold py-1.5 pl-3 pr-8 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                        <option value="">全部品类</option>
                        {products.map(p => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                    </select>
                    <Filter className="w-3 h-3 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
                </div>
            </div>
            
            {/* CONTENT AREA */}
            {marketTrends.length === 0 ? (
                <div className="text-center py-8 text-slate-400 font-medium text-sm">暂无行情数据</div>
            ) : selectedTrendProduct ? (
                // --- DETAILED VIEW (Single Product) ---
                <div className="animate-in fade-in zoom-in duration-300">
                    {marketTrends.map(item => {
                        const isUp = item.changePct > 0;
                        return (
                            <div key={item.product.id}>
                                <div className="flex items-baseline gap-2 mb-4 px-2">
                                    <h2 className="text-2xl font-black text-slate-800">{item.product.name}</h2>
                                    <span className="text-3xl font-black text-slate-900 tracking-tight ml-auto">
                                        <span className="text-sm text-slate-400 mr-1">¥</span>
                                        {item.latestPrice.toFixed(2)}
                                    </span>
                                    {Math.abs(item.changePct) > 0 && (
                                        <span className={`text-sm font-bold px-2 py-0.5 rounded ${isUp ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                            {isUp ? '+' : ''}{item.changePct.toFixed(1)}%
                                        </span>
                                    )}
                                </div>
                                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
                                    <DetailedChart item={item} />
                                </div>
                            </div>
                        )
                    })}
                </div>
            ) : (
                // --- LIST VIEW (Carousel) ---
                <div className="flex gap-3 overflow-x-auto pb-2 custom-scrollbar -mx-2 px-2">
                    {marketTrends.map((item) => {
                        const isUp = item.changePct > 0;
                        const isDown = item.changePct < 0;
                        const trendColor = isUp ? '#ef4444' : isDown ? '#22c55e' : '#94a3b8'; // Red Up, Green Down
                        
                        return (
                            <button 
                                key={item.product.id} 
                                onClick={() => setSelectedTrendProduct(item.product.id)}
                                className="min-w-[150px] bg-slate-50 rounded-2xl p-4 border border-slate-100 flex flex-col justify-between h-40 shadow-sm snap-start text-left active:scale-95 transition-transform"
                            >
                                <div className="flex justify-between items-start w-full">
                                    <span className="font-bold text-slate-800 text-lg truncate max-w-[90px]">{item.product.name}</span>
                                    {/* Change Badge */}
                                    {Math.abs(item.changePct) > 0.1 ? (
                                        <div className={`flex items-center text-[10px] font-black px-1.5 py-0.5 rounded-md ${isUp ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                                            {isUp ? <TrendingUp className="w-3 h-3 mr-0.5" /> : <TrendingDown className="w-3 h-3 mr-0.5" />}
                                            {Math.abs(item.changePct).toFixed(1)}%
                                        </div>
                                    ) : (
                                        <div className="text-[10px] font-bold text-slate-400 bg-slate-200 px-1.5 py-0.5 rounded-md">平稳</div>
                                    )}
                                </div>
                                
                                <div className="flex items-baseline gap-1 mt-1">
                                    <span className="text-sm font-bold text-slate-400">¥</span>
                                    <span className="text-3xl font-black text-slate-900 tracking-tight">{item.latestPrice.toFixed(2)}</span>
                                </div>

                                {/* Sparkline Chart */}
                                <div className="h-10 mt-2 w-full">
                                    <SparkLine data={item.history.map(h => h.price)} color={trendColor} />
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}
      </div>

      {/* 2. Volume Chart Card */}
      <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-200">
         <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2">
               <Activity className="w-6 h-6 text-green-600" />
               <h3 className="text-lg font-extrabold text-slate-800">收购量走势</h3>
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

      {/* 3. Stats Grid */}
      <div className="grid grid-cols-2 gap-4">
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
         
      {/* 4. Detail List */}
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

      {/* Floating Action Button (FAB) for Quick Procurement */}
      <button 
        onClick={onQuickAction}
        className="fixed bottom-24 right-5 w-16 h-16 bg-green-600 text-white rounded-full shadow-xl shadow-green-600/30 z-40 flex items-center justify-center active:scale-90 transition-transform hover:bg-green-700"
      >
         <Plus className="w-8 h-8 stroke-[3px]" />
      </button>

    </div>
  );
};

export default HomeScreen;