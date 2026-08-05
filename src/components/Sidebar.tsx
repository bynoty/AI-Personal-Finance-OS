import React from 'react';
import { 
  LayoutDashboard, 
  Zap, 
  Scan, 
  PlusCircle, 
  Receipt, 
  Database, 
  Code2, 
  Settings,
  ChevronRight
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  transactionCount: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  transactionCount
}) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: null },
    { id: 'quick-entry', label: 'Quick Entry', icon: Zap, badge: 'AI' },
    { id: 'ocr', label: 'Receipt OCR', icon: Scan, badge: 'Gemini' },
    { id: 'manual', label: 'Manual Entry', icon: PlusCircle, badge: null },
    { id: 'transactions', label: 'Transactions', icon: Receipt, badge: transactionCount > 0 ? transactionCount : null },
    { id: 'master-data', label: 'Master Data', icon: Database, badge: null },
    { id: 'gas-deploy', label: 'GAS & LINE Suite', icon: Code2, badge: 'Export' },
    { id: 'settings', label: 'Settings', icon: Settings, badge: null },
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <aside id="app-sidebar" className="hidden lg:block w-64 bg-slate-900 border-r border-slate-800 text-slate-300 flex-shrink-0 min-h-[calc(100vh-4rem)] p-4">
        <div className="space-y-6">
          
          <div>
            <p className="px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Main Menu</p>
            <nav className="space-y-1">
              {navItems.slice(0, 5).map(item => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`nav-item-${item.id}`}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold shadow-sm'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className={`px-2 py-0.5 text-[10px] rounded-full font-bold ${
                        isActive ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="pt-4 border-t border-slate-800">
            <p className="px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">System & Deployment</p>
            <nav className="space-y-1">
              {navItems.slice(5).map(item => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    id={`nav-item-${item.id}`}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                      isActive
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold shadow-sm'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-slate-400'}`} />
                      <span>{item.label}</span>
                    </div>
                    {item.badge && (
                      <span className={`px-2 py-0.5 text-[10px] rounded-full font-bold ${
                        isActive ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400 border border-slate-700'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Quick Info Box */}
          <div className="p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800/80 text-xs text-slate-400 space-y-2">
            <div className="flex items-center justify-between text-slate-300 font-semibold text-[11px] uppercase tracking-wider">
              <span>Google Apps Script OS</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-400">
              Ready to sync with Google Sheets & LINE Bot. Code bundle available under GAS Suite tab.
            </p>
          </div>

        </div>
      </aside>

      {/* Mobile Bottom Navigation */}
      <nav id="mobile-bottom-navbar" className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-900/95 backdrop-blur-md border-t border-slate-800 px-2 py-1.5 flex items-center justify-around shadow-2xl">
        {navItems.slice(0, 5).map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center p-2 rounded-xl transition-colors ${
                isActive ? 'text-emerald-400 bg-emerald-500/10 font-bold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] mt-0.5">{item.label}</span>
            </button>
          );
        })}
        <button
          onClick={() => setActiveTab('gas-deploy')}
          className={`flex flex-col items-center justify-center p-2 rounded-xl transition-colors ${
            activeTab === 'gas-deploy' ? 'text-emerald-400 bg-emerald-500/10 font-bold' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Code2 className="w-5 h-5" />
          <span className="text-[10px] mt-0.5">GAS</span>
        </button>
      </nav>
    </>
  );
};
