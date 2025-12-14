import React, { useState, useEffect, useRef } from 'react';
import { StorageService } from '../services/storage';
import { ProcurementRecord, AuditLog, Farmer, Product, ReportStats, RecordStatus } from '../types';
import { Download, Edit2, X, Filter, Printer, Star, Image as ImageIcon } from 'lucide-react';
import html2canvas from 'html2canvas';

// Declare the Android Interface
declare global {
  interface Window {
    AndroidBridge?: {
      /**
       * Accepts a Data URL (e.g., "data:image/png;base64,...") and a filename.
       */
      saveFile: (base64Data: string, fileName: string) => void;
    }
  }
}

const ReportsScreen: React.FC = () => {
  const [allRecords, setAllRecords] = useState<ProcurementRecord[]>([]);
  const [filteredRecords, setFilteredRecords] = useState<ProcurementRecord[]>([]);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [view, setView] = useState<'records' | 'audit'>('records');
  const [stats, setStats] = useState<ReportStats>({ totalNetWeight: 0, pricedWeight: 0, unpricedWeight: 0, totalProcurementCost: 0, totalSettledAmount: 0 });

  // Filter State
  const [dateRange, setDateRange] = useState<'today' | 'week' | 'month' | 'custom'>('today');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [filterFarmerId, setFilterFarmerId] = useState('');
  const [filterProductId, setFilterProductId] = useState('');
  const [showFilters, setShowFilters] = useState(true);

  // Edit Modal State
  const [editingRecord, setEditingRecord] = useState<ProcurementRecord | null>(null);
  const [editGrossWeight, setEditGrossWeight] = useState<string>('');
  const [editUnitPrice, setEditUnitPrice] = useState<string>('');
  const [editReason, setEditReason] = useState<string>('');

  // Bill/Receipt Modal State
  const [showBillModal, setShowBillModal] = useState(false);
  const billRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    refreshData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [allRecords, dateRange, customStart, customEnd, filterFarmerId, filterProductId]);

  const refreshData = () => {
    setAllRecords(StorageService.getRecords());
    setAuditLogs(StorageService.getAuditLogs().sort((a, b) => b.timestamp - a.timestamp));
    setFarmers(StorageService.getFarmers(true));
    setProducts(StorageService.getProducts());
  };

  const applyFilters = () => {
    const now = new Date();
    let startTs = 0;
    let endTs = now.getTime();

    if (dateRange === 'today') {
      const start = new Date();
      start.setHours(0,0,0,0);
      startTs = start.getTime();
      const end = new Date();
      end.setHours(23,59,59,999);
      endTs = end.getTime();
    } else if (dateRange === 'week') {
      const start = new Date();
      start.setDate(now.getDate() - 7);
      start.setHours(0,0,0,0);
      startTs = start.getTime();
    } else if (dateRange === 'month') {
      const start = new Date();
      start.setMonth(now.getMonth() - 1);
      start.setHours(0,0,0,0);
      startTs = start.getTime();
    } else if (dateRange === 'custom' && customStart && customEnd) {
       startTs = new Date(customStart).getTime();
       const end = new Date(customEnd);
       end.setHours(23,59,59,999);
       endTs = end.getTime();
    }

    const results = StorageService.getFilteredRecords(startTs, endTs, filterFarmerId, filterProductId);
    setFilteredRecords(results);
    setStats(StorageService.calculateStats(results));
  };

  // Unified File Saving Logic (Bridge > Download Link)
  const saveFile = async (blob: Blob, filename: string) => {
    // 1. Android Bridge (APK Environment)
    if (window.AndroidBridge) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64Data = reader.result as string;
        // Pass the full Data URL to Android; native code will handle stripping the prefix
        window.AndroidBridge?.saveFile(base64Data, filename);
      };
      reader.readAsDataURL(blob);
      return;
    }

    // 2. Web Browser Fallback (Desktop/Mobile Web)
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  };

  const handleExport = () => {
    const headers = ['日期', '农户', '产品', '星级', '毛重', '皮重', '净重', '单价', '总价/金额', '状态/备注'];
    const csvContent = [
      headers.join(','),
      ...filteredRecords.map(r => {
        const farmerName = farmers.find(f => f.id === r.farmerId)?.name || 'Unknown';
        const productName = r.productId ? (products.find(p => p.id === r.productId)?.name || 'Unknown') : '-';
        return [
          new Date(r.createdAt).toLocaleDateString(),
          farmerName,
          productName,
          r.qualityGrade || '-',
          r.grossWeight || 0,
          r.tareWeight || 0,
          r.netWeight || 0,
          r.unitPrice || 0,
          r.totalPrice.toFixed(2),
          r.status === RecordStatus.PAYMENT ? `结算: ${r.notes}` : `${r.status} ${r.notes ? '(' + r.notes + ')' : ''}`
        ].join(',');
      })
    ].join('\n');

    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    saveFile(blob, `采购报表_${new Date().toISOString().split('T')[0]}.csv`);
  };

  const startEdit = (record: ProcurementRecord) => {
    setEditingRecord(record);
    setEditGrossWeight(record.grossWeight.toString());
    setEditUnitPrice(record.unitPrice ? record.unitPrice.toString() : '');
    setEditReason('');
  };

  const saveEdit = () => {
    if (!editingRecord) return;
    
    const finalReason = editReason.trim() || "手动修正";
    const updates: Partial<ProcurementRecord> = {};
    const newGross = parseFloat(editGrossWeight);
    const newPrice = parseFloat(editUnitPrice);

    if (!isNaN(newGross) && newGross > 0 && newGross !== editingRecord.grossWeight) {
      updates.grossWeight = newGross;
    }

    if (!isNaN(newPrice) && newPrice >= 0 && newPrice !== editingRecord.unitPrice) {
      updates.unitPrice = newPrice;
    }

    if (Object.keys(updates).length > 0) {
      StorageService.updateRecordWithAudit(
        editingRecord.id,
        updates,
        finalReason
      );
      setEditingRecord(null);
      refreshData();
    } else {
      alert("未检测到数据变更");
    }
  };

  const handleGenerateImage = async () => {
    if (!billRef.current) return;
    try {
        const canvas = await html2canvas(billRef.current, {
            scale: 2, 
            backgroundColor: '#ffffff'
        });
        
        canvas.toBlob((blob) => {
            if (blob) {
                saveFile(blob, `账单_${new Date().getTime()}.png`);
            }
        }, 'image/png');

    } catch (e) {
        console.error("Image generation failed", e);
        alert("图片生成失败");
    }
  };

  return (
    <div className="space-y-4 pb-24">
      {/* View Toggle & Export */}
      <div className="flex justify-between items-center bg-white p-2 rounded-lg border border-slate-100 shadow-sm sticky top-0 z-10">
        <div className="flex bg-slate-100 rounded-lg p-1">
          <button
            onClick={() => setView('records')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${view === 'records' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}
          >
            记录
          </button>
          <button
            onClick={() => setView('audit')}
            className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${view === 'audit' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}
          >
            审计
          </button>
        </div>
        
        <div className="flex gap-2">
            <button 
              onClick={() => setShowFilters(!showFilters)}
              className={`p-2 rounded-full transition ${showFilters ? 'bg-blue-100 text-blue-600' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              <Filter className="w-5 h-5" />
            </button>
            {view === 'records' && (
              <>
                 <button 
                    onClick={() => setShowBillModal(true)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-full transition"
                 >
                    <Printer className="w-5 h-5" />
                 </button>
                 <button 
                    onClick={handleExport}
                    className="p-2 text-green-600 hover:bg-green-50 rounded-full transition"
                 >
                    <Download className="w-5 h-5" />
                 </button>
              </>
            )}
        </div>
      </div>

      {/* Filters Area */}
      {showFilters && (
        <div className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm space-y-3 animate-in fade-in slide-in-from-top-2">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">时间范围</label>
              <div className="flex gap-2 mb-2">
                {['today', 'week', 'month', 'custom'].map((range) => (
                  <button
                    key={range}
                    onClick={() => setDateRange(range as any)}
                    className={`px-3 py-1 rounded-full text-xs font-bold border ${dateRange === range ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200'}`}
                  >
                    {range === 'today' ? '今日' : range === 'week' ? '近7天' : range === 'month' ? '近30天' : '自定义'}
                  </button>
                ))}
              </div>
              {dateRange === 'custom' && (
                <div className="flex gap-2 items-center text-sm">
                   <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className="border rounded p-1" />
                   <span>-</span>
                   <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className="border rounded p-1" />
                </div>
              )}
            </div>
            
            <div className="flex gap-2">
              <div className="flex-1">
                <label className="block text-xs font-bold text-slate-500 mb-1">农户筛选</label>
                <select 
                  value={filterFarmerId} 
                  onChange={e => setFilterFarmerId(e.target.value)}
                  className="w-full p-2 border rounded-lg text-sm bg-slate-50"
                >
                  <option value="">全部农户</option>
                  {farmers.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                </select>
              </div>
              <div className="flex-1">
                <label className="block text-xs font-bold text-slate-500 mb-1">产品筛选</label>
                <select 
                  value={filterProductId} 
                  onChange={e => setFilterProductId(e.target.value)}
                  className="w-full p-2 border rounded-lg text-sm bg-slate-50"
                >
                  <option value="">全部产品</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            </div>
        </div>
      )}

      {/* Stats Cards */}
      {view === 'records' && (
        <div className="grid grid-cols-2 gap-2">
           <div className="bg-gradient-to-br from-green-50 to-emerald-100 p-3 rounded-xl border border-green-100">
              <p className="text-xs text-green-700 font-bold opacity-70">采购总净重</p>
              <p className="text-xl font-bold text-green-900">{stats.totalNetWeight.toFixed(2)} <span className="text-xs">kg</span></p>
              <div className="flex gap-2 mt-1 text-[10px] text-green-800">
                 <span>已定: {stats.pricedWeight.toFixed(0)}</span>
                 <span className="opacity-50">|</span>
                 <span className="text-orange-700">未定: {stats.unpricedWeight.toFixed(0)}</span>
              </div>
           </div>
           <div className="bg-gradient-to-br from-blue-50 to-indigo-100 p-3 rounded-xl border border-blue-100">
              <p className="text-xs text-blue-700 font-bold opacity-70">财务统计</p>
              <div className="flex justify-between items-baseline">
                <p className="text-lg font-bold text-blue-900">¥{stats.totalProcurementCost.toFixed(0)}</p>
                <span className="text-[10px] text-blue-600">应付</span>
              </div>
              <div className="flex justify-between items-baseline mt-1 border-t border-blue-200 pt-1">
                <p className="text-sm font-bold text-slate-600">¥{stats.totalSettledAmount.toFixed(0)}</p>
                <span className="text-[10px] text-slate-500">已付</span>
              </div>
           </div>
        </div>
      )}

      <div className="space-y-3">
        {view === 'records' ? (
          filteredRecords.length === 0 ? (
            <div className="text-center py-10 text-slate-400">暂无符合条件的记录</div>
          ) : (
            filteredRecords.map(record => {
              const farmer = farmers.find(f => f.id === record.farmerId);
              
              // Render Payment Record
              if (record.status === RecordStatus.PAYMENT) {
                return (
                  <div key={record.id} className="bg-yellow-50 p-4 rounded-xl border border-yellow-100 shadow-sm flex justify-between items-center">
                    <div>
                      <h4 className="font-bold text-slate-800 text-base">现金结算</h4>
                      <p className="text-xs text-slate-500">{farmer?.name} • {new Date(record.createdAt).toLocaleDateString()}</p>
                      {record.notes && <p className="text-xs text-slate-400 mt-1 italic">"{record.notes}"</p>}
                    </div>
                    <div className="text-right">
                       <p className="font-bold text-lg text-yellow-700">- ¥{Math.abs(record.totalPrice).toFixed(2)}</p>
                       <span className="text-[10px] bg-yellow-200 text-yellow-800 px-1.5 py-0.5 rounded">已支付</span>
                    </div>
                  </div>
                )
              }

              // Render Procurement Record
              const product = products.find(p => p.id === record.productId);
              return (
                <div key={record.id} className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm active:bg-slate-50 transition">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="font-bold text-slate-800 text-lg">{product?.name} 
                        <span className="inline-flex items-center ml-2 align-middle">
                           {Array.from({length: record.qualityGrade || 0}).map((_, i) => (
                             <Star key={i} className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                           ))}
                        </span>
                      </h4>
                      <p className="text-sm text-slate-500">{farmer?.name}</p>
                      {record.notes && (
                          <p className="text-xs text-slate-400 mt-1 bg-slate-50 px-1.5 py-0.5 rounded inline-block">备注: {record.notes}</p>
                      )}
                    </div>
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                      record.status === 'UNPRICED' ? 'bg-slate-100 text-slate-500' : 'bg-green-100 text-green-700'
                    }`}>
                      {record.status === 'UNPRICED' ? '未定价' : '已定价'}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2 text-sm mt-3 pt-3 border-t border-slate-50">
                    <div>
                      <p className="text-xs text-slate-400">净重</p>
                      <p className="font-mono font-medium">{record.netWeight.toFixed(2)} kg</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">单价</p>
                      <p className="font-mono font-medium">{record.unitPrice ? `¥${record.unitPrice}` : '-'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-400">总价</p>
                      <p className="font-mono font-bold text-slate-800">
                        {record.totalPrice ? `¥${record.totalPrice.toFixed(2)}` : '-'}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-center mt-3 text-xs text-slate-400">
                    <span>{new Date(record.createdAt).toLocaleDateString()} {new Date(record.createdAt).getHours()}:{new Date(record.createdAt).getMinutes().toString().padStart(2,'0')}</span>
                    <button 
                      onClick={() => startEdit(record)}
                      className="text-blue-600 flex items-center gap-1 px-2 py-1 hover:bg-blue-50 rounded bg-blue-50/50"
                    >
                      <Edit2 className="w-3 h-3" /> 修改
                    </button>
                  </div>
                </div>
              );
            })
          )
        ) : (
          auditLogs.map(log => (
            <div key={log.id} className="bg-white p-4 rounded-xl border border-slate-100 shadow-sm text-sm">
                <div className="flex justify-between text-slate-400 text-xs mb-2">
                  <span>{new Date(log.timestamp).toLocaleString()}</span>
                  <span className="font-mono">ID: {log.recordId.slice(0, 4)}</span>
                </div>
                <div className="mb-2">
                  <span className="font-bold text-slate-700">{log.fieldChanged === 'grossWeight' ? '毛重' : log.fieldChanged === 'unitPrice' ? '单价' : log.fieldChanged}</span> 变更:
                  <div className="flex items-center gap-2 mt-1">
                    <span className="line-through text-red-400">{log.oldValue}</span>
                    <span>→</span>
                    <span className="text-green-600 font-bold">{log.newValue}</span>
                  </div>
                </div>
                <div className="bg-slate-50 p-2 rounded text-slate-600 text-xs italic">
                  原因: "{log.changeReason}"
                </div>
            </div>
          ))
        )}
      </div>

      {/* Edit Modal (Expanded for Unit Price) */}
      {editingRecord && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-5 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-slate-800">修正数据</h3>
              <button onClick={() => setEditingRecord(null)} className="text-slate-400 p-1">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">修正毛重 (kg)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    inputMode="decimal"
                    value={editGrossWeight}
                    onChange={(e) => setEditGrossWeight(e.target.value)}
                    className="w-full p-3 border border-slate-200 rounded-lg focus:border-blue-500 outline-none text-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">修正单价 (¥)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    inputMode="decimal"
                    value={editUnitPrice}
                    onChange={(e) => setEditUnitPrice(e.target.value)}
                    placeholder="未定价"
                    className="w-full p-3 border border-slate-200 rounded-lg focus:border-blue-500 outline-none text-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">变更原因 (可选)</label>
                <textarea 
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  className="w-full p-3 border border-slate-200 rounded-lg focus:border-blue-500 outline-none resize-none"
                  rows={2}
                  placeholder="如为空，默认为“手动修正”"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button 
                  onClick={() => setEditingRecord(null)}
                  className="py-3 text-slate-600 bg-slate-100 rounded-xl font-medium"
                >
                  取消
                </button>
                <button 
                  onClick={saveEdit}
                  className="py-3 bg-blue-600 text-white rounded-xl font-bold"
                >
                  确认修改
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bill Generation Modal */}
      {showBillModal && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4 backdrop-blur-sm">
             <div className="bg-white rounded-xl shadow-2xl w-full max-w-sm flex flex-col max-h-[90vh]">
                <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                    <h3 className="font-bold text-slate-800">生成账单</h3>
                    <button onClick={() => setShowBillModal(false)}><X className="w-6 h-6 text-slate-400" /></button>
                </div>
                
                <div className="flex-1 overflow-auto bg-slate-100 p-4">
                    {/* Thermal Printer Layout Simulation */}
                    <div id="print-area" ref={billRef} className="bg-white p-4 shadow-sm mx-auto w-full text-black font-mono text-sm">
                        <div className="text-center border-b border-dashed border-black pb-2 mb-2">
                            <h2 className="text-xl font-bold">蔬菜批发结算单</h2>
                            <div className="text-xs mt-2 text-slate-600">
                                <p>打印时间: {new Date().toLocaleString()}</p>
                            </div>
                        </div>
                        
                        {filterFarmerId && (
                           <div className="mb-2">
                              <span className="font-bold">农户:</span> {farmers.find(f => f.id === filterFarmerId)?.name}
                           </div>
                        )}
                        
                        <div className="border-b border-dashed border-black mb-2"></div>
                        
                        <div className="space-y-1 mb-2">
                            {filteredRecords.map((r, idx) => {
                                const pName = products.find(p => p.id === r.productId)?.name || (r.status === RecordStatus.PAYMENT ? '现金结算' : '未知');
                                
                                // Format date for each item
                                const dateObj = new Date(r.createdAt);
                                const dateStr = `${(dateObj.getMonth() + 1).toString().padStart(2, '0')}-${dateObj.getDate().toString().padStart(2, '0')} ${dateObj.getHours().toString().padStart(2, '0')}:${dateObj.getMinutes().toString().padStart(2, '0')}`;

                                if (r.status === RecordStatus.PAYMENT) {
                                     return (
                                        <div key={idx} className="flex flex-col mb-1 pb-1 border-b border-dotted border-slate-200 last:border-0">
                                            <div className="flex justify-between font-bold text-slate-700">
                                                <span>{pName}</span>
                                                <span>-¥{Math.abs(r.totalPrice).toFixed(2)}</span>
                                            </div>
                                            <div className="text-[10px] text-slate-400 text-right">{dateStr}</div>
                                        </div>
                                     )
                                }
                                return (
                                    <div key={idx} className="flex flex-col mb-1 pb-1 border-b border-dotted border-slate-200 last:border-0">
                                        <div className="flex justify-between">
                                            <span className="font-bold">{pName}</span>
                                            <span className="font-bold">¥{r.totalPrice.toFixed(2)}</span>
                                        </div>
                                        <div className="flex justify-between text-xs">
                                            <span>{r.netWeight.toFixed(2)}kg x {r.unitPrice ? r.unitPrice + '元/kg' : '?'}</span>
                                            <span>{r.qualityGrade}星</span>
                                        </div>
                                        <div className="text-[10px] text-slate-500 mt-0.5 text-right">
                                            {dateStr}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                        
                        <div className="border-b border-dashed border-black mb-2"></div>
                        
                        <div className="flex justify-between font-bold text-lg">
                            <span>总计:</span>
                            <span>¥{(stats.totalProcurementCost - stats.totalSettledAmount).toFixed(2)}</span>
                        </div>
                        <div className="text-center text-xs mt-4">
                            <p>谢谢惠顾!</p>
                        </div>
                    </div>
                </div>
                
                <div className="p-4 border-t border-slate-100 flex gap-3">
                    <button 
                        onClick={handleGenerateImage}
                        className="flex-1 py-3 bg-blue-600 text-white rounded-lg font-bold flex items-center justify-center gap-2"
                    >
                        <ImageIcon className="w-5 h-5" /> 保存/分享图片
                    </button>
                </div>
             </div>
          </div>
      )}
    </div>
  );
};

export default ReportsScreen;