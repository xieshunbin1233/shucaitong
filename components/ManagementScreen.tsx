import React, { useState, useEffect } from 'react';
import { StorageService } from '../services/storage';
import { Farmer, Product, TarePreset } from '../types';
import { Users, Settings, Database, ChevronRight, Trash2, RotateCcw, Plus, Save, Download, Upload, Wallet, Copy, Check, Info, Mail, Phone, User, TrendingDown, Share2, BookOpen, X, AlertCircle, Edit2, AlertTriangle } from 'lucide-react';

// Declare the Android Interface
declare global {
  interface Window {
    AndroidBridge?: {
      saveFile: (base64Data: string, fileName: string) => void;
    }
  }
}

type SubView = 'menu' | 'farmers' | 'settings' | 'backup' | 'about' | 'guide';

const ManagementScreen: React.FC = () => {
  const [view, setView] = useState<SubView>('menu');

  // Component rendering based on view state
  const renderContent = () => {
    switch (view) {
      case 'farmers': return <FarmerManager onBack={() => setView('menu')} />;
      case 'settings': return <SettingsManager onBack={() => setView('menu')} />;
      case 'backup': return <BackupManager onBack={() => setView('menu')} />;
      case 'about': return <AboutScreen onBack={() => setView('menu')} />;
      case 'guide': return <GuideScreen onBack={() => setView('menu')} />;
      default: return (
        <div className="space-y-4 pt-2">
          <MenuCard 
            icon={<BookOpen className="w-8 h-8 text-orange-600" />} 
            title="操作指导" 
            desc="新手入门、核心流程说明"
            onClick={() => setView('guide')} 
          />
          <MenuCard 
            icon={<Users className="w-8 h-8 text-blue-600" />} 
            title="农户管理" 
            desc="新增农户、结算余额、恢复删除"
            onClick={() => setView('farmers')} 
          />
          <MenuCard 
            icon={<Settings className="w-8 h-8 text-green-600" />} 
            title="基础设置" 
            desc="管理产品种类、皮重预设"
            onClick={() => setView('settings')} 
          />
          <MenuCard 
            icon={<Database className="w-8 h-8 text-purple-600" />} 
            title="数据备份" 
            desc="导出数据、恢复备份"
            onClick={() => setView('backup')} 
          />
          <MenuCard 
            icon={<Info className="w-8 h-8 text-slate-600" />} 
            title="关于软件" 
            desc="作者信息、联系方式、版本号"
            onClick={() => setView('about')} 
          />
        </div>
      );
    }
  };

  return (
    <div className="pb-24">
      {renderContent()}
    </div>
  );
};

// --- Sub Components ---

const MenuCard: React.FC<{ icon: React.ReactNode, title: string, desc: string, onClick: () => void }> = ({ icon, title, desc, onClick }) => (
  <div onClick={onClick} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between active:scale-[0.98] transition hover:bg-slate-50 min-h-[90px]">
    <div className="flex items-center gap-5">
      <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">{icon}</div>
      <div>
        <h3 className="font-extrabold text-lg text-slate-800 mb-1">{title}</h3>
        <p className="text-sm text-slate-500 font-medium">{desc}</p>
      </div>
    </div>
    <ChevronRight className="text-slate-300 w-6 h-6" />
  </div>
);

const GuideScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <div className="space-y-4">
    <div className="flex items-center gap-2 mb-2">
      <button onClick={onBack} className="text-slate-500 font-bold text-lg p-2">返回</button>
      <span className="text-slate-300">|</span>
      <h2 className="font-bold text-xl">操作指导</h2>
    </div>

    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-8">
      
      {/* Step 1 */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <span className="bg-green-600 text-white text-sm font-bold px-3 py-1 rounded-lg">步骤 1</span>
          <h3 className="font-bold text-lg text-slate-800">采购入库</h3>
        </div>
        <p className="text-base text-slate-600 leading-relaxed font-medium pl-1">
          在“采购”页面进行收货录入。选择农户和产品后，输入毛重和皮重（可使用预设）。<br/>
          <span className="text-sm text-slate-400 mt-1 block">注意：此时记录状态默认为“未定价”，方便现场快速录入，无需立即商定价格。</span>
        </p>
      </div>

      <div className="border-b border-slate-100"></div>

      {/* Step 2 */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <span className="bg-blue-600 text-white text-sm font-bold px-3 py-1 rounded-lg">步骤 2</span>
          <h3 className="font-bold text-lg text-slate-800">批量定价</h3>
        </div>
        <p className="text-base text-slate-600 leading-relaxed font-medium pl-1">
          收货结束后，进入“定价”页面。系统会自动将同一种产品、同一个品质等级的货物归为一组。<br/>
          输入今日该品类的收购单价，系统会<span className="font-bold text-blue-600">一次性计算</span>该组所有农户的金额，效率极高。
        </p>
      </div>

      <div className="border-b border-slate-100"></div>

      {/* Step 3 */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <span className="bg-purple-600 text-white text-sm font-bold px-3 py-1 rounded-lg">步骤 3</span>
          <h3 className="font-bold text-lg text-slate-800">对账与报表</h3>
        </div>
        <p className="text-base text-slate-600 leading-relaxed font-medium pl-1">
          在“报表”页面查看所有记录。支持按时间、农户、产品筛选。<br/>
          点击右上角图标可<span className="font-bold text-slate-700">生成图片账单</span>或<span className="font-bold text-slate-700">导出Excel表格</span>，方便通过微信发送给农户确认。
        </p>
      </div>

      <div className="border-b border-slate-100"></div>

      {/* Step 4 */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <span className="bg-orange-500 text-white text-sm font-bold px-3 py-1 rounded-lg">步骤 4</span>
          <h3 className="font-bold text-lg text-slate-800">财务结算</h3>
        </div>
        <p className="text-base text-slate-600 leading-relaxed font-medium pl-1">
          需要给农户结款时，请进入“管理 &rarr; 农户管理”。<br/>
          点击农户卡片上的<span className="font-bold text-orange-600">“结算”</span>按钮，输入支付金额。系统会自动扣减其账户余额，并生成一条付款记录。
        </p>
      </div>

      <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-100 mt-2">
         <h4 className="font-bold text-sm text-yellow-800 mb-2">💡 小贴士</h4>
         <ul className="text-sm text-yellow-700 space-y-1 list-disc list-inside font-medium">
            <li>在“基础设置”中预先设置好常用的筐子重量（皮重预设），可极大加快录入速度。</li>
            <li>定期在“数据备份”中导出数据，防止意外丢失。</li>
         </ul>
      </div>

    </div>
  </div>
);

const AboutScreen: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <div className="space-y-4">
    <div className="flex items-center gap-2 mb-2">
      <button onClick={onBack} className="text-slate-500 font-bold text-lg p-2">返回</button>
      <span className="text-slate-300">|</span>
      <h2 className="font-bold text-xl">关于软件</h2>
    </div>

    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
       <div className="text-center pt-4 pb-2">
          <div className="w-24 h-24 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-green-100 shadow-sm">
             <span className="text-5xl">🥦</span>
          </div>
          <h3 className="text-2xl font-black text-slate-800">蔬菜批发通</h3>
          <p className="text-sm text-slate-400 mt-1 font-bold">Version 1.0.0</p>
       </div>

       <div className="space-y-2">
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
             <div className="flex items-center gap-3">
                <div className="p-2 bg-white rounded-full text-slate-500 border border-slate-200">
                    <User className="w-5 h-5" />
                </div>
                <span className="text-base font-bold text-slate-600">软件作者</span>
             </div>
             <span className="text-base font-bold text-slate-900">谢顺彬</span>
          </div>

          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
             <div className="flex items-center gap-3">
                <div className="p-2 bg-white rounded-full text-blue-500 border border-slate-200">
                    <Phone className="w-5 h-5" />
                </div>
                <span className="text-base font-bold text-slate-600">联系电话</span>
             </div>
             <a href="tel:18650185502" className="text-base font-bold text-blue-700">18650185502</a>
          </div>

          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
             <div className="flex items-center gap-3">
                <div className="p-2 bg-white rounded-full text-purple-500 border border-slate-200">
                    <Mail className="w-5 h-5" />
                </div>
                <span className="text-base font-bold text-slate-600">电子邮箱</span>
             </div>
             <a href="mailto:xie.shunbin@gmail.com" className="text-xs font-bold text-blue-700 truncate max-w-[150px]">xie.shunbin@gmail.com</a>
          </div>
       </div>
       
       <div className="pt-4 border-t border-slate-50 text-center">
          <p className="text-xs text-slate-400">© 2024 VegWholesale Pro. All rights reserved.</p>
       </div>
    </div>
  </div>
);

const FarmerManager: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [showDeleted, setShowDeleted] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  
  // Stats
  const [totalDebt, setTotalDebt] = useState(0);
  const [debtCount, setDebtCount] = useState(0);

  // Settle Modal
  const [settleFarmer, setSettleFarmer] = useState<Farmer | null>(null);
  const [settleAmount, setSettleAmount] = useState('');

  useEffect(() => {
    loadFarmers();
  }, [showDeleted]);

  const loadFarmers = () => {
    const all = StorageService.getFarmers(true);
    // Calculate stats on active farmers only
    const activeFarmers = all.filter(f => !f.isDeleted);
    const debt = activeFarmers.reduce((sum, f) => sum + (f.balance > 0 ? f.balance : 0), 0);
    const count = activeFarmers.filter(f => f.balance > 0).length;
    
    setTotalDebt(debt);
    setDebtCount(count);

    if (showDeleted) {
        setFarmers(all.filter(f => f.isDeleted));
    } else {
        setFarmers(activeFarmers);
    }
  };

  const handleAdd = () => {
    if (newName) {
      StorageService.addFarmer(newName, newPhone);
      setNewName('');
      setNewPhone('');
      setIsAdding(false);
      loadFarmers();
    }
  };

  const handleDelete = (farmer: Farmer) => {
    // Strictly Check balance before delete
    // User Requirement: Can only delete if balance is 0.
    if (Math.abs(farmer.balance) > 0.01) {
        alert("该农户尚有余额未结清，无法删除！\n请点击“结算”按钮将金额归零后再试。");
        return;
    }

    if (confirm(`确认删除农户“${farmer.name}”？\n(记录保留，可在回收站恢复)`)) {
      StorageService.toggleFarmerDeleteStatus(farmer.id, true);
      loadFarmers();
    }
  };

  const handleRestore = (id: string) => {
    StorageService.toggleFarmerDeleteStatus(id, false);
    loadFarmers();
  };

  const handleSettle = () => {
    if (settleFarmer && settleAmount) {
      const amount = parseFloat(settleAmount);
      if (!isNaN(amount) && amount > 0) {
        // Only updates balance, does NOT delete farmer
        StorageService.updateFarmerBalance(settleFarmer.id, -amount, '现金结算');
        setSettleFarmer(null);
        setSettleAmount('');
        loadFarmers();
        alert("结算成功！余额已更新。");
      }
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <button onClick={onBack} className="text-slate-500 font-bold text-lg p-2">返回</button>
        <span className="text-slate-300">|</span>
        <h2 className="font-bold text-xl">农户管理</h2>
      </div>

      {/* Debt Summary Card */}
      {!showDeleted && (
        <div className="bg-gradient-to-r from-orange-500 to-red-500 rounded-2xl p-6 text-white shadow-md mb-4">
             <div className="flex items-center gap-2 mb-2 opacity-90">
                <TrendingDown className="w-6 h-6" />
                <span className="text-base font-bold">客户欠款统计 (应付)</span>
             </div>
             <div className="flex justify-between items-end mt-4">
                 <div>
                    <span className="text-4xl font-black block tracking-tight">¥{totalDebt.toFixed(2)}</span>
                    <span className="text-sm opacity-90 mt-1 block">涉及 {debtCount} 位农户</span>
                 </div>
                 <div className="text-xs bg-white/20 px-3 py-1 rounded-full font-bold backdrop-blur-sm">
                     实时数据
                 </div>
             </div>
        </div>
      )}

      <div className="flex justify-between items-center px-1">
        <button 
          onClick={() => setShowDeleted(!showDeleted)}
          className={`text-sm font-bold px-3 py-2 rounded-lg flex items-center gap-2 transition ${showDeleted ? 'bg-slate-200 text-slate-800' : 'text-slate-500 hover:bg-slate-100'}`}
        >
          {showDeleted ? <Users className="w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
          {showDeleted ? "返回活跃农户" : "查看回收站"}
        </button>
        {!showDeleted && (
          <button 
            onClick={() => setIsAdding(true)}
            className="bg-blue-600 text-white px-5 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2 shadow-sm active:bg-blue-700"
          >
            <Plus className="w-5 h-5" /> 新增农户
          </button>
        )}
      </div>

      {isAdding && (
        <div className="bg-white p-5 rounded-2xl border border-blue-200 shadow-sm animate-in fade-in slide-in-from-top-2">
          <h3 className="font-bold text-base mb-4 text-slate-800">新增农户信息</h3>
          <div className="space-y-4">
            <input 
              placeholder="姓名" 
              value={newName} 
              onChange={e => setNewName(e.target.value)}
              className="w-full p-3 border border-slate-200 rounded-xl text-base outline-none focus:border-blue-500"
            />
            <input 
              placeholder="电话 (可选)" 
              value={newPhone} 
              onChange={e => setNewPhone(e.target.value)}
              className="w-full p-3 border border-slate-200 rounded-xl text-base outline-none focus:border-blue-500"
            />
            <div className="flex gap-3 pt-2">
              <button onClick={() => setIsAdding(false)} className="flex-1 py-3 bg-slate-100 rounded-xl text-base font-bold text-slate-600">取消</button>
              <button onClick={handleAdd} className="flex-1 py-3 bg-blue-600 text-white rounded-xl text-base font-bold">保存</button>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {farmers.map(f => {
            const hasBalance = Math.abs(f.balance) > 0.01;
            return (
              <div key={f.id} className={`bg-white p-5 rounded-2xl border ${f.isDeleted ? 'border-red-100 bg-red-50' : 'border-slate-100'} shadow-sm flex justify-between items-center`}>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-extrabold text-xl text-slate-800">{f.name}</h4>
                    {f.isDeleted && <span className="text-xs bg-red-200 text-red-800 px-2 py-0.5 rounded font-bold">已删除</span>}
                  </div>
                  <p className="text-sm text-slate-500 font-medium mb-2">{f.phone || '无电话'}</p>
                  {!f.isDeleted && (
                    <div className={`text-base font-mono font-bold px-2 py-1 rounded inline-block ${f.balance > 0 ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-700'}`}>
                        余额: ¥{f.balance.toFixed(2)}
                    </div>
                  )}
                </div>
                
                <div className="flex items-center gap-3">
                  {f.isDeleted ? (
                    <button onClick={() => handleRestore(f.id)} className="p-3 bg-green-100 text-green-700 rounded-xl shadow-sm flex items-center gap-2 active:scale-95 transition">
                      <RotateCcw className="w-5 h-5" /> 恢复
                    </button>
                  ) : (
                    <>
                      <button onClick={() => setSettleFarmer(f)} className="px-4 py-2 bg-yellow-100 text-yellow-800 rounded-xl flex items-center gap-2 text-sm font-bold active:scale-95 transition">
                        <Wallet className="w-5 h-5" /> 结算
                      </button>
                      
                      {/* Delete Button - Disabled visually if has balance */}
                      <button 
                        onClick={() => handleDelete(f)} 
                        className={`p-3 rounded-xl transition border ${hasBalance ? 'text-slate-300 bg-slate-50 border-transparent cursor-not-allowed' : 'text-red-500 bg-white border-red-100 hover:bg-red-50'}`}
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
        })}
        {farmers.length === 0 && <p className="text-center text-slate-400 py-10 font-medium text-lg">{showDeleted ? "回收站为空" : "暂无农户数据"}</p>}
      </div>

      {/* Settle Modal */}
      {settleFarmer && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl">
             <h3 className="font-black text-2xl mb-1 text-slate-800">结算金额</h3>
             <p className="text-base text-slate-500 mb-6 font-medium">给 <span className="text-slate-800 font-bold">{settleFarmer.name}</span> 支付款项</p>
             
             <div className="bg-slate-50 p-4 rounded-xl mb-6 border border-slate-100">
               <span className="text-sm font-bold text-slate-400">当前余额 (应付)</span>
               <div className="text-3xl font-black text-slate-800 mt-1">¥{settleFarmer.balance.toFixed(2)}</div>
             </div>
             
             <input 
                type="number"
                placeholder="输入支付金额"
                value={settleAmount}
                onChange={e => setSettleAmount(e.target.value)}
                className="w-full p-4 border-2 border-blue-100 rounded-xl focus:border-blue-500 outline-none text-2xl font-bold mb-6 text-center text-blue-900"
                autoFocus
             />
             
             <div className="flex gap-4">
               <button onClick={() => setSettleFarmer(null)} className="flex-1 py-4 text-slate-600 bg-slate-100 rounded-xl font-bold text-lg active:bg-slate-200">取消</button>
               <button onClick={handleSettle} className="flex-1 py-4 bg-green-600 text-white rounded-xl font-bold text-lg shadow-lg shadow-green-200 active:bg-green-700">确认支付</button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

const SettingsManager: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [activeTab, setActiveTab] = useState<'products' | 'tare'>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [presets, setPresets] = useState<TarePreset[]>([]);
  
  // Input states
  const [pName, setPName] = useState('');
  const [pTare, setPTare] = useState('');
  const [tName, setTName] = useState('');
  const [tWeight, setTWeight] = useState('');

  // Editing States
  const [editProductId, setEditProductId] = useState<string | null>(null);
  const [editPresetId, setEditPresetId] = useState<string | null>(null);

  useEffect(() => {
    refresh();
  }, []);

  const refresh = () => {
    setProducts(StorageService.getProducts());
    setPresets(StorageService.getTarePresets());
  };

  const handleProductSubmit = () => {
    if (pName) {
        if (editProductId) {
            StorageService.updateProduct(editProductId, pName, parseFloat(pTare) || 0);
            setEditProductId(null);
        } else {
            StorageService.addProduct(pName, parseFloat(pTare) || 0);
        }
        setPName('');
        setPTare('');
        refresh();
    }
  };

  const startEditProduct = (p: Product) => {
      setEditProductId(p.id);
      setPName(p.name);
      setPTare(p.defaultTareWeight.toString());
  }

  const cancelEditProduct = () => {
      setEditProductId(null);
      setPName('');
      setPTare('');
  }

  const handlePresetSubmit = () => {
    if (tName && tWeight) {
        if (editPresetId) {
            StorageService.updateTarePreset(editPresetId, tName, parseFloat(tWeight));
            setEditPresetId(null);
        } else {
            StorageService.addTarePreset(tName, parseFloat(tWeight));
        }
        setTName('');
        setTWeight('');
        refresh();
    }
  };

  const startEditPreset = (t: TarePreset) => {
      setEditPresetId(t.id);
      setTName(t.name);
      setTWeight(t.weight.toString());
  }

  const cancelEditPreset = () => {
      setEditPresetId(null);
      setTName('');
      setTWeight('');
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <button onClick={onBack} className="text-slate-500 font-bold text-lg p-2">返回</button>
        <span className="text-slate-300">|</span>
        <h2 className="font-bold text-xl">基础设置</h2>
      </div>

      <div className="flex bg-slate-100 p-1.5 rounded-xl mb-6">
        <button 
          onClick={() => setActiveTab('products')}
          className={`flex-1 py-3 text-base font-bold rounded-lg transition ${activeTab === 'products' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400'}`}
        >
          产品列表
        </button>
        <button 
          onClick={() => setActiveTab('tare')}
          className={`flex-1 py-3 text-base font-bold rounded-lg transition ${activeTab === 'tare' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-400'}`}
        >
          皮重预设
        </button>
      </div>

      {activeTab === 'products' ? (
        <div className="space-y-6">
          <div className={`p-4 rounded-2xl border transition-colors ${editProductId ? 'bg-orange-50 border-orange-200' : 'bg-slate-50 border-slate-200'}`}>
             <div className="flex gap-3 mb-3">
                <input 
                  placeholder="产品名称" 
                  value={pName}
                  onChange={e => setPName(e.target.value)}
                  className="flex-1 p-3 border border-slate-200 rounded-xl text-base outline-none focus:border-green-500 min-w-0" 
                />
                <input 
                  placeholder="默认皮" 
                  type="number"
                  value={pTare}
                  onChange={e => setPTare(e.target.value)}
                  className="w-24 p-3 border border-slate-200 rounded-xl text-base outline-none focus:border-green-500 text-center"
                />
             </div>
             <div className="flex gap-2">
                {editProductId && (
                    <button onClick={cancelEditProduct} className="flex-1 bg-slate-200 text-slate-600 py-3 rounded-xl text-base font-bold">
                        取消
                    </button>
                )}
                <button 
                    onClick={handleProductSubmit} 
                    className={`flex-[2] py-3 rounded-xl text-base font-bold shadow-sm flex items-center justify-center gap-2 text-white ${editProductId ? 'bg-orange-500 active:bg-orange-600' : 'bg-green-600 active:bg-green-700'}`}
                >
                    {editProductId ? <><Save className="w-5 h-5" /> 保存修改</> : <><Plus className="w-5 h-5" /> 添加新产品</>}
                </button>
             </div>
          </div>
          
          <div className="space-y-3">
            {products.map(p => (
              <div key={p.id} className="flex justify-between items-center p-4 bg-white border border-slate-100 rounded-2xl shadow-sm">
                <span className="font-bold text-lg text-slate-800">{p.name}</span>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-slate-500 bg-slate-50 px-2 py-1 rounded">默认皮: {p.defaultTareWeight}kg</span>
                  <button onClick={() => startEditProduct(p)} className="text-blue-500 p-2 hover:bg-blue-50 rounded-lg">
                    <Edit2 className="w-5 h-5" />
                  </button>
                  <button onClick={() => { StorageService.deleteProduct(p.id); refresh(); }} className="text-red-400 p-2 hover:bg-red-50 rounded-lg">
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className={`p-4 rounded-2xl border transition-colors ${editPresetId ? 'bg-orange-50 border-orange-200' : 'bg-slate-50 border-slate-200'}`}>
             <div className="flex gap-3 mb-3">
                <input 
                  placeholder="预设名称 (如:大框)" 
                  value={tName}
                  onChange={e => setTName(e.target.value)}
                  className="flex-1 p-3 border border-slate-200 rounded-xl text-base outline-none focus:border-blue-500 min-w-0"
                />
                <input 
                  placeholder="重量" 
                  type="number"
                  value={tWeight}
                  onChange={e => setTWeight(e.target.value)}
                  className="w-24 p-3 border border-slate-200 rounded-xl text-base outline-none focus:border-blue-500 text-center"
                />
             </div>
             <div className="flex gap-2">
                {editPresetId && (
                    <button onClick={cancelEditPreset} className="flex-1 bg-slate-200 text-slate-600 py-3 rounded-xl text-base font-bold">
                        取消
                    </button>
                )}
                <button 
                    onClick={handlePresetSubmit} 
                    className={`flex-[2] py-3 rounded-xl text-base font-bold shadow-sm flex items-center justify-center gap-2 text-white ${editPresetId ? 'bg-orange-500 active:bg-orange-600' : 'bg-blue-600 active:bg-blue-700'}`}
                >
                   {editPresetId ? <><Save className="w-5 h-5" /> 保存修改</> : <><Plus className="w-5 h-5" /> 添加预设</>}
                </button>
             </div>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
             {presets.map(t => (
               <div key={t.id} className="flex justify-between items-center p-4 bg-white border border-slate-100 rounded-2xl shadow-sm">
                 <div>
                    <div className="font-bold text-lg text-slate-800">{t.name}</div>
                    <div className="text-sm text-slate-500 font-medium">{t.weight} kg</div>
                 </div>
                 <div className="flex gap-1">
                    <button onClick={() => startEditPreset(t)} className="text-blue-500 p-2 hover:bg-blue-50 rounded-lg">
                        <Edit2 className="w-5 h-5" />
                    </button>
                    <button onClick={() => { StorageService.deleteTarePreset(t.id); refresh(); }} className="text-red-400 p-2 hover:bg-red-50 rounded-lg">
                        <X className="w-5 h-5" />
                    </button>
                 </div>
               </div>
             ))}
          </div>
        </div>
      )}
    </div>
  );
};

const BackupManager: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [showRaw, setShowRaw] = useState(false);
  const [mode, setMode] = useState<'view' | 'restore'>('view'); // 'view' for view/copy, 'restore' for restore from text
  const [rawData, setRawData] = useState('');
  const [restoreText, setRestoreText] = useState('');
  const [copied, setCopied] = useState(false);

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
    const json = StorageService.exportData();
    const blob = new Blob([json], { type: 'application/json' });
    saveFile(blob, `vw_backup_${new Date().toISOString().split('T')[0]}.json`);
  };

  const handleShowRaw = () => {
    const json = StorageService.exportData();
    setRawData(json);
    setMode('view');
    setShowRaw(true);
    setCopied(false);
  };
  
  const handleOpenRestoreText = () => {
      setRestoreText('');
      setMode('restore');
      setShowRaw(true);
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(rawData).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (StorageService.importData(content)) {
        alert("恢复成功！页面将刷新。");
        window.location.reload();
      } else {
        alert("恢复失败，文件格式错误。");
      }
    };
    reader.readAsText(file);
  };

  const handleTextImport = () => {
      if (!restoreText) return;
      if (StorageService.importData(restoreText)) {
          alert("文本恢复成功！页面将刷新。");
          window.location.reload();
      } else {
          alert("恢复失败，JSON格式错误。");
      }
  }

  const handleResetData = () => {
    if (confirm("⚠️ 警告：这将清空所有数据！\n\n所有记录、农户信息、产品设置都将被删除。\n删除后无法恢复。\n\n您确定要重置吗？")) {
      StorageService.resetData();
      alert("数据已重置。");
      window.location.reload();
    }
  }

  if (showRaw) {
    return (
      <div className="space-y-4">
         <div className="flex items-center gap-2 mb-2">
            <button onClick={() => setShowRaw(false)} className="text-slate-500 font-bold text-lg p-2">返回</button>
            <span className="text-slate-300">|</span>
            <h2 className="font-bold text-xl">{mode === 'view' ? '数据文本导出' : '粘贴文本恢复'}</h2>
         </div>
         <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
           {mode === 'view' ? (
               <textarea 
                className="w-full h-80 text-xs font-mono bg-transparent outline-none resize-none text-slate-600"
                readOnly
                value={rawData}
                />
           ) : (
                <textarea 
                className="w-full h-80 text-xs font-mono bg-white p-3 rounded-lg outline-none resize-none text-slate-800 placeholder:text-slate-400 border border-slate-200"
                placeholder="在此处粘贴备份的 JSON 文本..."
                value={restoreText}
                onChange={e => setRestoreText(e.target.value)}
                />
           )}
         </div>
         {mode === 'view' ? (
             <button 
                onClick={copyToClipboard}
                className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition text-lg ${copied ? 'bg-green-600 text-white' : 'bg-blue-600 text-white'}`}
                >
                {copied ? <><Check className="w-6 h-6"/> 已复制</> : <><Copy className="w-6 h-6"/> 复制全部文本</>}
            </button>
         ) : (
            <button 
                onClick={handleTextImport}
                className="w-full py-4 bg-red-600 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-sm active:bg-red-700 text-lg"
            >
                <Upload className="w-6 h-6"/> 确认覆盖恢复
            </button>
         )}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-2">
        <button onClick={onBack} className="text-slate-500 font-bold text-lg p-2">返回</button>
        <span className="text-slate-300">|</span>
        <h2 className="font-bold text-xl">数据备份与恢复</h2>
      </div>

      {/* Export Section */}
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm text-center space-y-6">
        <div className="p-5 bg-green-50 rounded-full w-20 h-20 flex items-center justify-center mx-auto">
          <Download className="w-10 h-10 text-green-600" />
        </div>
        <div>
          <h3 className="font-black text-2xl text-slate-800">导出数据</h3>
          <p className="text-slate-500 text-base mt-1 font-medium">保存所有数据文件。</p>
        </div>
        <button onClick={handleExport} className="w-full py-4 bg-green-600 text-white rounded-2xl font-bold shadow-lg shadow-green-100 active:bg-green-700 flex items-center justify-center gap-2 text-lg">
          <Share2 className="w-6 h-6" /> 导出/发送备份
        </button>
        <button onClick={handleShowRaw} className="w-full py-4 bg-white border-2 border-slate-100 text-slate-600 rounded-2xl font-bold active:bg-slate-50 text-lg">
          查看/复制文本
        </button>
      </div>

      {/* Import Section */}
      <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm text-center space-y-6 relative">
        <div className="p-5 bg-blue-50 rounded-full w-20 h-20 flex items-center justify-center mx-auto">
          <Upload className="w-10 h-10 text-blue-600" />
        </div>
        <div>
          <h3 className="font-black text-2xl text-slate-800">恢复数据</h3>
          <p className="text-slate-500 text-base mt-1 font-medium">覆盖当前所有数据 (慎用)。</p>
        </div>
        <label className="block w-full py-4 bg-white border-2 border-dashed border-slate-300 text-slate-500 rounded-2xl font-bold cursor-pointer hover:bg-slate-50 transition text-lg">
          点击选择文件恢复
          <input type="file" accept=".json" onChange={handleImport} className="hidden" />
        </label>
        <button onClick={handleOpenRestoreText} className="w-full py-4 bg-slate-50 text-slate-600 rounded-2xl font-bold shadow-sm active:bg-slate-100 text-lg">
            粘贴文本恢复
        </button>
      </div>

      {/* Danger Zone: Reset Data */}
      <div className="bg-red-50 rounded-3xl p-6 border border-red-100 shadow-sm text-center space-y-4">
          <div className="flex items-center justify-center gap-2 text-red-700 font-black text-xl">
             <AlertTriangle className="w-6 h-6" />
             危险操作
          </div>
          <p className="text-slate-600 text-sm font-bold">清空所有数据（初始化）</p>
          <button 
             onClick={handleResetData}
             className="w-full py-4 bg-white border-2 border-red-200 text-red-600 rounded-2xl font-bold active:bg-red-100 text-lg flex items-center justify-center gap-2"
          >
             <Trash2 className="w-6 h-6" /> 重置所有数据
          </button>
      </div>
    </div>
  );
};

export default ManagementScreen;