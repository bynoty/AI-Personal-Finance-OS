import React, { useState } from 'react';
import { 
  Scan, 
  Upload, 
  Sparkles, 
  Check, 
  AlertTriangle, 
  RefreshCw, 
  FileText, 
  Receipt, 
  Trash2, 
  Plus, 
  Building2,
  Calendar,
  Clock,
  Wallet,
  CreditCard,
  Tag,
  DollarSign,
  Info
} from 'lucide-react';
import { Transaction, ReceiptItem, MasterCategory, MasterWallet, MasterPaymentMethod, AppConfig } from '../types';

interface ReceiptOcrViewProps {
  existingTransactions: Transaction[];
  categories: MasterCategory[];
  wallets: MasterWallet[];
  paymentMethods: MasterPaymentMethod[];
  config: AppConfig;
  onAddTransaction: (tx: Partial<Transaction>) => void;
  setActiveTab: (tab: string) => void;
}

export const ReceiptOcrView: React.FC<ReceiptOcrViewProps> = ({
  existingTransactions,
  categories,
  wallets,
  paymentMethods,
  config,
  onAddTransaction,
  setActiveTab
}) => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [ocrData, setOcrData] = useState<Partial<Transaction> | null>(null);
  const [isDuplicate, setIsDuplicate] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Sample Receipt generator images / test receipts
  const sampleReceipts = [
    {
      name: "Starbucks Coffee",
      preview: "https://images.unsplash.com/photo-1517256064527-09c73fc73e38?w=500&auto=format&fit=crop&q=60"
    },
    {
      name: "Gourmet Grocery",
      preview: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=500&auto=format&fit=crop&q=60"
    }
  ];

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const processFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      setImagePreview(base64);
      runOcr(base64, file.type);
    };
    reader.readAsDataURL(file);
  };

  const handleSelectSample = (sampleUrl: string) => {
    setImagePreview(sampleUrl);
    runOcr(sampleUrl, 'image/jpeg');
  };

  const runOcr = async (imageBase64: string, mimeType: string) => {
    setLoading(true);
    setErrorMsg(null);
    setOcrData(null);
    setIsDuplicate(false);

    try {
      const response = await fetch('/api/gemini/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64, mimeType })
      });

      const resData = await response.json();
      if (!response.ok) {
        throw new Error(resData.error || 'Failed to analyze receipt image');
      }

      if (resData.data) {
        const extracted = resData.data;
        const txData: Partial<Transaction> = {
          type: 'Expense',
          merchant: extracted.merchant || 'Store Merchant',
          branch: extracted.branch || '',
          date: extracted.date || new Date().toISOString().split('T')[0],
          time: extracted.time || '12:00',
          items: extracted.items || [],
          subtotal: extracted.subtotal || extracted.total || 0,
          discount: extracted.discount || 0,
          vat: extracted.vat || 0,
          total: extracted.total || extracted.amount || 0,
          amount: extracted.total || extracted.amount || 0,
          category: extracted.category || 'Food',
          wallet: extracted.wallet || 'PromptPay',
          paymentMethod: extracted.paymentMethod || 'PromptPay',
          attachmentUrl: imageBase64,
          source: 'OCR'
        };

        setOcrData(txData);

        // Check for duplicates (FR-010)
        const dupMatch = existingTransactions.some(t => 
          t.merchant.toLowerCase().trim() === (txData.merchant || '').toLowerCase().trim() &&
          t.date === txData.date &&
          Math.abs((t.total || t.amount) - (txData.total || 0)) < 0.01
        );

        if (dupMatch) {
          setIsDuplicate(true);
        }
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Error processing receipt');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTransaction = () => {
    if (!ocrData) return;
    onAddTransaction({
      ...ocrData,
      attachmentUrl: imagePreview || undefined
    });
    setActiveTab('transactions');
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fadeIn">
      
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-2">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 text-purple-600 flex items-center justify-center">
            <Scan className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Gemini AI Receipt Scanner</h2>
            <p className="text-xs text-slate-500">
              Upload or snap a photo of any receipt. Gemini AI will automatically extract merchant name, date, time, individual line items, subtotal, VAT, and total.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Col: Upload / Image View (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Receipt Photo / Image
            </label>

            {/* Drag Drop Area */}
            <div className="relative border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl p-6 text-center cursor-pointer transition-colors bg-slate-50/50 hover:bg-emerald-50/20 group">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              
              {imagePreview ? (
                <div className="space-y-3">
                  <img
                    src={imagePreview}
                    alt="Receipt preview"
                    className="max-h-64 mx-auto rounded-xl shadow-md border border-slate-200 object-contain"
                  />
                  <p className="text-[11px] text-slate-400">Click or drag new image to replace</p>
                </div>
              ) : (
                <div className="space-y-3 py-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto group-hover:scale-110 transition-transform">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800">Drop receipt image here</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Supports JPG, PNG, WEBP (Max 10MB)</p>
                  </div>
                </div>
              )}
            </div>

            {/* Sample Buttons */}
            <div>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Or test with Sample Receipts:</p>
              <div className="grid grid-cols-2 gap-2">
                {sampleReceipts.map((sample, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSelectSample(sample.preview)}
                    className="p-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-left text-xs font-medium text-slate-700 transition-colors flex items-center space-x-2"
                  >
                    <Receipt className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span className="truncate">{sample.name}</span>
                  </button>
                ))}
              </div>
            </div>

          </div>

        </div>

        {/* Right Col: Extracted Receipt Data & Form (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          
          {loading && (
            <div className="bg-white rounded-2xl p-12 border border-slate-200 shadow-sm text-center space-y-4 animate-pulse">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto animate-spin">
                <RefreshCw className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-800">Analyzing Receipt with Gemini AI...</p>
                <p className="text-xs text-slate-400 mt-1">Reading line items, subtotal, VAT, and merchant info</p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-700 space-y-1">
              <p className="font-bold flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4" />
                <span>OCR Processing Error</span>
              </p>
              <p>{errorMsg}</p>
            </div>
          )}

          {!loading && !ocrData && !errorMsg && (
            <div className="bg-white rounded-2xl p-12 border border-slate-200 shadow-sm text-center text-slate-400 space-y-3">
              <FileText className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-xs font-medium">Upload a receipt photo to extract transaction data automatically.</p>
            </div>
          )}

          {!loading && ocrData && (
            <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-md space-y-5 animate-fadeIn">
              
              {/* Duplicate Warning Banner (FR-010) */}
              {isDuplicate && (
                <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-900 space-y-1">
                  <div className="flex items-center space-x-2 font-bold text-amber-900">
                    <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                    <span>Potential Duplicate Receipt Detected!</span>
                  </div>
                  <p className="text-[11px] text-amber-800">
                    A transaction for <strong>{ocrData.merchant}</strong> on <strong>{ocrData.date}</strong> with total amount <strong>{config.currencySymbol}{ocrData.total}</strong> already exists in your records.
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-5 h-5 text-emerald-600" />
                  <h3 className="font-bold text-slate-900 text-base">Extracted Receipt Details</h3>
                </div>
                <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-md border border-emerald-200">
                  AI Extracted
                </span>
              </div>

              {/* General Fields Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                
                {/* Merchant */}
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Merchant / Store Name</label>
                  <input
                    type="text"
                    value={ocrData.merchant || ''}
                    onChange={e => setOcrData({ ...ocrData, merchant: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl text-slate-900 font-bold focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                {/* Branch */}
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Branch (Optional)</label>
                  <input
                    type="text"
                    value={ocrData.branch || ''}
                    onChange={e => setOcrData({ ...ocrData, branch: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl text-slate-800 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                {/* Date */}
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Receipt Date</label>
                  <input
                    type="date"
                    value={ocrData.date || ''}
                    onChange={e => setOcrData({ ...ocrData, date: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl text-slate-800 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                {/* Time */}
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Receipt Time</label>
                  <input
                    type="text"
                    value={ocrData.time || ''}
                    onChange={e => setOcrData({ ...ocrData, time: e.target.value })}
                    placeholder="HH:MM"
                    className="w-full p-2 border border-slate-200 rounded-xl text-slate-800 focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                {/* Category */}
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Category</label>
                  <select
                    value={ocrData.category || 'Food'}
                    onChange={e => setOcrData({ ...ocrData, category: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl text-slate-800 focus:border-emerald-500 focus:outline-none"
                  >
                    {categories.filter(c => c.type === 'Expense' && !c.disabled).map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                </div>

                {/* Wallet */}
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Wallet / Account</label>
                  <select
                    value={ocrData.wallet || 'PromptPay'}
                    onChange={e => setOcrData({ ...ocrData, wallet: e.target.value })}
                    className="w-full p-2 border border-slate-200 rounded-xl text-slate-800 focus:border-emerald-500 focus:outline-none"
                  >
                    {wallets.filter(w => !w.disabled).map(w => (
                      <option key={w.id} value={w.name}>{w.name}</option>
                    ))}
                  </select>
                </div>

              </div>

              {/* Line Items Table */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-slate-800 text-xs">Receipt Line Items ({ocrData.items?.length || 0})</label>
                </div>

                {ocrData.items && ocrData.items.length > 0 ? (
                  <div className="bg-slate-50/80 rounded-xl border border-slate-200 p-2 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-[10px] text-slate-400 uppercase">
                        <tr>
                          <th className="p-1.5">Item Name</th>
                          <th className="p-1.5 text-center">Qty</th>
                          <th className="p-1.5 text-right">Price</th>
                          <th className="p-1.5 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/60">
                        {ocrData.items.map((item, idx) => (
                          <tr key={idx}>
                            <td className="p-1.5 font-medium text-slate-800">{item.item}</td>
                            <td className="p-1.5 text-center text-slate-600">{item.qty}</td>
                            <td className="p-1.5 text-right text-slate-600">{config.currencySymbol}{item.unitPrice}</td>
                            <td className="p-1.5 text-right font-semibold text-slate-900">{config.currencySymbol}{item.amount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 italic">No line items extracted.</p>
                )}
              </div>

              {/* Financial Totals Box */}
              <div className="bg-slate-900 text-white p-4 rounded-xl space-y-2">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Subtotal:</span>
                  <span>{config.currencySymbol}{(ocrData.subtotal || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                </div>
                {ocrData.vat ? (
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>VAT (Included):</span>
                    <span>{config.currencySymbol}{(ocrData.vat || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  </div>
                ) : null}
                <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-base font-extrabold text-emerald-400">
                  <span>Total Amount:</span>
                  <span>{config.currencySymbol}{(ocrData.total || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                </div>
              </div>

              {/* Save Action */}
              <div className="pt-2 flex justify-end space-x-3">
                <button
                  id="btn-save-ocr-receipt"
                  onClick={handleSaveTransaction}
                  className="inline-flex items-center space-x-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md transition-all cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Receipt Transaction</span>
                </button>
              </div>

            </div>
          )}

        </div>

      </div>

    </div>
  );
};
