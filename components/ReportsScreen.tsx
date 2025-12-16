import React, { useState, useEffect, useRef } from 'react';
import { StorageService } from '../services/storage';
import { ProcurementRecord, AuditLog, Farmer, Product, ReportStats, RecordStatus } from '../types';
import { Download, Edit2, X, Filter, Printer, Star, Image as ImageIcon, Trash2 } from 'lucide-react';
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

const formatDate = (ts: number) => {
    const d = new Date(ts);
    // Force YYYY-MM-DD format
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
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
  const [dateRange, setDateRange] = useState<'today' | 'yesterday' | 'week' | 'month' | 'custom'>('today');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  
  // New Filters
  const [filterType, setFilterType] = useState<'all' | 'procurement' | 'settlement'>('all');
  const [filterFarmerId, setFilterFarmerId] = useState('');
  const [filterProductId, setFilterProductId] = useState('');
  const [showFilters, setShowFilters] = useState(true);

  // Edit Modal State
  const [editingRecord, setEditingRecord] = useState<ProcurementRecord | null>(null);
  const [editNetWeight, setEditNetWeight] = useState<string>('');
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
  }, [allRecords, dateRange, customStart, customEnd, filterType, filterFarmerId, filterProductId]);

  const refreshData = () => {
    setAllRecords(StorageService.getRecords());
    setAuditLogs(StorageService.getAuditLogs().sort((a, b) => b.timestamp - a.timestamp));
    // Fetch ALL farmers (including deleted ones) to ensure history is visible
    const allFarmers = StorageService.getFarmers(true);
    // Sort so active farmers are first, deleted ones are last
    allFarmers.sort((a, b) => {
        if (a.isDeleted === b.isDeleted) return 0;
        return a.isDeleted ? 1 : -1;
    });
    setFarmers(allFarmers);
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
    } else if (dateRange === 'yesterday') {
      const start = new Date();
      start.setDate(start.getDate() - 1);
      start.setHours(0,0,0,0);
      startTs = start.getTime();
      
      const end = new Date();
      end.setDate(end.getDate() - 1);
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

    // Base filter from storage (handles date, farmer, product, and sorts desc)
    let results = StorageService.getFilteredRecords(startTs, endTs, filterFarmerId, filterProductId);

    // Apply Type Filter in memory
    if (filterType === 'procurement') {
        results = results.filter(r => r.status !== RecordStatus.PAYMENT);
    } else if (filterType === 'settlement') {
        results = results.filter(r => r.status === RecordStatus.PAYMENT);
    }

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
    const headers = ['日期', '时间', '农户', '类型', '产品', '星级', '毛重', '皮重', '净重', '单价', '总价/金额', '备注'];
    const csvContent = [
      headers.join(','),
      ...filteredRecords.map(r => {
        const dateObj = new Date(r.createdAt);
        // Use ISO-like format for CSV to avoid ambiguity
        const date = `${dateObj.getFullYear()}-${(dateObj.getMonth()+1).toString().padStart(2,'0')}-${dateObj.getDate().toString().padStart(2,'0')}`;
        const time = `${dateObj.getHours().toString().padStart(2,'0')}:${dateObj.getMinutes().toString().padStart(2,'0')}`;
        const farmerName = farmers.find(f => f.id === r.farmerId)?.name || 'Unknown';
        const isPayment = r.status === RecordStatus.PAYMENT;
        const productName = r.productId ? (products.find(p => p.id === r.productId)?.name || 'Unknown') : '-';
        
        return [
          date,
          time,
          farmerName,
          isPayment ? '结算' : '采购',
          productName,
          r.qualityGrade || '-',
          r.grossWeight || 0,
          r.tareWeight || 0,
          r.netWeight || 0,
          r.unitPrice || 0,
          r.totalPrice.toFixed(2),
          r.notes || ''
        ].join(',');
      })
    ].join('\n');

    const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
    saveFile(blob, `采购报表_${new Date().toISOString().split('T')[0]}.csv`);
  };

  const startEdit = (record: ProcurementRecord) => {
    setEditingRecord(record);
    setEditNetWeight(record.netWeight.toString());
    setEditUnitPrice(record.unitPrice ? record.unitPrice.toString() : '');
    setEditReason('');
  };

  const saveEdit = () => {
    if (!editingRecord) return;
    
    const finalReason = editReason.trim() || "手动修正";
    const updates: Partial<ProcurementRecord> = {};
    const newNet = parseFloat(editNetWeight);
    const newPrice = parseFloat(editUnitPrice);

    if (!isNaN(newNet) && newNet >= 0 && newNet !== editingRecord.netWeight) {
      updates.netWeight = newNet;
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

  const handleDelete = () => {
    if (!editingRecord) return;
    if (confirm("确认删除这条记录吗？\n删除后金额将自动回退。此操作不可撤销。")) {
        const reason = editReason.trim() || "手动删除";
        StorageService.deleteRecordWithAudit(editingRecord.id, reason);
        setEditingRecord(null);
        refreshData();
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
      <div className="flex justify-between items-center bg-white p-3 rounded-2xl border border-slate-200 shadow-sm sticky top-0 z-10">
        <div className="flex bg-slate-100 rounded-xl p-1">
          <button
            onClick={() => setView('records')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition ${view === 'records' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}
          >
            记录
          </button>
          <button
            onClick={() => setView('audit')}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition ${view === 'audit' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500'}`}
          >
            审计
          </button>
        </div>
        
        <div className="flex gap-2">
            <button 
              onClick={() => setShowFilters(!showFilters)}
              className={`p-3 rounded-xl transition ${showFilters ? 'bg-blue-100 text-blue-700' : 'text-slate-500 hover:bg-slate-50 bg-slate-100'}`}
            >
              <Filter className="w-5 h-5" />
            </button>
            {view === 'records' && (
              <>
                 <button 
                    onClick={() => setShowBillModal(true)}
                    className="p-3 text-blue-700 hover:bg-blue-50 rounded-xl transition bg-blue-50"
                 >
                    <Printer className="w-5 h-5" />
                 </button>
                 <button 
                    onClick={handleExport}
                    className="p-3 text-green-700 hover:bg-green-50 rounded-xl transition bg-green-50"
                 >
                    <Download className="w-5 h-5" />
                 </button>
              </>
            )}
        </div>
      </div>

      {/* Filters Area */}
      {showFilters && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4 animate-in fade-in slide-in-from-top-2">
            <div>
              <label className="block text-sm font-bold text-slate-500 mb-2">时间范围</label>
              <div className="flex gap-2 mb-2 flex-wrap">
                {['today', 'yesterday', 'week', 'month', 'custom'].map((range) => (
                  <button
                    key={range}
                    onClick={() => setDateRange(range as any)}
                    className={`px-3 py-2 rounded-full text-xs font-bold border transition ${dateRange === range ? 'bg-blue-600 text-white border-blue-600 shadow-md' : 'bg-white text-slate-600 border-slate-300'}`}
                  >
                    {range === 'today' ? '今日' : range === 'yesterday' ? '昨天' : range === 'week' ? '近7天' : range === 'month' ? '近30天' : '自定义'}
                  </button>
                ))}
              </div>
              {dateRange === 'custom' && (
                <div className="flex gap-2 items-center text-sm mt-3">
                   <input type="date" value={customStart} onChange={e => setCustomStart(e.target.value)} className="border-2 border-slate-200 rounded-lg p-3 bg-slate-50 text-base flex-1" />
                   <span className="text-slate-400 font-bold">-</span>
                   <input type="date" value={customEnd} onChange={e => setCustomEnd(e.target.value)} className="border-2 border-slate-200 rounded-lg p-3 bg-slate-50 text-base flex-1" />
                </div>
              )}
            </div>
            
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-1">
                 <label className="block text-sm font-bold text-slate-500 mb-2">类型筛选</label>
                 <select 
                    value={filterType}
                    onChange={e => setFilterType(e.target.value as any)}
                    className="w-full p-3 border-2 border-slate-200 rounded-xl text-base font-bold bg-slate-50 text-slate-800 outline-none"
                 >
                    <option value="all">全部记录</option>
                    <option value="procurement">仅采购</option>
                    <option value="settlement">仅结算</option>
                 </select>
              </div>
              <div className="col-span-1">
                <label className="block text-sm font-bold text-slate-500 mb-2">农户筛选</label>
                <select 
                  value={filterFarmerId} 
                  onChange={e => setFilterFarmerId(e.target.value)}
                  className="w-full p-3 border-2 border-slate-200 rounded-xl text-base font-bold bg-slate-50 text-slate-800 outline-none"
                >
                  <option value="">全部农户</option>
                  {farmers.map(f => (
                      <option key={f.id} value={f.id}>
                          {f.name} {f.isDeleted ? '(已删除)' : ''}
                      </option>
                  ))}
                </select>
              </div>
              <div className="col-span-1">
                <label className="block text-sm font-bold text-slate-500 mb-2">产品筛选</label>
                <select 
                  value={filterProductId} 
                  onChange={e => setFilterProductId(e.target.value)}
                  className="w-full p-3 border-2 border-slate-200 rounded-xl text-base font-bold bg-slate-50 text-slate-800 outline-none"
                >
                  <option value="">全部产品</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            </div>
        </div>
      )}

      {/* Stats Cards - Enhanced Visibility */}
      {view === 'records' && (
        <div className="grid grid-cols-2 gap-3">
           <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-2xl border border-green-200 shadow-sm">
              <p className="text-sm text-green-800 font-bold opacity-80 mb-1">采购总净重</p>
              <p className="text-2xl font-black text-green-900 mb-2">{stats.totalNetWeight.toFixed(2)} <span className="text-sm font-bold">kg</span></p>
              <div className="flex flex-col gap-1 text-xs font-bold text-green-800">
                 <span className="bg-green-200/50 px-2 py-0.5 rounded-md w-fit">已定: {stats.pricedWeight.toFixed(0)}</span>
                 <span className="text-orange-700 bg-orange-100 px-2 py-0.5 rounded-md w-fit">未定: {stats.unpricedWeight.toFixed(0)}</span>
              </div>
           </div>
           <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-2xl border border-blue-200 shadow-sm">
              <p className="text-sm text-blue-800 font-bold opacity-80 mb-1">财务统计</p>
              <div className="flex justify-between items-baseline mb-2">
                <p className="text-2xl font-black text-blue-900">¥{stats.totalProcurementCost.toFixed(0)}</p>
                <span className="text-xs font-bold text-white bg-blue-500 px-2 py-0.5 rounded">应付</span>
              </div>
              <div className="flex justify-between items-baseline pt-2 border-t border-blue-200/50">
                <p className="text-lg font-bold text-slate-700">¥{stats.totalSettledAmount.toFixed(0)}</p>
                <span className="text-xs font-bold text-slate-500">已付</span>
              </div>
           </div>
        </div>
      )}

      <div className="space-y-3">
        {view === 'records' ? (
          filteredRecords.length === 0 ? (
            <div className="text-center py-10 text-slate-400 font-bold">暂无符合条件的记录</div>
          ) : (
            filteredRecords.map(record => {
              const farmer = farmers.find(f => f.id === record.farmerId);
              
              // Render Payment Record (Settlement)
              if (record.status === RecordStatus.PAYMENT) {
                return (
                  <div key={record.id} className="bg-yellow-50 p-5 rounded-2xl border border-yellow-200 shadow-sm flex justify-between items-center">
                    <div>
                      <h4 className="font-extrabold text-slate-800 text-lg mb-1 flex items-center gap-2">
                          现金结算
                          {farmer?.isDeleted && <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded font-bold">农户已删除</span>}
                      </h4>
                      <p className="text-sm font-medium text-slate-600 mb-1">{farmer?.name || '未知农户'}</p>
                      <p className="text-xs text-slate-400 font-medium">
                        {formatDate(record.createdAt)} {new Date(record.createdAt).getHours()}:{new Date(record.createdAt).getMinutes().toString().padStart(2,'0')}
                      </p>
                    </div>
                    <div className="text-right">
                       <p className="font-black text-2xl text-yellow-800">- ¥{Math.abs(record.totalPrice).toFixed(2)}</p>
                       <span className="text-xs font-bold bg-yellow-200 text-yellow-900 px-2 py-1 rounded-md inline-block mt-1">已支付</span>
                    </div>
                  </div>
                )
              }

              // Render Procurement Record
              const product = products.find(p => p.id === record.productId);
              return (
                <div key={record.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm active:bg-slate-50 transition">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="font-extrabold text-slate-800 text-xl">{product?.name} 
                        <span className="inline-flex items-center ml-2 align-middle bg-yellow-50 border border-yellow-100 px-1.5 py-0.5 rounded-md">
                           <span className="text-sm font-bold text-yellow-700 mr-0.5">{record.qualityGrade}</span>
                           <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" />
                        </span>
                      </h4>
                      <div className="flex items-center gap-2 mt-1">
                          <p className="text-base font-bold text-slate-500">{farmer?.name}</p>
                          {farmer?.isDeleted && <span className="text-[10px] bg-red-50 text-red-600 px-1.5 py-0.5 rounded font-bold border border-red-100">已删除</span>}
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-lg text-xs font-bold ${
                      record.status === 'UNPRICED' ? 'bg-slate-100 text-slate-500' : 'bg-green-100 text-green-800'
                    }`}>
                      {record.status === 'UNPRICED' ? '未定价' : '已定价'}
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2 text-sm mt-3 pt-3 border-t border-slate-100">
                    <div>
                      <p className="text-xs font-bold text-slate-400 mb-0.5">净重</p>
                      <p className="font-mono font-black text-lg text-slate-800">{record.netWeight.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-400 mb-0.5">单价</p>
                      <p className="font-mono font-bold text-base text-slate-700">{record.unitPrice ? `¥${record.unitPrice}` : '-'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-bold text-slate-400 mb-0.5">总价</p>
                      <p className="font-mono font-black text-xl text-blue-900">
                        {record.totalPrice ? `¥${record.totalPrice.toFixed(2)}` : '-'}
                      </p>
                    </div>
                  </div>
                  
                  {record.notes && (
                     <div className="mt-3 bg-slate-50 px-3 py-2 rounded-lg border border-slate-100">
                        <p className="text-sm text-slate-600 font-medium">备注: {record.notes}</p>
                     </div>
                  )}

                  <div className="flex justify-between items-center mt-3 text-xs text-slate-400 font-medium">
                    <span>{formatDate(record.createdAt)} {new Date(record.createdAt).getHours()}:{new Date(record.createdAt).getMinutes().toString().padStart(2,'0')}</span>
                    <button 
                      onClick={() => startEdit(record)}
                      className="text-blue-700 flex items-center gap-1 px-3 py-1.5 hover:bg-blue-50 rounded-lg bg-blue-50/50 font-bold"
                    >
                      <Edit2 className="w-4 h-4" /> 修改/删除
                    </button>
                  </div>
                </div>
              );
            })
          )
        ) : (
          auditLogs.map(log => (
            <div key={log.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm text-sm">
                <div className="flex justify-between text-slate-400 text-xs mb-2 font-mono">
                  <span>{new Date(log.timestamp).toLocaleString()}</span>
                  <span>ID: {log.recordId.slice(0, 4)}</span>
                </div>
                <div className="mb-3">
                  <span className="font-bold text-slate-700 text-base">{log.fieldChanged === 'netWeight' ? '净重' : log.fieldChanged === 'grossWeight' ? '毛重' : log.fieldChanged === 'unitPrice' ? '单价' : log.fieldChanged}</span> 变更:
                  <div className="flex items-center gap-3 mt-1 text-lg">
                    <span className="line-through text-red-400 font-medium">{log.oldValue}</span>
                    <span className="text-slate-300">→</span>
                    <span className="text-green-700 font-black">{log.newValue}</span>
                  </div>
                </div>
                <div className="bg-slate-50 p-3 rounded-xl text-slate-600 text-sm font-medium border border-slate-100">
                  原因: "{log.changeReason}"
                </div>
            </div>
          ))
        )}
      </div>

      {/* Edit Modal */}
      {editingRecord && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-6 animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-slate-800">修正数据</h3>
              <button onClick={() => setEditingRecord(null)} className="text-slate-400 p-2 hover:bg-slate-50 rounded-full">
                <X className="w-7 h-7" />
              </button>
            </div>
            
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-500 mb-2">修正净重 (kg)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    inputMode="decimal"
                    value={editNetWeight}
                    onChange={(e) => setEditNetWeight(e.target.value)}
                    className="w-full p-4 border-2 border-slate-200 rounded-2xl focus:border-blue-500 outline-none text-xl font-bold text-center"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-500 mb-2">修正单价 (¥)</label>
                  <input 
                    type="number" 
                    step="0.01"
                    inputMode="decimal"
                    value={editUnitPrice}
                    onChange={(e) => setEditUnitPrice(e.target.value)}
                    placeholder="未定价"
                    className="w-full p-4 border-2 border-slate-200 rounded-2xl focus:border-blue-500 outline-none text-xl font-bold text-center"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-500 mb-2">变更原因 (可选)</label>
                <textarea 
                  value={editReason}
                  onChange={(e) => setEditReason(e.target.value)}
                  className="w-full p-4 border-2 border-slate-200 rounded-2xl focus:border-blue-500 outline-none resize-none text-base"
                  rows={2}
                  placeholder="如为空，默认为“手动修正”"
                />
              </div>
              <div className="grid grid-cols-2 gap-4 pt-2">
                <button 
                  onClick={() => setEditingRecord(null)}
                  className="py-4 text-slate-600 bg-slate-100 rounded-2xl font-bold text-lg"
                >
                  取消
                </button>
                <button 
                  onClick={saveEdit}
                  className="py-4 bg-blue-600 text-white rounded-2xl font-bold text-lg shadow-lg shadow-blue-200"
                >
                  确认修改
                </button>
              </div>

              {/* Delete Button */}
              <button 
                onClick={handleDelete}
                className="w-full py-3 mt-4 text-red-500 font-bold bg-red-50 hover:bg-red-100 rounded-2xl flex items-center justify-center gap-2 transition"
              >
                <Trash2 className="w-5 h-5" /> 删除此记录
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bill Generation Modal */}
      {showBillModal && (
          <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-[60] p-4 backdrop-blur-sm">
             <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm flex flex-col max-h-[90vh]">
                <div className="p-5 border-b border-slate-100 flex justify-between items-center">
                    <h3 className="font-bold text-xl text-slate-800">生成账单</h3>
                    <button onClick={() => setShowBillModal(false)}><X className="w-7 h-7 text-slate-400" /></button>
                </div>
                
                <div className="flex-1 overflow-auto bg-slate-100 p-5">
                    {/* Thermal Printer Layout Simulation - Kept mono for receipts */}
                    <div id="print-area" ref={billRef} className="bg-white p-5 shadow-sm mx-auto w-full text-black font-mono text-sm leading-relaxed">
                        <div className="text-center border-b-2 border-dashed border-black pb-4 mb-4">
                            <h2 className="text-2xl font-black mb-2">蔬菜批发结算单</h2>
                            <div className="text-xs text-slate-600">
                                <p>打印时间: {new Date().toLocaleString()}</p>
                            </div>
                        </div>
                        
                        {filterFarmerId && (
                           <div className="mb-4 text-base">
                              <span className="font-bold">农户:</span> {farmers.find(f => f.id === filterFarmerId)?.name}
                           </div>
                        )}
                        
                        <div className="border-b-2 border-dashed border-black mb-4"></div>
                        
                        <div className="space-y-3 mb-4">
                            {filteredRecords.map((r, idx) => {
                                const pName = products.find(p => p.id === r.productId)?.name || (r.status === RecordStatus.PAYMENT ? '现金结算' : '未知');
                                const dateObj = new Date(r.createdAt);
                                const dateStr = `${(dateObj.getMonth() + 1).toString().padStart(2, '0')}-${dateObj.getDate().toString().padStart(2, '0')} ${dateObj.getHours().toString().padStart(2, '0')}:${dateObj.getMinutes().toString().padStart(2, '0')}`;

                                if (r.status === RecordStatus.PAYMENT) {
                                     return (
                                        <div key={idx} className="flex flex-col border-b border-dotted border-slate-300 pb-2">
                                            <div className="flex justify-between font-bold text-base">
                                                <span>{pName}</span>
                                                <span>-¥{Math.abs(r.totalPrice).toFixed(2)}</span>
                                            </div>
                                            <div className="text-xs text-slate-500 text-right">{dateStr}</div>
                                        </div>
                                     )
                                }
                                return (
                                    <div key={idx} className="flex flex-col border-b border-dotted border-slate-300 pb-2">
                                        <div className="flex justify-between text-base">
                                            <span className="font-bold">{pName}</span>
                                            <span className="font-bold">¥{r.totalPrice.toFixed(2)}</span>
                                        </div>
                                        <div className="flex justify-between text-sm mt-1">
                                            <span>{r.netWeight.toFixed(2)}kg x {r.unitPrice ? r.unitPrice + '元' : '?'}</span>
                                            <span>{r.qualityGrade}星</span>
                                        </div>
                                        <div className="text-xs text-slate-500 mt-1 text-right">
                                            {dateStr}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                        
                        <div className="border-b-2 border-dashed border-black mb-4"></div>
                        
                        <div className="flex justify-between font-black text-xl">
                            <span>总计:</span>
                            <span>¥{(stats.totalProcurementCost - stats.totalSettledAmount).toFixed(2)}</span>
                        </div>
                        <div className="text-center text-sm mt-6 font-bold">
                            <p>谢谢惠顾!</p>
                        </div>
                    </div>
                </div>
                
                <div className="p-5 border-t border-slate-100 flex gap-4">
                    <button 
                        onClick={handleGenerateImage}
                        className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-bold flex items-center justify-center gap-2 text-lg shadow-lg shadow-blue-200 active:bg-blue-700"
                    >
                        <ImageIcon className="w-6 h-6" /> 保存图片
                    </button>
                </div>
             </div>
          </div>
      )}
    </div>
  );
};

export default ReportsScreen;