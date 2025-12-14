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
    const groups: Record<string, GroupedPricingItem> = {};
    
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
          farmerNames: [] // populated below
        };
      }
      groups[key].totalNetWeight += record.netWeight;
      groups[key].recordCount += 1;
      groups[key].records.push(record);
      
      const fName = farmers.find(f => f.id === record.farmerId)?.name || 'Unknown';
      if (!groups[key].farmerNames.includes(fName)) {
        groups[key].farmerNames.push(fName);
      }
    });

    return Object.values(groups);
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
    <div className="space-y-3 pb-24">
      {/* Top Bar */}
      <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-slate-100 shadow-sm sticky top-0 z-10">
        <span className="text-xs font-bold text-slate-500 pl-1">
            待定: {unpricedGroups.length} 组 / {(unpricedGroups.reduce((acc, g) => acc + g.totalNetWeight, 0)).toFixed(0)} kg
        </span>
        
        {/* Product Filter */}
        <div className="relative">
            <select
                value={filterProductId}
                onChange={(e) => setFilterProductId(e.target.value)}
                className="appearance-none bg-slate-100 border-0 text-slate-700 text-xs font-bold py-1.5 pl-3 pr-7 rounded-md focus:outline-none focus:ring-0"
            >
                <option value="">全部品类</option>
                {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                ))}
            </select>
            <Filter className="w-3 h-3 text-slate-400 absolute right-2 top-2 pointer-events-none" />
        </div>
      </div>

      {unpricedGroups.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-[50vh] text-slate-400">
            <CheckCircle className="w-16 h-16 mb-4 text-green-200" />
            <p className="text-base font-medium">无待定价记录</p>
        </div>
      ) : (
        <div className="space-y-2">
            {unpricedGroups.map((group) => {
            const product = products.find(p => p.id === group.productId);
            const key = `${group.productId}_${group.qualityGrade}`;
            const isExpanded = expandedKeys.has(key);
            
            return (
                <div key={key} className="bg-white rounded-lg shadow-sm border border-slate-100 overflow-hidden">
                    {/* Main Row: Horizontal Layout */}
                    <div className="flex items-center p-3 gap-3">
                        {/* Left: Info */}
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                                <h3 className="font-bold text-base text-slate-800 truncate">{product?.name}</h3>
                                <div className="flex items-center bg-yellow-50 px-1.5 py-0.5 rounded border border-yellow-100 gap-0.5">
                                    <span className="text-xs font-bold text-yellow-700">{group.qualityGrade}</span>
                                    <Star className="w-2.5 h-2.5 fill-yellow-400 text-yellow-400" />
                                </div>
                            </div>
                            <div className="flex items-baseline gap-1.5">
                                <span className="text-lg font-mono font-bold text-slate-700">{group.totalNetWeight.toFixed(1)}</span>
                                <span className="text-xs text-slate-400">kg</span>
                                <span className="text-[10px] text-slate-300 ml-1">({group.recordCount}笔)</span>
                            </div>
                        </div>

                        {/* Right: Action */}
                        <div className="flex items-center gap-2">
                             <div className="relative w-24">
                                <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 text-xs">¥</span>
                                <input
                                    type="number"
                                    step="0.01"
                                    inputMode="decimal"
                                    className="w-full pl-5 pr-1 py-2 bg-blue-50 border border-blue-200 rounded-lg focus:ring-1 focus:ring-blue-500 outline-none text-blue-900 font-bold text-center"
                                    placeholder="0.0"
                                    value={inputPrices[key] || ''}
                                    onChange={(e) => setInputPrices({ ...inputPrices, [key]: e.target.value })}
                                />
                             </div>
                             <button
                                onClick={() => handlePriceUpdate(group.productId, group.qualityGrade)}
                                className="bg-blue-600 active:bg-blue-700 text-white p-2 rounded-lg shadow-sm"
                             >
                                <CheckCircle className="w-5 h-5" />
                             </button>
                        </div>
                    </div>

                    {/* Expand Trigger - Subtle strip at bottom */}
                    <div 
                        onClick={() => toggleExpand(key)}
                        className={`text-center py-1 text-[10px] text-slate-400 cursor-pointer hover:bg-slate-50 flex items-center justify-center gap-1 ${isExpanded ? 'border-t border-slate-100' : ''}`}
                    >
                        {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                        {isExpanded ? '收起详情' : `含 ${group.farmerNames.length} 位农户记录`}
                    </div>

                    {/* Expanded Details */}
                    {isExpanded && (
                    <div className="bg-slate-50 p-2 border-t border-slate-100 grid grid-cols-3 gap-2">
                        {group.farmerNames.map((name, idx) => (
                            <div key={idx} className="flex items-center gap-1 bg-white px-2 py-1 rounded border border-slate-200 text-xs text-slate-600">
                                <Users className="w-3 h-3 text-slate-300" />
                                <span className="truncate">{name}</span>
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