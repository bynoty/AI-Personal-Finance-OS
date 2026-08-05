import React, { useState } from 'react';
import { X, Check, Edit3 } from 'lucide-react';
import { Transaction, TransactionType, MasterCategory, MasterWallet, MasterPaymentMethod, AppConfig } from '../types';

interface EditTransactionModalProps {
  transaction: Transaction;
  categories: MasterCategory[];
  wallets: MasterWallet[];
  paymentMethods: MasterPaymentMethod[];
  config: AppConfig;
  onSave: (updated: Transaction) => void;
  onClose: () => void;
}

export const EditTransactionModal: React.FC<EditTransactionModalProps> = ({
  transaction,
  categories,
  wallets,
  paymentMethods,
  config,
  onSave,
  onClose
}) => {
  const [type, setType] = useState<TransactionType>(transaction.type);
  const [amount, setAmount] = useState<number>(transaction.amount);
  const [merchant, setMerchant] = useState<string>(transaction.merchant);
  const [branch, setBranch] = useState<string>(transaction.branch || '');
  const [category, setCategory] = useState<string>(transaction.category);
  const [wallet, setWallet] = useState<string>(transaction.wallet);
  const [paymentMethod, setPaymentMethod] = useState<string>(transaction.paymentMethod);
  const [date, setDate] = useState<string>(transaction.date);
  const [time, setTime] = useState<string>(transaction.time || '');
  const [description, setDescription] = useState<string>(transaction.description || '');
  const [remark, setRemark] = useState<string>(transaction.remark || '');

  const filteredCategories = categories.filter(c => c.type === type && !c.disabled);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...transaction,
      type,
      amount,
      merchant,
      branch: branch || undefined,
      category,
      wallet,
      paymentMethod,
      date,
      time: time || undefined,
      description: description || undefined,
      remark: remark || undefined,
      total: amount
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-xl w-full border border-slate-200 shadow-2xl overflow-hidden space-y-4 p-6">
        
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <Edit3 className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-slate-900 text-base">Edit Transaction</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setType('Expense')}
              className={`flex-1 py-1.5 rounded-lg font-bold transition-all ${
                type === 'Expense' ? 'bg-rose-500 text-white' : 'text-slate-600'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => setType('Income')}
              className={`flex-1 py-1.5 rounded-lg font-bold transition-all ${
                type === 'Income' ? 'bg-emerald-500 text-white' : 'text-slate-600'
              }`}
            >
              Income
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Merchant / Title</label>
              <input
                type="text"
                value={merchant}
                onChange={e => setMerchant(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-xl font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Amount ({config.currencySymbol})</label>
              <input
                type="number"
                step="any"
                value={amount}
                onChange={e => setAmount(parseFloat(e.target.value) || 0)}
                className="w-full p-2 border border-slate-200 rounded-xl font-bold text-slate-900 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Category</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
              >
                {filteredCategories.map(c => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Wallet</label>
              <select
                value={wallet}
                onChange={e => setWallet(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
              >
                {wallets.map(w => (
                  <option key={w.id} value={w.name}>{w.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={e => setPaymentMethod(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
              >
                {paymentMethods.map(p => (
                  <option key={p.id} value={p.name}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full p-2 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Time</label>
              <input
                type="text"
                value={time}
                onChange={e => setTime(e.target.value)}
                placeholder="HH:MM"
                className="w-full p-2 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Description</label>
            <input
              type="text"
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full p-2 border border-slate-200 rounded-xl text-slate-800 focus:outline-none"
            />
          </div>

          <div className="pt-3 flex justify-end space-x-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold shadow-sm flex items-center space-x-1"
            >
              <Check className="w-4 h-4" />
              <span>Save Changes</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
