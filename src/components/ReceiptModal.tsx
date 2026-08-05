import React from 'react';
import { X, Receipt, Building2, Calendar, Clock, DollarSign, ExternalLink } from 'lucide-react';
import { Transaction, AppConfig } from '../types';

interface ReceiptModalProps {
  transaction: Transaction;
  config: AppConfig;
  onClose: () => void;
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  transaction,
  config,
  onClose
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-2xl w-full border border-slate-200 shadow-2xl overflow-hidden space-y-4 p-6">
        
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center space-x-2">
            <Receipt className="w-5 h-5 text-purple-600" />
            <h3 className="font-bold text-slate-900 text-base">Receipt Attachment & Details</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          
          {/* Image */}
          <div className="space-y-2">
            <p className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">Receipt Image:</p>
            {transaction.attachmentUrl ? (
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-50 p-2 flex items-center justify-center">
                <img
                  src={transaction.attachmentUrl}
                  alt="Receipt attachment"
                  className="max-h-80 object-contain rounded-lg shadow-xs"
                />
              </div>
            ) : (
              <div className="p-12 text-center bg-slate-50 border border-slate-200 rounded-xl text-slate-400 italic">
                No receipt photo attached
              </div>
            )}
          </div>

          {/* Details */}
          <div className="space-y-4">
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-2">
              <h4 className="font-extrabold text-slate-900 text-sm">{transaction.merchant}</h4>
              {transaction.branch && <p className="text-slate-500 text-[11px]">Branch: {transaction.branch}</p>}
              <p className="text-slate-600">
                <strong>Date & Time:</strong> {transaction.date} {transaction.time ? `at ${transaction.time}` : ''}
              </p>
              <p className="text-slate-600">
                <strong>Category:</strong> {transaction.category}
              </p>
              <p className="text-slate-600">
                <strong>Wallet / Payment:</strong> {transaction.wallet} ({transaction.paymentMethod})
              </p>
            </div>

            {/* Items */}
            {transaction.items && transaction.items.length > 0 && (
              <div className="space-y-1.5">
                <p className="font-bold text-slate-700 uppercase tracking-wider text-[10px]">Line Items Breakdown:</p>
                <div className="bg-white border border-slate-200 rounded-xl p-2 max-h-40 overflow-y-auto">
                  <table className="w-full text-left">
                    <thead className="text-[10px] text-slate-400 uppercase">
                      <tr>
                        <th className="p-1">Item</th>
                        <th className="p-1 text-center">Qty</th>
                        <th className="p-1 text-right">Price</th>
                        <th className="p-1 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {transaction.items.map((item, idx) => (
                        <tr key={idx}>
                          <td className="p-1 font-medium text-slate-800">{item.item}</td>
                          <td className="p-1 text-center text-slate-600">{item.qty}</td>
                          <td className="p-1 text-right text-slate-600">{config.currencySymbol}{item.unitPrice}</td>
                          <td className="p-1 text-right font-bold text-slate-900">{config.currencySymbol}{item.amount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            <div className="bg-slate-900 text-white p-3 rounded-xl flex items-center justify-between font-extrabold text-sm">
              <span>Total Paid:</span>
              <span className="text-emerald-400">{config.currencySymbol}{transaction.amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
