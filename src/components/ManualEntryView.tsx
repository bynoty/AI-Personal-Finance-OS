import React, { useState } from 'react';
import { PlusCircle, Check, Upload, Paperclip, X, Wallet, Tag, CreditCard, Calendar, Clock, Building2 } from 'lucide-react';
import { Transaction, TransactionType, MasterCategory, MasterWallet, MasterPaymentMethod, AppConfig } from '../types';

interface ManualEntryViewProps {
  categories: MasterCategory[];
  wallets: MasterWallet[];
  paymentMethods: MasterPaymentMethod[];
  config: AppConfig;
  onAddTransaction: (tx: Partial<Transaction>) => void;
  setActiveTab: (tab: string) => void;
}

export const ManualEntryView: React.FC<ManualEntryViewProps> = ({
  categories,
  wallets,
  paymentMethods,
  config,
  onAddTransaction,
  setActiveTab
}) => {
  const [type, setType] = useState<TransactionType>('Expense');
  const [amount, setAmount] = useState<string>('');
  const [merchant, setMerchant] = useState<string>('');
  const [branch, setBranch] = useState<string>('');
  const [category, setCategory] = useState<string>('Food');
  const [wallet, setWallet] = useState<string>('Cash');
  const [paymentMethod, setPaymentMethod] = useState<string>('Cash');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [time, setTime] = useState<string>('12:00');
  const [description, setDescription] = useState<string>('');
  const [remark, setRemark] = useState<string>('');
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);

  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const filteredCategories = categories.filter(c => c.type === type && !c.disabled);

  const handleAttachmentUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setAttachmentUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: { [key: string]: string } = {};

    if (!merchant.trim()) {
      newErrors.merchant = 'Merchant or Title is required';
    }
    if (!amount || parseFloat(amount) <= 0) {
      newErrors.amount = 'Valid positive amount is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onAddTransaction({
      type,
      amount: parseFloat(amount),
      merchant,
      branch: branch || undefined,
      category,
      wallet,
      paymentMethod,
      date,
      time,
      description: description || undefined,
      remark: remark || undefined,
      attachmentUrl: attachmentUrl || undefined,
      source: 'Manual'
    });

    setActiveTab('transactions');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fadeIn">
      
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm flex items-center space-x-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
          <PlusCircle className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Manual Entry Form</h2>
          <p className="text-xs text-slate-500">Record income or expense transactions with optional receipt file attachments.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-6">
        
        {/* Transaction Type Switch */}
        <div className="flex bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => { setType('Expense'); setCategory('Food'); }}
            className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
              type === 'Expense' ? 'bg-rose-500 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Expense (-)
          </button>
          <button
            type="button"
            onClick={() => { setType('Income'); setCategory('Salary'); }}
            className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all ${
              type === 'Income' ? 'bg-emerald-500 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Income (+)
          </button>
        </div>

        {/* Amount & Merchant Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          
          {/* Amount */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Amount ({config.currencySymbol}) *
            </label>
            <input
              type="number"
              step="any"
              value={amount}
              onChange={e => { setAmount(e.target.value); setErrors({ ...errors, amount: '' }); }}
              placeholder="0.00"
              className="w-full p-3 border border-slate-200 rounded-xl text-lg font-bold text-slate-900 focus:border-emerald-500 focus:outline-none"
            />
            {errors.amount && <p className="text-[11px] text-rose-500 mt-1">{errors.amount}</p>}
          </div>

          {/* Merchant */}
          <div>
            <label className="text-xs font-bold text-slate-700 block mb-1">
              Merchant / Source Title *
            </label>
            <input
              type="text"
              value={merchant}
              onChange={e => { setMerchant(e.target.value); setErrors({ ...errors, merchant: '' }); }}
              placeholder={type === 'Expense' ? 'e.g. Starbucks, Grab, 7-Eleven' : 'e.g. Acme Corp, Dividend'}
              className="w-full p-3 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:outline-none"
            />
            {errors.merchant && <p className="text-[11px] text-rose-500 mt-1">{errors.merchant}</p>}
          </div>

        </div>

        {/* Category, Wallet, Payment Method */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Category</label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-xl text-slate-800 focus:border-emerald-500 focus:outline-none"
            >
              {filteredCategories.map(c => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Wallet / Account</label>
            <select
              value={wallet}
              onChange={e => setWallet(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-xl text-slate-800 focus:border-emerald-500 focus:outline-none"
            >
              {wallets.filter(w => !w.disabled).map(w => (
                <option key={w.id} value={w.name}>{w.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Payment Method</label>
            <select
              value={paymentMethod}
              onChange={e => setPaymentMethod(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-xl text-slate-800 focus:border-emerald-500 focus:outline-none"
            >
              {paymentMethods.filter(p => !p.disabled).map(p => (
                <option key={p.id} value={p.name}>{p.name}</option>
              ))}
            </select>
          </div>

        </div>

        {/* Date, Time, Branch */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Date</label>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="w-full p-2.5 border border-slate-200 rounded-xl text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Time</label>
            <input
              type="text"
              value={time}
              onChange={e => setTime(e.target.value)}
              placeholder="HH:MM"
              className="w-full p-2.5 border border-slate-200 rounded-xl text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Branch (Optional)</label>
            <input
              type="text"
              value={branch}
              onChange={e => setBranch(e.target.value)}
              placeholder="e.g. Siam Paragon"
              className="w-full p-2.5 border border-slate-200 rounded-xl text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </div>

        </div>

        {/* Description & Remark */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Description (Optional)</label>
            <textarea
              rows={2}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Add details about this transaction..."
              className="w-full p-2.5 border border-slate-200 rounded-xl text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Remark / Tag (Optional)</label>
            <textarea
              rows={2}
              value={remark}
              onChange={e => setRemark(e.target.value)}
              placeholder="e.g. Tax deductible, Client meeting"
              className="w-full p-2.5 border border-slate-200 rounded-xl text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Optional Attachment */}
        <div className="space-y-2 pt-2 border-t border-slate-100">
          <label className="font-semibold text-slate-700 text-xs block">Attachment (Optional Receipt / Invoice)</label>
          {attachmentUrl ? (
            <div className="relative inline-block">
              <img src={attachmentUrl} alt="Attachment" className="h-24 rounded-xl border border-slate-200 shadow-sm" />
              <button
                type="button"
                onClick={() => setAttachmentUrl(null)}
                className="absolute -top-2 -right-2 p-1 bg-rose-600 text-white rounded-full hover:bg-rose-700 shadow"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-3">
              <label className="inline-flex items-center space-x-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 cursor-pointer">
                <Paperclip className="w-4 h-4 text-slate-500" />
                <span>Upload Image</span>
                <input type="file" accept="image/*" onChange={handleAttachmentUpload} className="hidden" />
              </label>
              <span className="text-[11px] text-slate-400">PNG, JPG up to 5MB</span>
            </div>
          )}
        </div>

        {/* Submit */}
        <div className="pt-4 flex justify-end">
          <button
            id="btn-submit-manual-tx"
            type="submit"
            className="inline-flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-6 py-3 rounded-xl shadow-md transition-all cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Save Transaction</span>
          </button>
        </div>

      </form>

    </div>
  );
};
