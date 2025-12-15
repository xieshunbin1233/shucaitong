import React, { useState, useEffect, useMemo } from 'react';
import { StorageService } from '../services/storage';
import { ProcurementRecord, Product, RecordStatus, GroupedPricingItem, Farmer } from '../types';
import { CheckCircle, Tag, ChevronDown, ChevronUp, Star, Filter, Users } from 'lucide-react';

const BatchPricingScreen: React.FC = () => {
  const [records, setRecords] = useState<ProcurementRecord[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [inputPrices, setInputPrices] = useState<Record<string, string>>({});
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set());
  
  // Filter
  const [filterProductId, setFilterProductId] = useState<string>('');

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    setRecords(StorageService.getRecords());
    setProducts(StorageService.getProducts());
    setFarmers(StorageService.getFarmers());
  };

  const unpricedGroups = useMemo(() => {
    const groups: Record<string, GroupedPricingItem & { farmerMap: Record<string, number> }> = {};
    
    // Filter records first
    let targetRecords = records.filter(r => r.status === RecordStatus.UNPRICED);
    if (filterProductId) {
        targetRecords = targetRecords.filter(r => r.productId === filterProductId);
    }

    targetRecords.forEach(record => {
      const key = `${record.productId}_${record.qualityGrade}`;
      if (!groups[key]) {
        groups[key] = {
          productId: record.productId,
          qualityGrade: record.qualityGrade!,
          totalNetWeight: 0,
          recordCount: 0,
          records: [],
          farmers: [],
          farmerMap: {} // Temporary map to count per farmer
        };
      }
      groups[key].totalNetWeight += record.netWeight;
      groups[key].recordCount += 1;
      groups[key].records.push(record);
      
      // Track counts per farmer
      if (!groups[key].farmerMap[record.farmerId]) {
        groups[key].farmerMap[record.farmerId] = 0;
      }
      groups[key].farmerMap[record.farmerId] += 1;
    });

    // Convert Map to Array for final display
    return Object.values(groups).map(g => {
        const farmerList = Object.entries(g.farmerMap).map(([fid, count]) => ({
            id: fid,
            name: farmers.find(f => f.id === fid)?.name || 'Unknown',
            count
        }));
        return { ...g, farmers: farmerList };
    });
  }, [records, farmers, filterProductId]);

  const handlePriceUpdate = (productId: string, grade: number) => {
    const key = `${productId}_${grade}`;
    const price = parseFloat(inputPrices[key]);

    if (isNaN(price) || price < 0) {
      alert("请输入有效的价格");
      return;
    }

    StorageService.batchUpdatePrice(productId, grade as any, price);
    
    const newInputs = { ...inputPrices };
    delete newInputs[key];
    setInputPrices(newInputs);
    loadData();
  };

  const toggleExpand = (key: string) => {
    const newSet = new Set(expandedKeys);
    if (newSet.has(key)) {
      newSet.delete(key);
    } else {
      newSet.add(key);
    }
    setExpandedKeys(newSet);
  };

  return (
    <div className="space-y-4 pb-24">
      {/* Top Bar */}
      <div className="flex justify-between items-center bg-white p-3 rounded-xl border border-slate-200 shadow-sm sticky top-0 z-10">
        <span className="text-sm font-bold text-slate-600 pl-2">
            共 {unpricedGroups.length} 组待定 / {(unpricedGroups.reduce((acc, g) => acc + g.totalNetWeight, 0)).toFixed(0)} kg
        </span>
        
        {/* Product Filter */}
        <div className="relative">
            <select
                value={filterProductId}
                onChange={(e) => setFilterProductId(e.target.value)}
                className="appearance-none bg-blue-50 border border-blue-100 text-blue-900 text-sm font-bold py-2 pl-4 pr-8 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
                <option value="">全部品类</option>
                {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                ))}
            </select>
            <Filter className="w-4 h-4 text-blue-400 absolute right-2.5 top-3 pointer-events-none" />
        </div>
      </div>

      {unpricedGroups.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-[50vh] text-slate-400">
            <CheckCircle className="w-20 h-20 mb-4 text-green-100" />
            <p className="text-lg font-bold">没有待定价的记录</p>
        </div>
      ) : (
        <div className="space-y-3">
            {unpricedGroups.map((group) => {
            const product = products.find(p => p.id === group.productId);
            const key = `${group.productId}_${group.qualityGrade}`;
            const isExpanded = expandedKeys.has(key);
            
            return (
                <div key={key} className="bg-white rounded-xl shadow-sm border-2 border-slate-100 overflow-hidden">
                    {/* Main Row: Horizontal Layout */}
                    <div className="flex items-center p-4 gap-3">
                        {/* Left: Info */}
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-3 mb-2">
                                <h3 className="font-extrabold text-xl text-slate-800 truncate">{product?.name}</h3>
                                <div className="flex items-center bg-yellow-50 px-2 py-1 rounded-md border border-yellow-100 gap-1">
                                    <span className="text-sm font-bold text-yellow-700">{group.qualityGrade}</span>
                                    <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                                </div>
                            </div>
                            <div className="flex items-baseline gap-2">
                                <span className="text-3xl font-mono font-black text-slate-700 tracking-tighter">{group.totalNetWeight.toFixed(1)}</span>
                                <span className="text-sm font-bold text-slate-400">kg</span>
                            </div>
                        </div>

                        {/* Right: Action */}
                        <div className="flex items-center gap-2">
                             <div className="relative w-32">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">¥</span>
                                <input
                                    type="number"
                                    step="0.01"
                                    inputMode="decimal"
                                    className="w-full pl-6 pr-2 py-3 bg-blue-50 border-2 border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-blue-900 text-xl font-bold text-center"
                                    placeholder="单价"
                                    value={inputPrices[key] || ''}
                                    onChange={(e) => setInputPrices({ ...inputPrices, [key]: e.target.value })}
                                />
                             </div>
                             <button
                                onClick={() => handlePriceUpdate(group.productId, group.qualityGrade)}
                                className="bg-blue-600 active:bg-blue-700 text-white p-3 rounded-xl shadow-md"
                             >
                                <CheckCircle className="w-7 h-7" />
                             </button>
                        </div>
                    </div>

                    {/* Expand Trigger - Subtle strip at bottom */}
                    <div 
                        onClick={() => toggleExpand(key)}
                        className={`text-center py-3 text-sm text-slate-500 font-medium cursor-pointer bg-slate-50 hover:bg-slate-100 flex items-center justify-center gap-2 ${isExpanded ? 'border-t border-slate-200' : ''}`}
                    >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        {isExpanded ? '收起详情' : `包含 ${group.farmers.length} 位农户`}
                    </div>

                    {/* Expanded Details */}
                    {isExpanded && (
                    <div className="bg-slate-50 p-3 border-t border-slate-200 grid grid-cols-2 gap-3">
                        {group.farmers.map((farmer, idx) => (
                            <div key={idx} className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 shadow-sm">
                                <div className="flex items-center gap-2 truncate">
                                    <Users className="w-4 h-4 text-slate-400" />
                                    <span className="truncate">{farmer.name}</span>
                                </div>
                                <span className="text-blue-600 font-bold ml-1 whitespace-nowrap">{farmer.count}笔</span>
                            </div>
                        ))}
                    </div>
                    )}
                </div>
            );
            })}
        </div>
      )}
    </div>
  );
};

export default BatchPricingScreen;