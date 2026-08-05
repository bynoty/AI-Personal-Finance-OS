import React from 'react';
import { Wallet, Sparkles, Plus, ReceiptText, Zap, ShieldCheck, Cpu } from 'lucide-react';
import { AppConfig } from '../types';

interface NavbarProps {
  config: AppConfig;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenQuickAdd: (mode: 'quick' | 'ocr' | 'manual') => void;
  totalIncome: number;
  totalExpense: number;
  netBalance: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  config,
  activeTab,
  setActiveTab,
  onOpenQuickAdd,
  totalIncome,
  totalExpense,
  netBalance
}) => {
  return (
    <header id="main-navbar" className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 text-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Brand */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => setActiveTab('dashboard')}>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center shadow-md shadow-emerald-500/20">
              <Wallet className="w-5 h-5 text-slate-950 font-bold" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="font-bold text-base sm:text-lg tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                  AI Personal Finance OS
                </h1>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  v1.0 MVP
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">LINE OA • Gemini OCR • Sheets OS</p>
            </div>
          </div>

          {/* Quick Net Stats Ticker (Desktop) */}
          <div className="hidden lg:flex items-center space-x-6 bg-slate-950/60 px-4 py-1.5 rounded-xl border border-slate-800 text-xs">
            <div className="flex items-center space-x-2">
              <span className="text-slate-400">Income:</span>
              <span className="font-semibold text-emerald-400">{config.currencySymbol}{totalIncome.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="h-3 w-px bg-slate-800"></div>
            <div className="flex items-center space-x-2">
              <span className="text-slate-400">Expense:</span>
              <span className="font-semibold text-rose-400">{config.currencySymbol}{totalExpense.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
            </div>
            <div className="h-3 w-px bg-slate-800"></div>
            <div className="flex items-center space-x-2">
              <span className="text-slate-400">Net:</span>
              <span className={`font-semibold ${netBalance >= 0 ? 'text-blue-400' : 'text-rose-400'}`}>
                {config.currencySymbol}{netBalance.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Actions & Gemini Status */}
          <div className="flex items-center space-x-2 sm:space-x-3">
            
            {/* AI Status Badge */}
            <div 
              onClick={() => setActiveTab('settings')}
              className={`hidden md:flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors border ${
                config.hasGeminiKey 
                  ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20' 
                  : 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
              }`}
              title={config.hasGeminiKey ? "Gemini AI Engine Active" : "Click to check Gemini API Key status"}
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>{config.hasGeminiKey ? "Gemini 2.5 Active" : "AI Mode Ready"}</span>
            </div>

            {/* Quick Action Buttons */}
            <button
              id="btn-nav-quick-text"
              onClick={() => onOpenQuickAdd('quick')}
              className="inline-flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium px-3 py-2 rounded-xl border border-slate-700 transition-colors"
            >
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Quick Text</span>
            </button>

            <button
              id="btn-nav-scan-ocr"
              onClick={() => onOpenQuickAdd('ocr')}
              className="inline-flex items-center space-x-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-semibold px-3 py-2 rounded-xl shadow-md shadow-emerald-900/30 transition-all"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
              <span>Scan Receipt</span>
            </button>

            <button
              id="btn-nav-manual"
              onClick={() => onOpenQuickAdd('manual')}
              className="inline-flex items-center space-x-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium p-2 sm:px-3 sm:py-2 rounded-xl border border-slate-700 transition-colors"
              title="Manual Entry"
            >
              <Plus className="w-4 h-4 text-emerald-400" />
              <span className="hidden md:inline">Manual</span>
            </button>
          </div>

        </div>
      </div>
    </header>
  );
};
