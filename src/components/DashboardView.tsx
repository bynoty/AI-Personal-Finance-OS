import React, { useState } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Wallet, 
  Calendar, 
  Search, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Zap, 
  Sparkles, 
  Plus, 
  ChevronRight,
  Filter,
  PieChart,
  Tag,
  ReceiptText,
  Building2,
  Eye
} from 'lucide-react';
import { Transaction, AppConfig } from '../types';

interface DashboardViewProps {
  transactions: Transaction[];
  config: AppConfig;
  setActiveTab: (tab: string) => void;
  onOpenQuickAdd: (mode: 'quick' | 'ocr' | 'manual') => void;
  onSelectTransaction: (tx: Transaction) => void;
  setSearchQueryGlobal: (query: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  transactions,
  config,
  setActiveTab,
  onOpenQuickAdd,
  onSelectTransaction,
  setSearchQueryGlobal
}) => {
  const [dashSearch, setDashSearch] = useState('');

  // Calculations
  const totalIncome = transactions
    .filter(t => t.type === 'Income')
    .reduce((acc, t) => acc + (t.amount || 0), 0);

  const totalExpense = transactions
    .filter(t => t.type === 'Expense')
    .reduce((acc, t) => acc + (t.amount || 0), 0);

  const netBalance = totalIncome - totalExpense;

  // Current Month Stats
  const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
  const monthTransactions = transactions.filter(t => t.date && t.date.startsWith(currentMonth));
  
  const monthIncome = monthTransactions
    .filter(t => t.type === 'Income')
    .reduce((acc, t) => acc + (t.amount || 0), 0);

  const monthExpense = monthTransactions
    .filter(t => t.type === 'Expense')
    .reduce((acc, t) => acc + (t.amount || 0), 0);

  // Category Expense Breakdown
  const categoryMap: { [cat: string]: number } = {};
  transactions
    .filter(t => t.type === 'Expense')
    .forEach(t => {
      const cat = t.category || 'Others';
      categoryMap[cat] = (categoryMap[cat] || 0) + (t.amount || 0);
    });

  const topCategories = Object.entries(categoryMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const maxCatExpense = topCategories.length > 0 ? topCategories[0][1] : 1;

  // Filtered recent transactions for search box
  const filteredRecent = transactions
    .filter(t => {
      if (!dashSearch.trim()) return true;
      const q = dashSearch.toLowerCase();
      return (
        t.merchant.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        (t.description && t.description.toLowerCase().includes(q)) ||
        t.amount.toString().includes(q)
      );
    })
    .slice(0, 7);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (dashSearch.trim()) {
      setSearchQueryGlobal(dashSearch);
      setActiveTab('transactions');
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      
      {/* Top Banner & Quick Add Actions */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 border border-slate-800 shadow-xl text-white relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center space-x-2 text-emerald-400 text-xs font-bold tracking-wider uppercase mb-1">
              <Sparkles className="w-4 h-4" />
              <span>AI Personal Finance OS</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Financial Overview & Control
            </h2>
            <p className="text-slate-400 text-sm mt-1 max-w-xl">
              Track income & expenses seamlessly. Receive receipts via LINE OA, extract line items with Gemini OCR, or type quick text commands.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <button
              onClick={() => onOpenQuickAdd('quick')}
              className="inline-flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-slate-100 px-4 py-2.5 rounded-xl border border-slate-700 text-xs font-semibold transition-all shadow-sm"
            >
              <Zap className="w-4 h-4 text-amber-400" />
              <span>Quick Text</span>
            </button>
            <button
              onClick={() => onOpenQuickAdd('ocr')}
              className="inline-flex items-center space-x-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-500/20"
            >
              <Sparkles className="w-4 h-4 text-slate-950" />
              <span>Scan Receipt</span>
            </button>
            <button
              onClick={() => onOpenQuickAdd('manual')}
              className="inline-flex items-center space-x-2 bg-slate-800 hover:bg-slate-700 text-slate-100 px-4 py-2.5 rounded-xl border border-slate-700 text-xs font-semibold transition-all shadow-sm"
            >
              <Plus className="w-4 h-4 text-emerald-400" />
              <span>Manual Entry</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Total Income */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Income</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ArrowDownLeft className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-extrabold text-slate-900">
              {config.currencySymbol}{totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-emerald-600 font-medium mt-1 flex items-center space-x-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>{transactions.filter(t=>t.type==='Income').length} Income records</span>
            </p>
          </div>
        </div>

        {/* Total Expense */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Expense</span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <ArrowUpRight className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl font-extrabold text-slate-900">
              {config.currencySymbol}{totalExpense.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-rose-600 font-medium mt-1 flex items-center space-x-1">
              <TrendingDown className="w-3.5 h-3.5" />
              <span>{transactions.filter(t=>t.type==='Expense').length} Expense records</span>
            </p>
          </div>
        </div>

        {/* Net Balance */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Net Balance</span>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              netBalance >= 0 ? 'bg-blue-50 text-blue-600' : 'bg-rose-50 text-rose-600'
            }`}>
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className={`text-2xl font-extrabold ${netBalance >= 0 ? 'text-slate-900' : 'text-rose-600'}`}>
              {config.currencySymbol}{netBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-slate-500 font-medium mt-1">
              {netBalance >= 0 ? 'Positive balance' : 'Deficit balance'}
            </p>
          </div>
        </div>

        {/* Monthly Summary */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">This Month</span>
            <div className="w-9 h-9 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Month Income:</span>
              <span className="font-semibold text-emerald-600">{config.currencySymbol}{monthIncome.toLocaleString('en-US')}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500">Month Expense:</span>
              <span className="font-semibold text-rose-600">{config.currencySymbol}{monthExpense.toLocaleString('en-US')}</span>
            </div>
            <div className="pt-1.5 border-t border-slate-100 flex justify-between text-xs font-bold">
              <span className="text-slate-700">Net Month:</span>
              <span className={monthIncome - monthExpense >= 0 ? 'text-blue-600' : 'text-rose-600'}>
                {config.currencySymbol}{(monthIncome - monthExpense).toLocaleString('en-US')}
              </span>
            </div>
          </div>
        </div>

      </div>

      {/* Two Column Grid: Top Expense Categories & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Col: Category Breakdown (1 Col) */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <PieChart className="w-5 h-5 text-emerald-600" />
              <h3 className="font-bold text-slate-900 text-base">Top Spending Categories</h3>
            </div>
            <button
              onClick={() => setActiveTab('master-data')}
              className="text-xs font-medium text-emerald-600 hover:text-emerald-700"
            >
              Manage Categories
            </button>
          </div>

          {topCategories.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">No expense records found yet.</p>
          ) : (
            <div className="space-y-4">
              {topCategories.map(([category, amount], idx) => {
                const percentage = Math.round((amount / (totalExpense || 1)) * 100);
                const barWidth = Math.max(8, Math.round((amount / maxCatExpense) * 100));
                
                return (
                  <div key={category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-2">
                        <span className="w-5 text-slate-400 font-mono text-[11px]">{idx + 1}.</span>
                        <span className="font-semibold text-slate-800">{category}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-slate-900">{config.currencySymbol}{amount.toLocaleString('en-US')}</span>
                        <span className="text-slate-400 text-[10px] ml-1.5">({percentage}%)</span>
                      </div>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                      <div 
                        className="bg-gradient-to-r from-emerald-500 to-teal-500 h-2 rounded-full transition-all duration-500" 
                        style={{ width: `${barWidth}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Quick Info Box */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-2 mt-4">
            <p className="font-semibold text-slate-800 flex items-center space-x-1.5">
              <ReceiptText className="w-4 h-4 text-emerald-600" />
              <span>Smart Receipt OCR Tip</span>
            </p>
            <p className="text-[11px] leading-relaxed text-slate-500">
              When scanning receipts via LINE or Dashboard, Gemini AI automatically extracts individual items (e.g., Coffee, Sandwich) and categorizes them into your Master Data setup.
            </p>
          </div>
        </div>

        {/* Right Col: Recent Transactions & Interactive Search (2 Cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-5">
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <ReceiptText className="w-5 h-5 text-emerald-600" />
              <h3 className="font-bold text-slate-900 text-base">Recent Transactions</h3>
            </div>

            {/* Dash Quick Search Box */}
            <form onSubmit={handleSearchSubmit} className="relative max-w-xs w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={dashSearch}
                onChange={e => setDashSearch(e.target.value)}
                placeholder="Search merchant, category..."
                className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
              />
            </form>
          </div>

          {/* Recent Transaction List */}
          {filteredRecent.length === 0 ? (
            <div className="text-center py-12 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
              <ReceiptText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs text-slate-500">No matching transactions found.</p>
              <button
                onClick={() => onOpenQuickAdd('manual')}
                className="mt-3 text-xs font-semibold text-emerald-600 hover:underline"
              >
                + Add First Transaction
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredRecent.map(tx => (
                <div
                  key={tx.id}
                  onClick={() => onSelectTransaction(tx)}
                  className="py-3 px-2 flex items-center justify-between hover:bg-slate-50/80 rounded-xl cursor-pointer transition-colors group"
                >
                  <div className="flex items-center space-x-3.5">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs ${
                      tx.type === 'Income'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-700'
                    }`}>
                      {tx.type === 'Income' ? '+' : '-'}
                    </div>

                    <div>
                      <div className="flex items-center space-x-2">
                        <p className="font-semibold text-slate-900 text-sm group-hover:text-emerald-600 transition-colors">
                          {tx.merchant}
                        </p>
                        {tx.source === 'OCR' && (
                          <span className="px-1.5 py-0.5 bg-purple-50 text-purple-700 border border-purple-200 text-[9px] font-bold rounded">
                            OCR
                          </span>
                        )}
                        {tx.source === 'QuickEntry' && (
                          <span className="px-1.5 py-0.5 bg-amber-50 text-amber-700 border border-amber-200 text-[9px] font-bold rounded">
                            Quick
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {tx.category} • {tx.wallet} • {tx.date}
                      </p>
                    </div>
                  </div>

                  <div className="text-right flex items-center space-x-3">
                    <div>
                      <p className={`font-bold text-sm ${
                        tx.type === 'Income' ? 'text-emerald-600' : 'text-slate-900'
                      }`}>
                        {tx.type === 'Income' ? '+' : '-'}{config.currencySymbol}{tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </p>
                      {tx.items && tx.items.length > 0 && (
                        <p className="text-[10px] text-slate-400">
                          {tx.items.length} line item(s)
                        </p>
                      )}
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-600 transition-colors" />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 flex justify-between items-center text-xs">
            <span className="text-slate-400">Showing {filteredRecent.length} of {transactions.length} total records</span>
            <button
              onClick={() => setActiveTab('transactions')}
              className="font-bold text-emerald-600 hover:text-emerald-700 flex items-center space-x-1"
            >
              <span>View All Transactions & Search</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

        </div>

      </div>

    </div>
  );
};
