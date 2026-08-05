/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Sidebar } from './components/Sidebar';
import { DashboardView } from './components/DashboardView';
import { QuickEntryView } from './components/QuickEntryView';
import { ReceiptOcrView } from './components/ReceiptOcrView';
import { ManualEntryView } from './components/ManualEntryView';
import { TransactionsView } from './components/TransactionsView';
import { MasterDataView } from './components/MasterDataView';
import { GasDeploymentView } from './components/GasDeploymentView';
import { SettingsView } from './components/SettingsView';
import { EditTransactionModal } from './components/EditTransactionModal';
import { ReceiptModal } from './components/ReceiptModal';

import { 
  Transaction, 
  MasterCategory, 
  MasterWallet, 
  MasterPaymentMethod, 
  AppConfig 
} from './types';

import { 
  INITIAL_TRANSACTIONS, 
  DEFAULT_CATEGORIES, 
  DEFAULT_WALLETS, 
  DEFAULT_PAYMENT_METHODS, 
  DEFAULT_CONFIG 
} from './data/initialData';

export default function App() {
  // Persistence initialization
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const saved = localStorage.getItem('ai_finance_os_transactions');
    return saved ? JSON.parse(saved) : INITIAL_TRANSACTIONS;
  });

  const [categories, setCategories] = useState<MasterCategory[]>(() => {
    const saved = localStorage.getItem('ai_finance_os_categories');
    return saved ? JSON.parse(saved) : DEFAULT_CATEGORIES;
  });

  const [wallets, setWallets] = useState<MasterWallet[]>(() => {
    const saved = localStorage.getItem('ai_finance_os_wallets');
    return saved ? JSON.parse(saved) : DEFAULT_WALLETS;
  });

  const [paymentMethods, setPaymentMethods] = useState<MasterPaymentMethod[]>(() => {
    const saved = localStorage.getItem('ai_finance_os_payment_methods');
    return saved ? JSON.parse(saved) : DEFAULT_PAYMENT_METHODS;
  });

  const [config, setConfig] = useState<AppConfig>(() => {
    const saved = localStorage.getItem('ai_finance_os_config');
    return saved ? JSON.parse(saved) : DEFAULT_CONFIG;
  });

  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [searchQueryGlobal, setSearchQueryGlobal] = useState<string>('');

  // Modals
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [viewingReceiptTx, setViewingReceiptTx] = useState<Transaction | null>(null);

  // Sync to LocalStorage
  useEffect(() => {
    localStorage.setItem('ai_finance_os_transactions', JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem('ai_finance_os_categories', JSON.stringify(categories));
  }, [categories]);

  useEffect(() => {
    localStorage.setItem('ai_finance_os_wallets', JSON.stringify(wallets));
  }, [wallets]);

  useEffect(() => {
    localStorage.setItem('ai_finance_os_payment_methods', JSON.stringify(paymentMethods));
  }, [paymentMethods]);

  useEffect(() => {
    localStorage.setItem('ai_finance_os_config', JSON.stringify(config));
  }, [config]);

  // Handlers
  const handleAddSingleTransaction = (newTxData: Partial<Transaction>) => {
    const newTx: Transaction = {
      id: 'tx-' + new Date().getTime(),
      type: newTxData.type || 'Expense',
      amount: newTxData.amount || 0,
      merchant: newTxData.merchant || 'Unknown Merchant',
      branch: newTxData.branch,
      category: newTxData.category || 'Others',
      wallet: newTxData.wallet || 'Cash',
      paymentMethod: newTxData.paymentMethod || 'Cash',
      date: newTxData.date || new Date().toISOString().split('T')[0],
      time: newTxData.time || '12:00',
      description: newTxData.description,
      remark: newTxData.remark,
      items: newTxData.items,
      subtotal: newTxData.subtotal,
      discount: newTxData.discount,
      vat: newTxData.vat,
      total: newTxData.total || newTxData.amount,
      attachmentUrl: newTxData.attachmentUrl,
      source: newTxData.source || 'Manual',
      createdAt: new Date().toISOString()
    };

    setTransactions(prev => [newTx, ...prev]);
  };

  const handleAddMultipleTransactions = (newTxsData: Partial<Transaction>[]) => {
    const created: Transaction[] = newTxsData.map((item, idx) => ({
      id: 'tx-' + (new Date().getTime() + idx),
      type: item.type || 'Expense',
      amount: item.amount || 0,
      merchant: item.merchant || 'Quick Entry',
      branch: item.branch,
      category: item.category || 'Others',
      wallet: item.wallet || 'Cash',
      paymentMethod: item.paymentMethod || 'Cash',
      date: item.date || new Date().toISOString().split('T')[0],
      time: item.time || '12:00',
      description: item.description,
      remark: item.remark,
      items: item.items,
      subtotal: item.subtotal,
      discount: item.discount,
      vat: item.vat,
      total: item.total || item.amount,
      attachmentUrl: item.attachmentUrl,
      source: 'QuickEntry',
      createdAt: new Date().toISOString()
    }));

    setTransactions(prev => [...created, ...prev]);
  };

  const handleEditTransactionSave = (updatedTx: Transaction) => {
    setTransactions(prev => prev.map(t => t.id === updatedTx.id ? updatedTx : t));
  };

  const handleDeleteTransaction = (txId: string) => {
    setTransactions(prev => prev.filter(t => t.id !== txId));
  };

  const handleResetToSampleData = () => {
    setTransactions(INITIAL_TRANSACTIONS);
    setCategories(DEFAULT_CATEGORIES);
    setWallets(DEFAULT_WALLETS);
    setPaymentMethods(DEFAULT_PAYMENT_METHODS);
    setConfig(DEFAULT_CONFIG);
  };

  const handleExportDataJson = () => {
    const exportObj = {
      transactions,
      categories,
      wallets,
      paymentMethods,
      config,
      exportDate: new Date().toISOString()
    };
    const element = document.createElement("a");
    const file = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
    element.href = URL.createObjectURL(file);
    element.download = `ai_personal_finance_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  // Totals
  const totalIncome = transactions.filter(t => t.type === 'Income').reduce((a, b) => a + (b.amount || 0), 0);
  const totalExpense = transactions.filter(t => t.type === 'Expense').reduce((a, b) => a + (b.amount || 0), 0);
  const netBalance = totalIncome - totalExpense;

  return (
    <div className="min-h-screen bg-slate-950/5 text-slate-800 flex flex-col font-sans selection:bg-emerald-500/20 selection:text-emerald-900">
      
      {/* Navbar */}
      <Navbar
        config={config}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenQuickAdd={(mode) => setActiveTab(mode)}
        totalIncome={totalIncome}
        totalExpense={totalExpense}
        netBalance={netBalance}
      />

      {/* Main Container */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto pb-20 lg:pb-8">
        
        {/* Sidebar */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          transactionCount={transactions.length}
        />

        {/* Content View */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto min-w-0">
          
          {activeTab === 'dashboard' && (
            <DashboardView
              transactions={transactions}
              config={config}
              setActiveTab={setActiveTab}
              onOpenQuickAdd={(mode) => setActiveTab(mode)}
              onSelectTransaction={(tx) => setViewingReceiptTx(tx)}
              setSearchQueryGlobal={setSearchQueryGlobal}
            />
          )}

          {activeTab === 'quick-entry' && (
            <QuickEntryView
              categories={categories}
              wallets={wallets}
              paymentMethods={paymentMethods}
              config={config}
              onAddTransactions={handleAddMultipleTransactions}
              setActiveTab={setActiveTab}
            />
          )}

          {activeTab === 'ocr' && (
            <ReceiptOcrView
              existingTransactions={transactions}
              categories={categories}
              wallets={wallets}
              paymentMethods={paymentMethods}
              config={config}
              onAddTransaction={handleAddSingleTransaction}
              setActiveTab={setActiveTab}
            />
          )}

          {activeTab === 'manual' && (
            <ManualEntryView
              categories={categories}
              wallets={wallets}
              paymentMethods={paymentMethods}
              config={config}
              onAddTransaction={handleAddSingleTransaction}
              setActiveTab={setActiveTab}
            />
          )}

          {activeTab === 'transactions' && (
            <TransactionsView
              transactions={transactions}
              categories={categories}
              wallets={wallets}
              paymentMethods={paymentMethods}
              config={config}
              onEditTransaction={(tx) => setEditingTx(tx)}
              onDeleteTransaction={handleDeleteTransaction}
              onViewReceipt={(tx) => setViewingReceiptTx(tx)}
              initialQuery={searchQueryGlobal}
            />
          )}

          {activeTab === 'master-data' && (
            <MasterDataView
              categories={categories}
              wallets={wallets}
              paymentMethods={paymentMethods}
              onUpdateCategories={setCategories}
              onUpdateWallets={setWallets}
              onUpdatePaymentMethods={setPaymentMethods}
            />
          )}

          {activeTab === 'gas-deploy' && (
            <GasDeploymentView />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              config={config}
              onUpdateConfig={setConfig}
              onResetData={handleResetToSampleData}
              onExportData={handleExportDataJson}
            />
          )}

        </main>

      </div>

      {/* Edit Modal */}
      {editingTx && (
        <EditTransactionModal
          transaction={editingTx}
          categories={categories}
          wallets={wallets}
          paymentMethods={paymentMethods}
          config={config}
          onSave={handleEditTransactionSave}
          onClose={() => setEditingTx(null)}
        />
      )}

      {/* View Receipt Modal */}
      {viewingReceiptTx && (
        <ReceiptModal
          transaction={viewingReceiptTx}
          config={config}
          onClose={() => setViewingReceiptTx(null)}
        />
      )}

    </div>
  );
}
