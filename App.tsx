import React, { useState } from 'react';
import { Truck, Tag, FileText, Settings2, Home } from 'lucide-react';

import ProcurementScreen from './components/ProcurementScreen';
import BatchPricingScreen from './components/BatchPricingScreen';
import ReportsScreen from './components/ReportsScreen';
import ManagementScreen from './components/ManagementScreen';
import HomeScreen from './components/HomeScreen';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'home' | 'procurement' | 'pricing' | 'reports' | 'manage'>('home');

  // Title Mapping
  const titles = {
    home: '蔬菜批发通',
    procurement: '新增采购',
    pricing: '批量定价',
    reports: '数据报表',
    manage: '系统管理'
  };

  return (
    <div className="min-h-screen bg-[#fdfdf5] flex flex-col">
      {/* Mobile Top App Bar */}
      {/* Changed bg color to green-50 for visibility */}
      <header className="sticky top-0 z-20 bg-green-50/90 backdrop-blur-md border-b border-green-100 px-4 h-14 pt-[env(safe-area-inset-top)] flex items-center justify-center shadow-sm box-content">
        <h1 className="text-lg font-bold text-green-900">{titles[activeTab]}</h1>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-4 overflow-y-auto">
        <div className="max-w-md mx-auto">
          {activeTab === 'home' && <HomeScreen />}

          {activeTab === 'procurement' && (
            <ProcurementScreen onSave={() => {
               // Feedback is now handled internally in component
            }} />
          )}
          
          {activeTab === 'pricing' && <BatchPricingScreen />}
          
          {activeTab === 'reports' && <ReportsScreen />}

          {activeTab === 'manage' && <ManagementScreen />}
        </div>
      </main>

      {/* Android Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 pb-[env(safe-area-inset-bottom)] z-30 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        <div className="flex justify-around items-center h-16 max-w-md mx-auto">
           <button
            onClick={() => setActiveTab('home')}
            className={`flex flex-col items-center justify-center w-full h-full transition active:scale-95 ${activeTab === 'home' ? 'text-green-700' : 'text-slate-400'}`}
          >
            <div className={`p-1 rounded-full mb-1 ${activeTab === 'home' ? 'bg-green-100' : ''}`}>
              <Home className={`w-6 h-6 ${activeTab === 'home' ? 'stroke-[2.5px]' : 'stroke-2'}`} />
            </div>
            <span className="text-[10px] font-medium">首页</span>
          </button>

          <button
            onClick={() => setActiveTab('procurement')}
            className={`flex flex-col items-center justify-center w-full h-full transition active:scale-95 ${activeTab === 'procurement' ? 'text-green-700' : 'text-slate-400'}`}
          >
            <div className={`p-1 rounded-full mb-1 ${activeTab === 'procurement' ? 'bg-green-100' : ''}`}>
              <Truck className={`w-6 h-6 ${activeTab === 'procurement' ? 'stroke-[2.5px]' : 'stroke-2'}`} />
            </div>
            <span className="text-[10px] font-medium">采购</span>
          </button>
          
          <button
            onClick={() => setActiveTab('pricing')}
            className={`flex flex-col items-center justify-center w-full h-full transition active:scale-95 ${activeTab === 'pricing' ? 'text-blue-700' : 'text-slate-400'}`}
          >
            <div className={`p-1 rounded-full mb-1 ${activeTab === 'pricing' ? 'bg-blue-100' : ''}`}>
              <Tag className={`w-6 h-6 ${activeTab === 'pricing' ? 'stroke-[2.5px]' : 'stroke-2'}`} />
            </div>
            <span className="text-[10px] font-medium">定价</span>
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            className={`flex flex-col items-center justify-center w-full h-full transition active:scale-95 ${activeTab === 'reports' ? 'text-purple-700' : 'text-slate-400'}`}
          >
            <div className={`p-1 rounded-full mb-1 ${activeTab === 'reports' ? 'bg-purple-100' : ''}`}>
              <FileText className={`w-6 h-6 ${activeTab === 'reports' ? 'stroke-[2.5px]' : 'stroke-2'}`} />
            </div>
            <span className="text-[10px] font-medium">报表</span>
          </button>

          <button
            onClick={() => setActiveTab('manage')}
            className={`flex flex-col items-center justify-center w-full h-full transition active:scale-95 ${activeTab === 'manage' ? 'text-slate-800' : 'text-slate-400'}`}
          >
            <div className={`p-1 rounded-full mb-1 ${activeTab === 'manage' ? 'bg-slate-200' : ''}`}>
              <Settings2 className={`w-6 h-6 ${activeTab === 'manage' ? 'stroke-[2.5px]' : 'stroke-2'}`} />
            </div>
            <span className="text-[10px] font-medium">管理</span>
          </button>
        </div>
      </nav>
    </div>
  );
};

export default App;