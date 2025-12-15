import React, { useState, useEffect, useMemo } from 'react';
import { Farmer, Product, QualityGrade, RecordStatus, ProcurementRecord, TarePreset } from '../types';
import { StorageService } from '../services/storage';
import { Save, ChevronDown, Star, CheckCircle } from 'lucide-react';

interface Props {
  onSave: () => void;
}

const ProcurementScreen: React.FC<Props> = ({ onSave }) => {
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [tarePresets, setTarePresets] = useState<TarePreset[]>([]);
  
  // Form State
  const [selectedFarmerId, setSelectedFarmerId] = useState<string>('');
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [grossWeight, setGrossWeight] = useState<string>('');
  const [tareWeight, setTareWeight] = useState<string>('');
  const [qualityGrade, setQualityGrade] = useState<QualityGrade>(4); // Default 4 stars
  const [notes, setNotes] = useState<string>('');
  
  // Modal State
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  useEffect(() => {
    setFarmers(StorageService.getFarmers());
    setProducts(StorageService.getProducts());
    setTarePresets(StorageService.getTarePresets());
  }, []);

  // Auto-set tare weight when product changes
  useEffect(() => {
    const product = products.find(p => p.id === selectedProductId);
    if (product) {
      setTareWeight(product.defaultTareWeight.toString());
    }
  }, [selectedProductId, products]);

  const netWeight = useMemo(() => {
    const g = parseFloat(grossWeight) || 0;
    const t = parseFloat(tareWeight) || 0;
    return Math.max(0, g - t);
  }, [grossWeight, tareWeight]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFarmerId || !selectedProductId || !grossWeight) return;

    const newRecord: ProcurementRecord = {
      id: crypto.randomUUID(),
      farmerId: selectedFarmerId,
      productId: selectedProductId,
      grossWeight: parseFloat(grossWeight),
      tareWeight: parseFloat(tareWeight) || 0,
      netWeight: netWeight,
      qualityGrade: qualityGrade,
      unitPrice: null,
      totalPrice: 0,
      status: RecordStatus.UNPRICED,
      createdAt: Date.now(),
      notes: notes,
    };

    StorageService.addRecord(newRecord);
    setShowSuccessModal(true);
  };

  const handleFinish = () => {
    // Clear everything
    setSelectedFarmerId('');
    setSelectedProductId('');
    setGrossWeight('');
    setNotes('');
    setShowSuccessModal(false);
    onSave(); // Optional callback
  };

  const handleContinue = () => {
    // Keep Farmer, Clear Data
    setGrossWeight('');
    setNotes('');
    setShowSuccessModal(false);
  };

  return (
    <div className="pb-24 h-[calc(100vh-8rem)] flex flex-col">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden">
        <form onSubmit={handleSubmit} className="flex flex-col h-full">
          
          {/* Top Section: Selectors (Grid) - Reduced Height to h-22 (approx 20% less than h-28) */}
          <div className="grid grid-cols-2 gap-0 border-b-2 border-slate-100">
            <div className="relative border-r-2 border-slate-100 p-3 h-22 flex flex-col justify-center bg-blue-50/30">
              <label className="block text-xs font-bold text-slate-500 mb-1">选择农户</label>
              <select
                value={selectedFarmerId}
                onChange={(e) => setSelectedFarmerId(e.target.value)}
                className="w-full bg-transparent font-extrabold text-slate-900 text-lg py-1 pr-6 outline-none appearance-none truncate h-10"
                required
              >
                <option value="">点击选择...</option>
                {farmers.map(f => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 mt-2 text-blue-400 w-6 h-6 pointer-events-none" />
            </div>

            <div className="relative p-3 h-22 flex flex-col justify-center bg-green-50/30">
              <label className="block text-xs font-bold text-slate-500 mb-1">选择产品</label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full bg-transparent font-extrabold text-slate-900 text-lg py-1 pr-6 outline-none appearance-none truncate h-10"
                required
              >
                <option value="">点击选择...</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 mt-2 text-green-500 w-6 h-6 pointer-events-none" />
            </div>
          </div>

          {/* Middle Section: Weights & Grade */}
          <div className="p-4 space-y-5 flex-1 overflow-y-auto">
            
            {/* Weights Inputs - Huge Inputs */}
            <div className="flex gap-4">
                <div className="flex-[3] flex flex-col">
                    <label className="block text-sm font-bold text-green-800 mb-2">毛重 (kg)</label>
                    <input
                        type="number"
                        step="0.01"
                        inputMode="decimal"
                        value={grossWeight}
                        onChange={(e) => setGrossWeight(e.target.value)}
                        className="w-full px-2 bg-green-50 border-2 border-green-200 rounded-xl focus:border-green-600 focus:ring-2 focus:ring-green-600 outline-none text-5xl font-extrabold text-green-900 placeholder:text-green-900/20 h-24 text-center"
                        placeholder="0"
                        required
                        // Removed autoFocus to prioritize farmer selection flow
                    />
                </div>
                <div className="flex-[2] flex flex-col">
                    <label className="block text-sm font-bold text-slate-500 mb-2">皮重 (kg)</label>
                    <input
                        type="number"
                        step="0.01"
                        inputMode="decimal"
                        value={tareWeight}
                        onChange={(e) => setTareWeight(e.target.value)}
                        className="w-full px-2 bg-slate-50 border-2 border-slate-200 rounded-xl outline-none text-4xl font-bold text-slate-600 placeholder:text-slate-300 h-24 text-center"
                        placeholder="0"
                    />
                </div>
            </div>

            {/* Tare Presets - Big Buttons */}
            {tarePresets.length > 0 && (
                <div>
                   <label className="block text-sm font-bold text-slate-400 mb-2">皮重预设 (点击应用)</label>
                   <div className="flex flex-wrap gap-3">
                        {tarePresets.map(preset => (
                        <button
                            key={preset.id}
                            type="button"
                            onClick={() => setTareWeight(preset.weight.toString())}
                            className="px-5 py-3 bg-white hover:bg-slate-50 text-slate-700 text-sm font-bold rounded-xl border-2 border-slate-200 shadow-sm active:scale-95 active:bg-blue-50 active:border-blue-300 transition"
                        >
                            {preset.name} <span className="text-blue-600">{preset.weight}</span>
                        </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Net Weight Display - High Contrast */}
            <div className="flex items-center justify-between bg-slate-100 rounded-xl p-5 border border-slate-200">
                <span className="text-base font-bold text-slate-500">计算净重</span>
                <div className="flex items-baseline gap-2">
                    <span className="text-6xl font-mono font-black text-slate-900 tracking-tight">{netWeight.toFixed(2)}</span>
                    <span className="text-xl font-bold text-slate-500">kg</span>
                </div>
            </div>

            {/* Quality Grade - Larger Stars */}
            <div>
                <label className="block text-sm font-bold text-slate-500 mb-2">产品品质</label>
                <div className="flex justify-between items-center bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div className="flex gap-4">
                        {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            type="button"
                            onClick={() => setQualityGrade(star as QualityGrade)}
                            className="focus:outline-none transition active:scale-110 p-2 rounded-full active:bg-slate-200"
                        >
                            <Star 
                            className={`w-9 h-9 ${star <= qualityGrade ? 'fill-yellow-400 text-yellow-400' : 'text-slate-300'}`} 
                            />
                        </button>
                        ))}
                    </div>
                    <span className="text-xl font-black text-slate-700">{qualityGrade}星</span>
                </div>
            </div>

            {/* Notes */}
            <div>
               <label className="block text-sm font-bold text-slate-500 mb-2">备注 (选填)</label>
               <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl focus:border-green-500 outline-none text-base"
                placeholder="例如：稍微有点湿..."
               />
            </div>
          </div>

          {/* Bottom Button - Huge */}
          <div className="p-4 border-t border-slate-100 bg-white">
            <button
                type="submit"
                className="w-full bg-green-600 hover:bg-green-700 text-white font-extrabold py-4 rounded-2xl shadow-lg active:scale-[0.98] transition flex items-center justify-center gap-3 text-xl"
            >
                <Save className="w-7 h-7" />
                确认入库
            </button>
          </div>
        </form>
      </div>

      {/* Success Modal - Bigger Text */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
           <div className="bg-white rounded-3xl p-6 w-full max-w-sm text-center shadow-2xl animate-in fade-in zoom-in duration-200">
              <div className="mx-auto bg-green-100 w-20 h-20 rounded-full flex items-center justify-center mb-4">
                 <CheckCircle className="w-12 h-12 text-green-600" />
              </div>
              <h3 className="text-2xl font-black text-slate-800 mb-2">入库成功!</h3>
              <p className="text-slate-500 text-base mb-8">
                 <span className="font-bold text-slate-700">{farmers.find(f => f.id === selectedFarmerId)?.name}</span> 的货物
              </p>
              
              <div className="flex flex-col gap-4">
                 <button 
                   onClick={handleContinue}
                   className="w-full py-4 bg-green-600 text-white font-bold rounded-2xl shadow-lg shadow-green-200 active:bg-green-700 transition text-lg"
                 >
                   继续录入下一笔
                 </button>
                 <button 
                   onClick={handleFinish}
                   className="w-full py-4 bg-slate-100 text-slate-600 font-bold rounded-2xl active:bg-slate-200 transition text-lg"
                 >
                   完成返回
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default ProcurementScreen;