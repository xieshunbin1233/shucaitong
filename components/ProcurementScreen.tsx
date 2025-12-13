import React, { useState, useEffect, useMemo } from 'react';
import { Farmer, Product, QualityGrade, RecordStatus, ProcurementRecord, TarePreset } from '../types';
import { StorageService } from '../services/storage';
import { Plus, Save, ChevronDown, Star, CheckCircle } from 'lucide-react';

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
    // Keep Product/Tare usually makes sense too, but user said "Continuous Entry"
    // Usually means same farmer, maybe different product or same product. 
    // Requirement says "Lock current farmer".
    setShowSuccessModal(false);
  };

  return (
    <div className="pb-24 relative">
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-4">
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Farmer Selection */}
          <div className="relative">
            <label className="block text-xs font-bold text-slate-500 mb-1">选择农户</label>
            <div className="relative">
              <select
                value={selectedFarmerId}
                onChange={(e) => setSelectedFarmerId(e.target.value)}
                className="w-full p-4 bg-slate-50 border-0 border-b-2 border-slate-200 rounded-t-md focus:border-green-600 focus:ring-0 outline-none appearance-none text-base"
                required
              >
                <option value="">点击选择...</option>
                {farmers.map(f => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-4 text-slate-400 w-5 h-5 pointer-events-none" />
            </div>
          </div>

          {/* Product Selection */}
          <div className="relative">
            <label className="block text-xs font-bold text-slate-500 mb-1">选择产品</label>
            <div className="relative">
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full p-4 bg-slate-50 border-0 border-b-2 border-slate-200 rounded-t-md focus:border-green-600 focus:ring-0 outline-none appearance-none text-base"
                required
              >
                <option value="">点击选择...</option>
                {products.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-4 text-slate-400 w-5 h-5 pointer-events-none" />
            </div>
          </div>

          {/* Weights */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">毛重 (kg)</label>
              <input
                type="number"
                step="0.01"
                inputMode="decimal"
                value={grossWeight}
                onChange={(e) => setGrossWeight(e.target.value)}
                className="w-full p-4 bg-slate-50 border-0 border-b-2 border-slate-200 rounded-t-md focus:border-green-600 focus:ring-0 outline-none text-xl font-medium"
                placeholder="0.00"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">皮重 (kg)</label>
              <input
                type="number"
                step="0.01"
                inputMode="decimal"
                value={tareWeight}
                onChange={(e) => setTareWeight(e.target.value)}
                className="w-full p-4 bg-slate-50 border-0 border-b-2 border-slate-200 rounded-t-md focus:border-green-600 focus:ring-0 outline-none text-xl font-medium"
                placeholder="0.00"
              />
            </div>
          </div>
          
          {/* Tare Presets Chips */}
          <div className="flex flex-wrap gap-2">
            {tarePresets.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setTareWeight(preset.weight.toString())}
                className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs rounded-full border border-slate-200 transition"
              >
                {preset.name} <span className="font-bold">{preset.weight}</span>
              </button>
            ))}
          </div>

          {/* Derived Net Weight */}
          <div className="p-4 bg-green-50 rounded-xl border border-green-100 flex justify-between items-center">
            <span className="text-green-800 font-medium">净重</span>
            <span className="text-3xl font-bold text-green-700">{netWeight.toFixed(2)} <span className="text-sm font-normal">kg</span></span>
          </div>

          {/* Quality Grade (Stars) */}
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-2">质量评级</label>
            <div className="flex gap-4 justify-center bg-slate-50 p-4 rounded-xl border border-slate-100">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setQualityGrade(star as QualityGrade)}
                  className="focus:outline-none transition active:scale-110"
                >
                  <Star 
                    className={`w-8 h-8 ${star <= qualityGrade ? 'fill-yellow-400 text-yellow-400' : 'text-slate-300'}`} 
                  />
                </button>
              ))}
            </div>
            <div className="text-center text-xs text-slate-400 mt-1 font-medium">
              {qualityGrade} 星级
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-500 mb-1">备注 (可选)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3 bg-slate-50 border-0 border-b-2 border-slate-200 rounded-t-md focus:border-green-600 focus:ring-0 outline-none resize-none"
              rows={2}
              placeholder="例如：稍微有点湿..."
            />
          </div>

          <button
            type="submit"
            className="w-full bg-green-600 text-white font-bold py-4 rounded-full shadow-lg active:scale-[0.98] transition flex items-center justify-center gap-2 text-lg mt-4"
          >
            <Save className="w-5 h-5" />
            确认入库
          </button>
        </form>
      </div>

      {/* Success Modal */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
           <div className="bg-white rounded-2xl p-6 w-full max-w-sm text-center shadow-2xl animate-in fade-in zoom-in duration-200">
              <div className="mx-auto bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mb-4">
                 <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">入库成功</h3>
              <p className="text-slate-500 text-sm mb-6">数据已保存到本地。是否继续为当前农户录入？</p>
              
              <div className="flex gap-3">
                 <button 
                   onClick={handleFinish}
                   className="flex-1 py-3 bg-slate-100 text-slate-700 font-bold rounded-xl active:bg-slate-200 transition"
                 >
                   完成 (清除)
                 </button>
                 <button 
                   onClick={handleContinue}
                   className="flex-1 py-3 bg-green-600 text-white font-bold rounded-xl shadow-lg shadow-green-200 active:bg-green-700 transition"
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