import React, { useState } from 'react';
import { Zap, Sparkles, Plus, Check, AlertCircle, RefreshCw, Trash2, ArrowRight } from 'lucide-react';
import { Transaction, MasterCategory, MasterWallet, MasterPaymentMethod, AppConfig } from '../types';

interface QuickEntryViewProps {
  categories: MasterCategory[];
  wallets: MasterWallet[];
  paymentMethods: MasterPaymentMethod[];
  config: AppConfig;
  onAddTransactions: (newTxs: Partial<Transaction>[]) => void;
  setActiveTab: (tab: string) => void;
}

export const QuickEntryView: React.FC<QuickEntryViewProps> = ({
  categories,
  wallets,
  paymentMethods,
  config,
  onAddTransactions,
  setActiveTab
}) => {
  const [inputText, setInputText] = useState('Coffee 65\nTaxi 180\nFuel 1200\nSalary 35000\nDividend 800');
  const [loading, setLoading] = useState(false);
  const [parsedItems, setParsedItems] = useState<Partial<Transaction>[]>([]);
  const [parsedSuccess, setParsedSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const presets = [
    'Coffee 65\nTaxi 180',
    'Salary 35000\nDividend 800',
    '7-Eleven 245\nFuel 1200',
    'Electricity Bill 2400\nWater Bill 320'
  ];

  const handleParseText = async () => {
    if (!inputText.trim()) return;
    setLoading(true);
    setErrorMsg(null);

    try {
      const expCategories = categories.filter(c => c.type === 'Expense' && !c.disabled).map(c => c.name);
      const incCategories = categories.filter(c => c.type === 'Income' && !c.disabled).map(c => c.name);
      const walletNames = wallets.filter(w => !w.disabled).map(w => w.name);
      const pmNames = paymentMethods.filter(p => !p.disabled).map(p => p.name);

      const response = await fetch('/api/gemini/quick-entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: inputText,
          availableCategories: { Expense: expCategories, Income: incCategories },
          availableWallets: walletNames,
          availablePaymentMethods: pmNames
        })
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.error || 'Failed to parse text');
      }

      if (resData.transactions && resData.transactions.length > 0) {
        setParsedItems(resData.transactions);
        setParsedSuccess(true);
      } else {
        throw new Error('No valid transactions found in input text.');
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Error parsing quick text input');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateItem = (index: number, field: string, value: any) => {
    const updated = [...parsedItems];
    updated[index] = { ...updated[index], [field]: value };
    setParsedItems(updated);
  };

  const handleRemoveItem = (index: number) => {
    setParsedItems(parsedItems.filter((_, i) => i !== index));
  };

  const handleSaveAll = () => {
    if (parsedItems.length === 0) return;
    onAddTransactions(parsedItems);
    setActiveTab('transactions');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
      
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Quick Text Entry</h2>
            <p className="text-xs text-slate-500">
              Type or paste multiple transaction lines (e.g., <code className="bg-slate-100 text-slate-700 px-1 py-0.5 rounded">Coffee 65</code> or <code className="bg-slate-100 text-slate-700 px-1 py-0.5 rounded">Salary 35000</code>). Gemini AI automatically classifies income vs expense, category, and wallet!
            </p>
          </div>
        </div>
      </div>

      {/* Input Box & Presets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Presets Column */}
        <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
          <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Example Presets</p>
          <p className="text-[11px] text-slate-500">Click any preset to test instant parsing:</p>
          <div className="space-y-2">
            {presets.map((preset, idx) => (
              <button
                key={idx}
                onClick={() => setInputText(preset)}
                className="w-full text-left p-2.5 bg-white hover:bg-emerald-50/50 border border-slate-200 hover:border-emerald-300 rounded-xl text-xs text-slate-700 transition-colors shadow-2xs font-mono"
              >
                {preset.split('\n').map((line, lIdx) => (
                  <div key={lIdx}>{line}</div>
                ))}
              </button>
            ))}
          </div>
        </div>

        {/* Text Input Area (2 Cols) */}
        <div className="md:col-span-2 space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">Enter Transaction Lines:</label>
            <textarea
              rows={6}
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              placeholder="e.g.&#10;Coffee 65&#10;Taxi 180&#10;Salary 35000"
              className="w-full p-4 bg-white border border-slate-200 rounded-2xl text-sm font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 shadow-xs"
            />
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <button
              onClick={() => { setInputText(''); setParsedItems([]); setParsedSuccess(false); }}
              className="text-xs text-slate-400 hover:text-slate-600 font-medium"
            >
              Clear Text
            </button>

            <button
              id="btn-parse-quick-entry"
              onClick={handleParseText}
              disabled={loading || !inputText.trim()}
              className="inline-flex items-center space-x-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white text-xs font-bold px-5 py-2.5 rounded-xl shadow-md transition-all cursor-pointer"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-emerald-200" />
                  <span>Classifying with AI...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-emerald-200" />
                  <span>Classify & Extract with AI</span>
                </>
              )}
            </button>
          </div>
        </div>

      </div>

      {/* Parsed Results Preview */}
      {parsedSuccess && parsedItems.length > 0 && (
        <div className="bg-white rounded-2xl p-6 border border-emerald-200/80 shadow-md space-y-4 animate-fadeIn">
          <div className="flex items-center justify-between pb-3 border-b border-emerald-100">
            <div className="flex items-center space-x-2">
              <Check className="w-5 h-5 text-emerald-600" />
              <h3 className="font-bold text-slate-900 text-base">
                Parsed Transactions ({parsedItems.length})
              </h3>
            </div>
            <span className="text-xs text-slate-500">Review and adjust before saving</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-2.5 rounded-l-xl">Type</th>
                  <th className="p-2.5">Merchant / Title</th>
                  <th className="p-2.5">Amount ({config.currencySymbol})</th>
                  <th className="p-2.5">Category</th>
                  <th className="p-2.5">Wallet</th>
                  <th className="p-2.5">Date</th>
                  <th className="p-2.5 text-right rounded-r-xl">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {parsedItems.map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/60">
                    
                    {/* Type select */}
                    <td className="p-2">
                      <select
                        value={item.type || 'Expense'}
                        onChange={e => handleUpdateItem(idx, 'type', e.target.value)}
                        className={`font-semibold px-2 py-1 rounded-lg border text-xs focus:outline-none ${
                          item.type === 'Income'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        <option value="Expense">Expense</option>
                        <option value="Income">Income</option>
                      </select>
                    </td>

                    {/* Merchant */}
                    <td className="p-2">
                      <input
                        type="text"
                        value={item.merchant || ''}
                        onChange={e => handleUpdateItem(idx, 'merchant', e.target.value)}
                        className="w-full p-1.5 border border-slate-200 rounded-lg text-slate-800 text-xs focus:border-emerald-500 focus:outline-none font-medium"
                      />
                    </td>

                    {/* Amount */}
                    <td className="p-2">
                      <input
                        type="number"
                        value={item.amount || 0}
                        onChange={e => handleUpdateItem(idx, 'amount', parseFloat(e.target.value) || 0)}
                        className="w-24 p-1.5 border border-slate-200 rounded-lg text-slate-900 font-bold text-xs focus:border-emerald-500 focus:outline-none"
                      />
                    </td>

                    {/* Category */}
                    <td className="p-2">
                      <select
                        value={item.category || 'Food'}
                        onChange={e => handleUpdateItem(idx, 'category', e.target.value)}
                        className="p-1.5 border border-slate-200 rounded-lg text-xs focus:border-emerald-500 focus:outline-none text-slate-800"
                      >
                        {categories
                          .filter(c => c.type === (item.type || 'Expense') && !c.disabled)
                          .map(c => (
                            <option key={c.id} value={c.name}>{c.name}</option>
                          ))}
                      </select>
                    </td>

                    {/* Wallet */}
                    <td className="p-2">
                      <select
                        value={item.wallet || 'PromptPay'}
                        onChange={e => handleUpdateItem(idx, 'wallet', e.target.value)}
                        className="p-1.5 border border-slate-200 rounded-lg text-xs focus:border-emerald-500 focus:outline-none text-slate-800"
                      >
                        {wallets
                          .filter(w => !w.disabled)
                          .map(w => (
                            <option key={w.id} value={w.name}>{w.name}</option>
                          ))}
                      </select>
                    </td>

                    {/* Date */}
                    <td className="p-2">
                      <input
                        type="date"
                        value={item.date || new Date().toISOString().split('T')[0]}
                        onChange={e => handleUpdateItem(idx, 'date', e.target.value)}
                        className="p-1.5 border border-slate-200 rounded-lg text-xs focus:border-emerald-500 focus:outline-none text-slate-800"
                      />
                    </td>

                    {/* Remove */}
                    <td className="p-2 text-right">
                      <button
                        onClick={() => handleRemoveItem(idx)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              Total to add: <strong className="text-slate-900">{parsedItems.length} transactions</strong>
            </span>

            <button
              id="btn-save-quick-entries"
              onClick={handleSaveAll}
              className="inline-flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-md transition-all cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Save All to Transactions</span>
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
