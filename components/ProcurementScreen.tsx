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
  const [qualityGrade, setQualityGrade] = useState<QualityGrade>(5); // Default 5 stars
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
    <div className="pb-20 h-[calc(100vh-8rem)] flex flex-col">
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 flex-1 flex flex-col overflow-hidden">
        <form onSubmit={handleSubmit} className="flex flex-col h-full">
          
          {/* Top Section: Selectors (Grid) */}
          {/* Increased Padding and Height for better touch area */}
          <div className="grid grid-cols-2 gap-0 border-b border-slate-100">
            <div className="relative border-r border-slate-100 p-4 h-24 flex flex-col justify-center">
              <label className="block text-xs font-bold text-slate-400 mb-1">农户</label>
              <select
                value={selectedFarmerId}
                onChange={(e) => setSelectedFarmerId(e.target.value)}
                className="w-full bg-transparent font-bold text-slate-800 text-lg py-1 pr-4 outline-none appearance-none truncate"
                required
              >
                <option value="">点击选择...</option>
                {farmers.map(f => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 mt-1 text-slate-300 w-5 h-5 pointer-events-none" />
            </div>

            <div className="relative p-4 h-24 flex flex-col justify-center">
              <label className="block text-xs font-bold text-slate-400 mb-1">产品</label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full bg-transparent font-bold text-slate-800 text-lg py-1 pr-4 outline-none appearance-none truncate"
                required
              >
                <option value="">点击选择...</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 mt-1 text-slate-300 w-5 h-5 pointer-events-none" />
            </div>
          </div>

          {/* Middle Section: Weights & Grade */}
          <div className="p-3 space-y-4 flex-1 overflow-y-auto">
            
            {/* Weights Inputs - Strictly Equal Height */}
            <div className="flex gap-3 h-16">
                <div className="flex-1 flex flex-col h-full">
                    <label className="block text-xs font-bold text-green-700 mb-1">毛重 (kg)</label>
                    <input
                        type="number"
                        step="0.01"
                        inputMode="decimal"
                        value={grossWeight}
                        onChange={(e) => setGrossWeight(e.target.value)}
                        className="flex-1 w-full px-3 bg-green-50 border border-green-200 rounded-lg focus:border-green-600 focus:ring-1 focus:ring-green-600 outline-none text-3xl font-bold text-green-900 placeholder:text-green-900/20"
                        placeholder="0.0"
                        required
                        autoFocus
                    />
                </div>
                <div className="flex-1 flex flex-col h-full">
                    <label className="block text-[10px] font-bold text-slate-400 mb-1">皮重 (kg)</label>
                    <input
                        type="number"
                        step="0.01"
                        inputMode="decimal"
                        value={tareWeight}
                        onChange={(e) => setTareWeight(e.target.value)}
                        className="flex-1 w-full px-3 bg-slate-50 border border-slate-200 rounded-lg outline-none text-3xl font-medium text-slate-600 placeholder:text-slate-300"
                        placeholder="0.0"
                    />
                </div>
            </div>

            {/* Tare Presets - Restored to Wrapped Board Style */}
            {tarePresets.length > 0 && (
                <div>
                   <label className="block text-[10px] font-bold text-slate-400 mb-2">皮重预设</label>
                   <div className="flex flex-wrap gap-2">
                        {tarePresets.map(preset => (
                        <button
                            key={preset.id}
                            type="button"
                            onClick={() => setTareWeight(preset.weight.toString())}
                            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-lg border border-slate-200 shadow-sm active:scale-95 transition"
                        >
                            {preset.name} {preset.weight}
                        </button>
                        ))}
                    </div>
                </div>
            )}

            {/* Net Weight Display */}
            <div className="flex items-center justify-between bg-slate-50 rounded-lg p-4 border border-slate-100">
                <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-400">净重</span>
                </div>
                <div className="flex items-baseline gap-1">
                    <span className="text-5xl font-mono font-bold text-slate-800 tracking-tight">{netWeight.toFixed(2)}</span>
                    <span className="text-sm font-bold text-slate-400">kg</span>
                </div>
            </div>

            {/* Quality Grade */}
            <div>
                <label className="block text-[10px] font-bold text-slate-400 mb-1">产品品质</label>
                <div className="flex justify-between items-center bg-slate-50 p-2 rounded-lg border border-slate-100">
                    <div className="flex gap-3">
                        {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            type="button"
                            onClick={() => setQualityGrade(star as QualityGrade)}
                            className="focus:outline-none transition active:scale-110 p-1"
                        >
                            <Star 
                            className={`w-7 h-7 ${star <= qualityGrade ? 'fill-yellow-400 text-yellow-400' : 'text-slate-200'}`} 
                            />
                        </button>
                        ))}
                    </div>
                    <span className="text-sm font-bold text-slate-600">{qualityGrade}星</span>
                </div>
            </div>

            {/* Notes */}
            <div>
               <label className="block text-[10px] font-bold text-slate-400 mb-1">备注</label>
               <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg focus:border-green-500 outline-none text-sm"
                placeholder="填写备注..."
               />
            </div>
          </div>

          {/* Bottom Button */}
          <div className="p-3 border-t border-slate-100 bg-slate-50">
            <button
                type="submit"
                className="w-full bg-green-600 text-white font-bold py-3.5 rounded-xl shadow-md active:scale-[0.98] transition flex items-center justify-center gap-2 text-lg"
            >
                <Save className="w-5 h-5" />
                确认入库
            </button>
          </div>
        </form>
      </div>

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
           <div className="bg-white rounded-2xl p-6 w-full max-w-sm text-center shadow-2xl animate-in fade-in zoom-in duration-200">
              <div className="mx-auto bg-green-100 w-14 h-14 rounded-full flex items-center justify-center mb-3">
                 <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-1">入库成功</h3>
              <p className="text-slate-500 text-xs mb-5">当前: {farmers.find(f => f.id === selectedFarmerId)?.name}</p>
              
              <div className="flex gap-3">
                 <button 
                   onClick={handleFinish}
                   className="flex-1 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl active:bg-slate-200 transition text-sm"
                 >
                   完成
                 </button>
                 <button 
                   onClick={handleContinue}
                   className="flex-[2] py-3 bg-green-600 text-white font-bold rounded-xl shadow-lg shadow-green-200 active:bg-green-700 transition text-sm"
                 >
                   继续录入
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default ProcurementScreen;