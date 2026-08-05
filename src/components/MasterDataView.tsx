import React, { useState } from 'react';
import { Database, Plus, Edit2, Check, X, Ban, RefreshCw, Tag, Wallet, CreditCard } from 'lucide-react';
import { MasterCategory, MasterWallet, MasterPaymentMethod, TransactionType } from '../types';

interface MasterDataViewProps {
  categories: MasterCategory[];
  wallets: MasterWallet[];
  paymentMethods: MasterPaymentMethod[];
  onUpdateCategories: (cats: MasterCategory[]) => void;
  onUpdateWallets: (wals: MasterWallet[]) => void;
  onUpdatePaymentMethods: (pms: MasterPaymentMethod[]) => void;
}

export const MasterDataView: React.FC<MasterDataViewProps> = ({
  categories,
  wallets,
  paymentMethods,
  onUpdateCategories,
  onUpdateWallets,
  onUpdatePaymentMethods
}) => {
  const [activeTab, setActiveTab] = useState<'categories' | 'wallets' | 'paymentMethods'>('categories');
  const [catType, setCatType] = useState<TransactionType>('Expense');

  // New item inputs
  const [newName, setNewName] = useState('');

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  // Add Category
  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const newCat: MasterCategory = {
      id: 'cat-' + new Date().getTime(),
      name: newName.trim(),
      type: catType,
      disabled: false
    };
    onUpdateCategories([...categories, newCat]);
    setNewName('');
  };

  // Add Wallet
  const handleAddWallet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const newWal: MasterWallet = {
      id: 'wal-' + new Date().getTime(),
      name: newName.trim(),
      disabled: false
    };
    onUpdateWallets([...wallets, newWal]);
    setNewName('');
  };

  // Add Payment Method
  const handleAddPaymentMethod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    const newPm: MasterPaymentMethod = {
      id: 'pm-' + new Date().getTime(),
      name: newName.trim(),
      disabled: false
    };
    onUpdatePaymentMethods([...paymentMethods, newPm]);
    setNewName('');
  };

  // Toggle Category Disable
  const handleToggleCategory = (id: string) => {
    onUpdateCategories(
      categories.map(c => c.id === id ? { ...c, disabled: !c.disabled } : c)
    );
  };

  // Save Edit Category
  const handleSaveEditCategory = (id: string) => {
    if (!editingName.trim()) return;
    onUpdateCategories(
      categories.map(c => c.id === id ? { ...c, name: editingName.trim() } : c)
    );
    setEditingId(null);
  };

  // Toggle Wallet Disable
  const handleToggleWallet = (id: string) => {
    onUpdateWallets(
      wallets.map(w => w.id === id ? { ...w, disabled: !w.disabled } : w)
    );
  };

  // Save Edit Wallet
  const handleSaveEditWallet = (id: string) => {
    if (!editingName.trim()) return;
    onUpdateWallets(
      wallets.map(w => w.id === id ? { ...w, name: editingName.trim() } : w)
    );
    setEditingId(null);
  };

  // Toggle Payment Method Disable
  const handleTogglePM = (id: string) => {
    onUpdatePaymentMethods(
      paymentMethods.map(p => p.id === id ? { ...p, disabled: !p.disabled } : p)
    );
  };

  // Save Edit Payment Method
  const handleSaveEditPM = (id: string) => {
    if (!editingName.trim()) return;
    onUpdatePaymentMethods(
      paymentMethods.map(p => p.id === id ? { ...p, name: editingName.trim() } : p)
    );
    setEditingId(null);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
      
      {/* Header */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-2">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 text-teal-600 flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Master Data Configuration</h2>
            <p className="text-xs text-slate-500">
              Customize Categories, Wallets, and Payment Methods. Add new options or disable unused ones without altering application code.
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 space-x-4">
        <button
          onClick={() => { setActiveTab('categories'); setNewName(''); setEditingId(null); }}
          className={`pb-3 text-xs font-bold transition-all border-b-2 ${
            activeTab === 'categories'
              ? 'border-emerald-500 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Categories ({categories.length})
        </button>
        <button
          onClick={() => { setActiveTab('wallets'); setNewName(''); setEditingId(null); }}
          className={`pb-3 text-xs font-bold transition-all border-b-2 ${
            activeTab === 'wallets'
              ? 'border-emerald-500 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Wallets / Accounts ({wallets.length})
        </button>
        <button
          onClick={() => { setActiveTab('paymentMethods'); setNewName(''); setEditingId(null); }}
          className={`pb-3 text-xs font-bold transition-all border-b-2 ${
            activeTab === 'paymentMethods'
              ? 'border-emerald-500 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Payment Methods ({paymentMethods.length})
        </button>
      </div>

      {/* TAB 1: CATEGORIES */}
      {activeTab === 'categories' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-6 animate-fadeIn">
          
          {/* Subtype switch */}
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold">
              <button
                onClick={() => setCatType('Expense')}
                className={`px-4 py-1.5 rounded-lg transition-all ${
                  catType === 'Expense' ? 'bg-rose-500 text-white shadow-sm' : 'text-slate-600'
                }`}
              >
                Expense Categories
              </button>
              <button
                onClick={() => setCatType('Income')}
                className={`px-4 py-1.5 rounded-lg transition-all ${
                  catType === 'Income' ? 'bg-emerald-500 text-white shadow-sm' : 'text-slate-600'
                }`}
              >
                Income Categories
              </button>
            </div>

            {/* Add Category Form */}
            <form onSubmit={handleAddCategory} className="flex items-center space-x-2">
              <input
                type="text"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                placeholder={`New ${catType} Category...`}
                className="p-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={!newName.trim()}
                className="inline-flex items-center space-x-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs px-3 py-2 rounded-xl shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Add</span>
              </button>
            </form>
          </div>

          {/* List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {categories.filter(c => c.type === catType).map(cat => {
              const isEditing = editingId === cat.id;

              return (
                <div
                  key={cat.id}
                  className={`p-3.5 rounded-xl border flex items-center justify-between text-xs transition-colors ${
                    cat.disabled
                      ? 'bg-slate-50 border-slate-200 opacity-60'
                      : 'bg-white border-slate-200/80 shadow-2xs hover:border-emerald-300'
                  }`}
                >
                  {isEditing ? (
                    <div className="flex items-center space-x-2 w-full">
                      <input
                        type="text"
                        value={editingName}
                        onChange={e => setEditingName(e.target.value)}
                        className="p-1 border border-emerald-500 rounded text-xs w-full focus:outline-none"
                      />
                      <button
                        onClick={() => handleSaveEditCategory(cat.id)}
                        className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-700"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="p-1 bg-slate-200 text-slate-700 rounded hover:bg-slate-300"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center space-x-2">
                        <Tag className="w-3.5 h-3.5 text-slate-400" />
                        <span className={`font-semibold ${cat.disabled ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                          {cat.name}
                        </span>
                        {cat.disabled && (
                          <span className="text-[9px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-1 rounded">Disabled</span>
                        )}
                      </div>

                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => { setEditingId(cat.id); setEditingName(cat.name); }}
                          className="p-1 text-slate-400 hover:text-blue-600 rounded"
                          title="Edit Name"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleToggleCategory(cat.id)}
                          className={`p-1 rounded ${cat.disabled ? 'text-emerald-600 hover:bg-emerald-50' : 'text-rose-500 hover:bg-rose-50'}`}
                          title={cat.disabled ? "Enable Category" : "Disable Category"}
                        >
                          <Ban className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

        </div>
      )}

      {/* TAB 2: WALLETS */}
      {activeTab === 'wallets' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-6 animate-fadeIn">
          
          <div className="flex items-center justify-between flex-wrap gap-3">
            <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Wallets & Accounts</p>

            <form onSubmit={handleAddWallet} className="flex items-center space-x-2">
              <input
                type="text"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                placeholder="New Wallet Name..."
                className="p-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={!newName.trim()}
                className="inline-flex items-center space-x-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs px-3 py-2 rounded-xl shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Add</span>
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {wallets.map(wal => {
              const isEditing = editingId === wal.id;

              return (
                <div
                  key={wal.id}
                  className={`p-3.5 rounded-xl border flex items-center justify-between text-xs transition-colors ${
                    wal.disabled
                      ? 'bg-slate-50 border-slate-200 opacity-60'
                      : 'bg-white border-slate-200/80 shadow-2xs hover:border-emerald-300'
                  }`}
                >
                  {isEditing ? (
                    <div className="flex items-center space-x-2 w-full">
                      <input
                        type="text"
                        value={editingName}
                        onChange={e => setEditingName(e.target.value)}
                        className="p-1 border border-emerald-500 rounded text-xs w-full focus:outline-none"
                      />
                      <button
                        onClick={() => handleSaveEditWallet(wal.id)}
                        className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-700"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="p-1 bg-slate-200 text-slate-700 rounded hover:bg-slate-300"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center space-x-2">
                        <Wallet className="w-3.5 h-3.5 text-slate-400" />
                        <span className={`font-semibold ${wal.disabled ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                          {wal.name}
                        </span>
                        {wal.disabled && (
                          <span className="text-[9px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-1 rounded">Disabled</span>
                        )}
                      </div>

                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => { setEditingId(wal.id); setEditingName(wal.name); }}
                          className="p-1 text-slate-400 hover:text-blue-600 rounded"
                          title="Edit Name"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleToggleWallet(wal.id)}
                          className={`p-1 rounded ${wal.disabled ? 'text-emerald-600 hover:bg-emerald-50' : 'text-rose-500 hover:bg-rose-50'}`}
                          title={wal.disabled ? "Enable Wallet" : "Disable Wallet"}
                        >
                          <Ban className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

        </div>
      )}

      {/* TAB 3: PAYMENT METHODS */}
      {activeTab === 'paymentMethods' && (
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-6 animate-fadeIn">
          
          <div className="flex items-center justify-between flex-wrap gap-3">
            <p className="text-xs font-bold text-slate-700 uppercase tracking-wider">Payment Methods</p>

            <form onSubmit={handleAddPaymentMethod} className="flex items-center space-x-2">
              <input
                type="text"
                value={newName}
                onChange={e => setNewName(e.target.value)}
                placeholder="New Payment Method..."
                className="p-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={!newName.trim()}
                className="inline-flex items-center space-x-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs px-3 py-2 rounded-xl shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>Add</span>
              </button>
            </form>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {paymentMethods.map(pm => {
              const isEditing = editingId === pm.id;

              return (
                <div
                  key={pm.id}
                  className={`p-3.5 rounded-xl border flex items-center justify-between text-xs transition-colors ${
                    pm.disabled
                      ? 'bg-slate-50 border-slate-200 opacity-60'
                      : 'bg-white border-slate-200/80 shadow-2xs hover:border-emerald-300'
                  }`}
                >
                  {isEditing ? (
                    <div className="flex items-center space-x-2 w-full">
                      <input
                        type="text"
                        value={editingName}
                        onChange={e => setEditingName(e.target.value)}
                        className="p-1 border border-emerald-500 rounded text-xs w-full focus:outline-none"
                      />
                      <button
                        onClick={() => handleSaveEditPM(pm.id)}
                        className="p-1 bg-emerald-600 text-white rounded hover:bg-emerald-700"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="p-1 bg-slate-200 text-slate-700 rounded hover:bg-slate-300"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center space-x-2">
                        <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                        <span className={`font-semibold ${pm.disabled ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                          {pm.name}
                        </span>
                        {pm.disabled && (
                          <span className="text-[9px] font-bold text-amber-600 bg-amber-50 border border-amber-200 px-1 rounded">Disabled</span>
                        )}
                      </div>

                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => { setEditingId(pm.id); setEditingName(pm.name); }}
                          className="p-1 text-slate-400 hover:text-blue-600 rounded"
                          title="Edit Name"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleTogglePM(pm.id)}
                          className={`p-1 rounded ${pm.disabled ? 'text-emerald-600 hover:bg-emerald-50' : 'text-rose-500 hover:bg-rose-50'}`}
                          title={pm.disabled ? "Enable Payment Method" : "Disable Payment Method"}
                        >
                          <Ban className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>

        </div>
      )}

    </div>
  );
};
