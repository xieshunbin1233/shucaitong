import React, { useState, useEffect, useMemo } from 'react';
import { StorageService } from '../services/storage';
import { ProcurementRecord, Product, RecordStatus, GroupedPricingItem, Farmer } from '../types';
import { CheckCircle, Tag, ChevronDown, ChevronUp, Star, Filter } from 'lucide-react';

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
    <div className="space-y-4 pb-24">
      <div className="px-1 flex justify-between items-center">
        <p className="text-sm text-slate-500">为昨日的采购记录统一设定价格。</p>
        
        {/* Product Filter */}
        <div className="relative">
            <select
                value={filterProductId}
                onChange={(e) => setFilterProductId(e.target.value)}
                className="appearance-none bg-white border border-slate-200 text-slate-700 text-xs font-bold py-1.5 pl-3 pr-8 rounded-full focus:outline-none focus:border-blue-500 shadow-sm"
            >
                <option value="">全部品类</option>
                {products.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                ))}
            </select>
            <Filter className="w-3 h-3 text-slate-400 absolute right-2.5 top-2 pointer-events-none" />
        </div>
      </div>

      {unpricedGroups.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-[50vh] text-slate-400">
            <CheckCircle className="w-20 h-20 mb-4 text-green-200" />
            <p className="text-lg font-medium">无待定价记录</p>
            <p className="text-sm">{filterProductId ? '当前筛选下没有记录' : '太棒了，工作已完成！'}</p>
        </div>
      ) : (
        <div className="grid gap-4">
            {unpricedGroups.map((group) => {
            const product = products.find(p => p.id === group.productId);
            const key = `${group.productId}_${group.qualityGrade}`;
            const isExpanded = expandedKeys.has(key);
            
            return (
                <div key={key} className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden transition-all duration-200">
                <div 
                    onClick={() => toggleExpand(key)}
                    className="p-4 border-b border-slate-50 flex justify-between items-center bg-slate-50/50 cursor-pointer active:bg-slate-100"
                >
                    <div className="flex items-center gap-2">
                    <h3 className="font-bold text-lg text-slate-800">{product?.name || '未知产品'}</h3>
                    <div className="flex items-center bg-white px-2 py-1 rounded border border-slate-200 gap-0.5">
                        <span className="text-sm font-bold text-slate-700 mr-1">{group.qualityGrade}</span>
                        <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                    </div>
                    </div>
                    <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 bg-white px-2 py-1 rounded border">
                        {group.recordCount} 条记录
                    </span>
                    {isExpanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                    </div>
                </div>
                
                <div className="p-4">
                    <div className="flex justify-between items-center mb-4">
                    <span className="text-sm text-slate-500">总净重</span>
                    <span className="text-xl font-mono font-bold text-slate-800">{group.totalNetWeight.toFixed(2)} kg</span>
                    </div>

                    {/* Expanded Details: List Farmers */}
                    {isExpanded && (
                    <div className="mb-4 bg-yellow-50 p-3 rounded-lg border border-yellow-100">
                        <p className="text-xs font-bold text-yellow-700 mb-2">包含以下农户记录:</p>
                        <div className="flex flex-wrap gap-2">
                        {group.farmerNames.map((name, idx) => (
                            <span key={idx} className="text-xs bg-white text-slate-600 px-2 py-1 rounded border border-yellow-200">
                            {name}
                            </span>
                        ))}
                        </div>
                    </div>
                    )}

                    <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                    <label className="block text-xs font-bold text-blue-700 mb-1">
                        设定单价 (元/kg)
                    </label>
                    <div className="flex gap-2">
                        <input
                        type="number"
                        step="0.01"
                        inputMode="decimal"
                        className="flex-1 p-3 border border-blue-200 rounded-md focus:ring-2 focus:ring-blue-500 outline-none bg-white text-lg"
                        placeholder="0.00"
                        value={inputPrices[key] || ''}
                        onChange={(e) => setInputPrices({ ...inputPrices, [key]: e.target.value })}
                        />
                        <button
                        onClick={() => handlePriceUpdate(group.productId, group.qualityGrade)}
                        className="bg-blue-600 active:bg-blue-700 text-white px-6 rounded-md font-bold transition shadow-sm"
                        >
                        确认
                        </button>
                    </div>
                    </div>
                </div>
                </div>
            );
            })}
        </div>
      )}
    </div>
  );
};

export default BatchPricingScreen;