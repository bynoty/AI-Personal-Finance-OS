import React, { useState, useEffect, useMemo } from 'react';
import { 
  ReceiptText, 
  Search, 
  Filter, 
  Trash2, 
  Edit3, 
  Eye, 
  ChevronDown, 
  ChevronUp, 
  X, 
  Calendar, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Tag, 
  Wallet, 
  CreditCard,
  Building2,
  FileSpreadsheet
} from 'lucide-react';
import { Transaction, MasterCategory, MasterWallet, MasterPaymentMethod, FilterState, AppConfig } from '../types';

interface TransactionsViewProps {
  transactions: Transaction[];
  categories: MasterCategory[];
  wallets: MasterWallet[];
  paymentMethods: MasterPaymentMethod[];
  config: AppConfig;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (txId: string) => void;
  onViewReceipt: (tx: Transaction) => void;
  initialQuery?: string;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  transactions,
  categories,
  wallets,
  paymentMethods,
  config,
  onEditTransaction,
  onDeleteTransaction,
  onViewReceipt,
  initialQuery = ''
}) => {
  const [filter, setFilter] = useState<FilterState>({
    searchQuery: initialQuery,
    category: 'All',
    wallet: 'All',
    paymentMethod: 'All',
    type: 'All',
    dateFrom: '',
    dateTo: '',
    minAmount: '',
    maxAmount: ''
  });

  const [expandedTxId, setExpandedTxId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Sync initialQuery whenever it updates from parent props
  useEffect(() => {
    if (initialQuery !== undefined) {
      setFilter(prev => ({ ...prev, searchQuery: initialQuery }));
    }
  }, [initialQuery]);

  const handleResetFilter = () => {
    setFilter({
      searchQuery: '',
      category: 'All',
      wallet: 'All',
      paymentMethod: 'All',
      type: 'All',
      dateFrom: '',
      dateTo: '',
      minAmount: '',
      maxAmount: ''
    });
  };

  // Real-time multi-field search and filter logic with useMemo
  const filtered = useMemo(() => {
    return transactions.filter(t => {
      // Text search in Merchant, Branch, Description, Remark, Category, Wallet, Payment Method, Amount, Date, and Receipt Items
      if (filter.searchQuery.trim()) {
        const q = filter.searchQuery.toLowerCase().trim();
        const matchMerchant = t.merchant.toLowerCase().includes(q);
        const matchBranch = t.branch ? t.branch.toLowerCase().includes(q) : false;
        const matchDesc = t.description ? t.description.toLowerCase().includes(q) : false;
        const matchRemark = t.remark ? t.remark.toLowerCase().includes(q) : false;
        const matchCat = t.category.toLowerCase().includes(q);
        const matchWallet = t.wallet.toLowerCase().includes(q);
        const matchPM = t.paymentMethod.toLowerCase().includes(q);
        const matchAmount = t.amount.toString().includes(q);
        const matchDate = t.date ? t.date.includes(q) : false;
        const matchItems = t.items ? t.items.some(i => i.item.toLowerCase().includes(q)) : false;

        if (
          !matchMerchant &&
          !matchBranch &&
          !matchDesc &&
          !matchRemark &&
          !matchCat &&
          !matchWallet &&
          !matchPM &&
          !matchAmount &&
          !matchDate &&
          !matchItems
        ) {
          return false;
        }
      }

      if (filter.type !== 'All' && t.type !== filter.type) return false;
      if (filter.category !== 'All' && t.category !== filter.category) return false;
      if (filter.wallet !== 'All' && t.wallet !== filter.wallet) return false;
      if (filter.paymentMethod !== 'All' && t.paymentMethod !== filter.paymentMethod) return false;

      if (filter.dateFrom && t.date < filter.dateFrom) return false;
      if (filter.dateTo && t.date > filter.dateTo) return false;

      if (filter.minAmount && t.amount < parseFloat(filter.minAmount)) return false;
      if (filter.maxAmount && t.amount > parseFloat(filter.maxAmount)) return false;

      return true;
    });
  }, [transactions, filter]);

  return (
    <div className="space-y-6 animate-fadeIn">
      
      {/* Search & Filter Control Panel */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm space-y-4">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* Text Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filter.searchQuery}
              onChange={e => setFilter({ ...filter, searchQuery: e.target.value })}
              placeholder="Search merchant, line item, category, amount, description..."
              className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
            {filter.searchQuery && (
              <button
                onClick={() => setFilter({ ...filter, searchQuery: '' })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            onClick={handleResetFilter}
            className="text-xs text-slate-500 hover:text-slate-800 font-semibold self-end md:self-auto"
          >
            Reset Filters
          </button>

        </div>

        {/* Filter Selectors Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t border-slate-100 text-xs">
          
          {/* Type */}
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Type</label>
            <select
              value={filter.type}
              onChange={e => setFilter({ ...filter, type: e.target.value })}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-medium text-slate-800 focus:outline-none"
            >
              <option value="All">All Types</option>
              <option value="Expense">Expense</option>
              <option value="Income">Income</option>
            </select>
          </div>

          {/* Category */}
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Category</label>
            <select
              value={filter.category}
              onChange={e => setFilter({ ...filter, category: e.target.value })}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-medium text-slate-800 focus:outline-none"
            >
              <option value="All">All Categories</option>
              {categories.map(c => (
                <option key={c.id} value={c.name}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Wallet */}
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Wallet</label>
            <select
              value={filter.wallet}
              onChange={e => setFilter({ ...filter, wallet: e.target.value })}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-medium text-slate-800 focus:outline-none"
            >
              <option value="All">All Wallets</option>
              {wallets.map(w => (
                <option key={w.id} value={w.name}>{w.name}</option>
              ))}
            </select>
          </div>

          {/* Payment Method */}
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Payment</label>
            <select
              value={filter.paymentMethod}
              onChange={e => setFilter({ ...filter, paymentMethod: e.target.value })}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg font-medium text-slate-800 focus:outline-none"
            >
              <option value="All">All Methods</option>
              {paymentMethods.map(p => (
                <option key={p.id} value={p.name}>{p.name}</option>
              ))}
            </select>
          </div>

          {/* Date From */}
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Date From</label>
            <input
              type="date"
              value={filter.dateFrom}
              onChange={e => setFilter({ ...filter, dateFrom: e.target.value })}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none"
            />
          </div>

          {/* Date To */}
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Date To</label>
            <input
              type="date"
              value={filter.dateTo}
              onChange={e => setFilter({ ...filter, dateTo: e.target.value })}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none"
            />
          </div>

        </div>

      </div>

      {/* Transactions Count & Ledger List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        
        <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2 font-bold text-slate-800">
            <ReceiptText className="w-4 h-4 text-emerald-600" />
            <span>Transaction Ledger ({filtered.length} records)</span>
          </div>
          <span className="text-slate-500 text-[11px]">Click any row to inspect details or line items</span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <ReceiptText className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-xs font-semibold text-slate-600">No transactions match your search filter.</p>
            <button
              onClick={handleResetFilter}
              className="text-xs text-emerald-600 font-bold hover:underline"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map(tx => {
              const isExpanded = expandedTxId === tx.id;
              const hasItems = tx.items && tx.items.length > 0;

              return (
                <div key={tx.id} className="transition-colors hover:bg-slate-50/70">
                  
                  {/* Main Row */}
                  <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer"
                       onClick={() => setExpandedTxId(isExpanded ? null : tx.id)}>
                    
                    <div className="flex items-start space-x-3.5">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs flex-shrink-0 mt-0.5 ${
                        tx.type === 'Income'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-rose-100 text-rose-700'
                      }`}>
                        {tx.type === 'Income' ? '+' : '-'}
                      </div>

                      <div>
                        <div className="flex items-center space-x-2 flex-wrap">
                          <h4 className="font-bold text-slate-900 text-sm">{tx.merchant}</h4>
                          {tx.branch && (
                            <span className="text-[10px] text-slate-500 font-normal">({tx.branch})</span>
                          )}
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                            {tx.category}
                          </span>
                          {tx.source === 'OCR' && (
                            <span className="px-1.5 py-0.5 bg-purple-100 text-purple-700 text-[9px] font-bold rounded">
                              OCR Scan
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-500 mt-1 flex items-center space-x-2 flex-wrap">
                          <span>{tx.date} {tx.time ? `• ${tx.time}` : ''}</span>
                          <span>• {tx.wallet}</span>
                          <span>• {tx.paymentMethod}</span>
                        </p>

                        {tx.description && (
                          <p className="text-xs text-slate-600 mt-1 italic">"{tx.description}"</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end space-x-4 pl-13 sm:pl-0">
                      
                      <div className="text-right">
                        <p className={`font-extrabold text-base ${
                          tx.type === 'Income' ? 'text-emerald-600' : 'text-slate-900'
                        }`}>
                          {tx.type === 'Income' ? '+' : '-'}{config.currencySymbol}{tx.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </p>
                        {hasItems && (
                          <p className="text-[10px] text-emerald-600 font-medium">
                            {tx.items!.length} line item(s) available
                          </p>
                        )}
                      </div>

                      {/* Action Icon Buttons */}
                      <div className="flex items-center space-x-1" onClick={e => e.stopPropagation()}>
                        
                        {tx.attachmentUrl && (
                          <button
                            onClick={() => onViewReceipt(tx)}
                            className="p-1.5 text-slate-400 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                            title="View Receipt Image"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        )}

                        <button
                          onClick={() => onEditTransaction(tx)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit Transaction"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => setConfirmDeleteId(tx.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          title="Delete Transaction"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => setExpandedTxId(isExpanded ? null : tx.id)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
                        >
                          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>

                      </div>

                    </div>

                  </div>

                  {/* Expanded Line Items & Metadata Drawer */}
                  {isExpanded && (
                    <div className="bg-slate-50 p-4 border-t border-slate-100 text-xs space-y-3 animate-fadeIn">
                      
                      {/* Items Table */}
                      {hasItems ? (
                        <div className="space-y-1.5">
                          <p className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">Individual Line Items:</p>
                          <div className="bg-white rounded-xl border border-slate-200 p-2 overflow-x-auto">
                            <table className="w-full text-left">
                              <thead className="text-[10px] text-slate-400 uppercase border-b border-slate-100">
                                <tr>
                                  <th className="p-1.5">Item Name</th>
                                  <th className="p-1.5 text-center">Qty</th>
                                  <th className="p-1.5 text-right">Unit Price</th>
                                  <th className="p-1.5 text-right">Amount</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {tx.items!.map((item, iIdx) => (
                                  <tr key={iIdx}>
                                    <td className="p-1.5 font-medium text-slate-800">{item.item}</td>
                                    <td className="p-1.5 text-center text-slate-600">{item.qty}</td>
                                    <td className="p-1.5 text-right text-slate-600">{config.currencySymbol}{item.unitPrice}</td>
                                    <td className="p-1.5 text-right font-bold text-slate-900">{config.currencySymbol}{item.amount}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ) : null}

                      {/* Remark / Attachments */}
                      <div className="flex flex-wrap items-center justify-between text-slate-500 text-[11px] pt-1">
                        <div>
                          {tx.remark && <span><strong>Remark:</strong> {tx.remark}</span>}
                        </div>
                        {tx.attachmentUrl && (
                          <button
                            onClick={() => onViewReceipt(tx)}
                            className="text-purple-600 hover:underline font-semibold flex items-center space-x-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Receipt Image Attachment</span>
                          </button>
                        )}
                      </div>

                    </div>
                  )}

                  {/* Delete Confirmation Modal Overlay for specific row */}
                  {confirmDeleteId === tx.id && (
                    <div className="p-3 bg-rose-50 border-t border-rose-200 text-xs flex items-center justify-between animate-fadeIn">
                      <span className="text-rose-800 font-semibold">
                        Are you sure you want to delete transaction <strong>"{tx.merchant}"</strong>?
                      </span>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => onDeleteTransaction(tx.id)}
                          className="px-3 py-1 bg-rose-600 text-white rounded-lg font-bold hover:bg-rose-700"
                        >
                          Yes, Delete
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3 py-1 bg-slate-200 text-slate-700 rounded-lg font-medium hover:bg-slate-300"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                </div>
              );
            })}
          </div>
        )}

      </div>

    </div>
  );
};
