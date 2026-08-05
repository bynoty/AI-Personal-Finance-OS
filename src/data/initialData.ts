import { MasterCategory, MasterWallet, MasterPaymentMethod, Transaction, AppConfig } from '../types';

export const DEFAULT_CONFIG: AppConfig = {
  currencySymbol: '฿',
  currencyCode: 'THB',
  dateFormat: 'YYYY-MM-DD',
  timezone: 'Asia/Bangkok',
  spreadsheetId: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms',
  driveFolderId: '1_D7_DriveFolder_Receipts_2026',
  lineChannelToken: 'LINE_CHANNEL_ACCESS_TOKEN_PLACEHOLDER',
  hasGeminiKey: false,
};

export const DEFAULT_CATEGORIES: MasterCategory[] = [
  // Expense
  { id: 'cat-exp-1', name: 'Food', type: 'Expense', icon: 'Utensils' },
  { id: 'cat-exp-2', name: 'Transportation', type: 'Expense', icon: 'Car' },
  { id: 'cat-exp-3', name: 'Shopping', type: 'Expense', icon: 'ShoppingBag' },
  { id: 'cat-exp-4', name: 'Utilities', type: 'Expense', icon: 'Zap' },
  { id: 'cat-exp-5', name: 'Health', type: 'Expense', icon: 'HeartPulse' },
  { id: 'cat-exp-6', name: 'Education', type: 'Expense', icon: 'GraduationCap' },
  { id: 'cat-exp-7', name: 'Travel', type: 'Expense', icon: 'Plane' },
  { id: 'cat-exp-8', name: 'Insurance', type: 'Expense', icon: 'ShieldCheck' },
  { id: 'cat-exp-9', name: 'Investment', type: 'Expense', icon: 'TrendingUp' },
  { id: 'cat-exp-10', name: 'Tax', type: 'Expense', icon: 'Receipt' },
  { id: 'cat-exp-11', name: 'Donation', type: 'Expense', icon: 'Gift' },
  { id: 'cat-exp-12', name: 'Others', type: 'Expense', icon: 'MoreHorizontal' },

  // Income
  { id: 'cat-inc-1', name: 'Salary', type: 'Income', icon: 'Briefcase' },
  { id: 'cat-inc-2', name: 'Bonus', type: 'Income', icon: 'Award' },
  { id: 'cat-inc-3', name: 'Interest', type: 'Income', icon: 'Percent' },
  { id: 'cat-inc-4', name: 'Dividend', type: 'Income', icon: 'PieChart' },
  { id: 'cat-inc-5', name: 'Refund', type: 'Income', icon: 'RotateCcw' },
  { id: 'cat-inc-6', name: 'Gift', type: 'Income', icon: 'Gift' },
  { id: 'cat-inc-7', name: 'Other Income', type: 'Income', icon: 'Coins' },
];

export const DEFAULT_WALLETS: MasterWallet[] = [
  { id: 'wal-1', name: 'Cash', icon: 'Banknote' },
  { id: 'wal-2', name: 'Bank Account', icon: 'Building2' },
  { id: 'wal-3', name: 'Credit Card', icon: 'CreditCard' },
  { id: 'wal-4', name: 'PromptPay', icon: 'QrCode' },
  { id: 'wal-5', name: 'E-Wallet', icon: 'Smartphone' },
  { id: 'wal-6', name: 'Custom Wallet', icon: 'Wallet' },
];

export const DEFAULT_PAYMENT_METHODS: MasterPaymentMethod[] = [
  { id: 'pm-1', name: 'Cash', icon: 'Banknote' },
  { id: 'pm-2', name: 'Transfer', icon: 'ArrowRightLeft' },
  { id: 'pm-3', name: 'Credit Card', icon: 'CreditCard' },
  { id: 'pm-4', name: 'Debit Card', icon: 'CreditCard' },
  { id: 'pm-5', name: 'QR Payment', icon: 'QrCode' },
  { id: 'pm-6', name: 'PromptPay', icon: 'QrCode' },
  { id: 'pm-7', name: 'Other', icon: 'MoreHorizontal' },
];

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1001',
    type: 'Income',
    amount: 65000,
    merchant: 'Acme Corporation',
    branch: 'Headquarters',
    category: 'Salary',
    wallet: 'Bank Account',
    paymentMethod: 'Transfer',
    date: '2026-08-01',
    time: '09:00',
    description: 'Monthly Salary August 2026',
    remark: 'Direct deposit',
    source: 'Manual',
    createdAt: new Date('2026-08-01T09:00:00Z').toISOString()
  },
  {
    id: 'tx-1002',
    type: 'Expense',
    amount: 285,
    merchant: 'Starbucks Coffee',
    branch: 'Siam Paragon',
    category: 'Food',
    wallet: 'PromptPay',
    paymentMethod: 'PromptPay',
    date: '2026-08-01',
    time: '10:15',
    description: 'Morning Coffee & Snack',
    subtotal: 285,
    vat: 18.64,
    total: 285,
    items: [
      { item: 'Iced Oatmilk Latte (L)', qty: 1, unitPrice: 185, amount: 185 },
      { item: 'Almond Croissant', qty: 1, unitPrice: 100, amount: 100 }
    ],
    source: 'OCR',
    createdAt: new Date('2026-08-01T10:15:00Z').toISOString()
  },
  {
    id: 'tx-1003',
    type: 'Expense',
    amount: 180,
    merchant: 'Grab Taxi',
    category: 'Transportation',
    wallet: 'Credit Card',
    paymentMethod: 'Credit Card',
    date: '2026-08-01',
    time: '13:45',
    description: 'Taxi ride to client office',
    source: 'QuickEntry',
    createdAt: new Date('2026-08-01T13:45:00Z').toISOString()
  },
  {
    id: 'tx-1004',
    type: 'Expense',
    amount: 1450,
    merchant: 'Gourmet Market',
    branch: 'EmQuartier',
    category: 'Food',
    wallet: 'Credit Card',
    paymentMethod: 'Credit Card',
    date: '2026-08-01',
    time: '18:20',
    description: 'Weekly Grocery Shopping',
    subtotal: 1450,
    discount: 50,
    vat: 91.59,
    total: 1450,
    items: [
      { item: 'Organic Salmon Fillet 300g', qty: 1, unitPrice: 420, amount: 420 },
      { item: 'Japanese Strawberries', qty: 1, unitPrice: 380, amount: 380 },
      { item: 'Fresh Avocado 2pcs', qty: 2, unitPrice: 120, amount: 240 },
      { item: 'Whole Grain Bread', qty: 1, unitPrice: 95, amount: 95 },
      { item: 'Greek Yogurt 500g', qty: 2, unitPrice: 182.5, amount: 365 }
    ],
    source: 'OCR',
    createdAt: new Date('2026-08-01T18:20:00Z').toISOString()
  },
  {
    id: 'tx-1005',
    type: 'Income',
    amount: 3200,
    merchant: 'Vanguard Funds',
    category: 'Dividend',
    wallet: 'Bank Account',
    paymentMethod: 'Transfer',
    date: '2026-08-02',
    time: '08:30',
    description: 'Q2 ETF Dividend Payout',
    source: 'Manual',
    createdAt: new Date('2026-08-02T08:30:00Z').toISOString()
  },
  {
    id: 'tx-1006',
    type: 'Expense',
    amount: 1200,
    merchant: 'Shell Station',
    branch: 'Sukhumvit 71',
    category: 'Transportation',
    wallet: 'Credit Card',
    paymentMethod: 'Credit Card',
    date: '2026-08-02',
    time: '09:45',
    description: 'Gasoline refill V-Power',
    source: 'QuickEntry',
    createdAt: new Date('2026-08-02T09:45:00Z').toISOString()
  },
  {
    id: 'tx-1007',
    type: 'Expense',
    amount: 2400,
    merchant: 'Metropolitan Electricity',
    category: 'Utilities',
    wallet: 'Bank Account',
    paymentMethod: 'PromptPay',
    date: '2026-08-02',
    time: '11:00',
    description: 'Electricity Bill July',
    source: 'Manual',
    createdAt: new Date('2026-08-02T11:00:00Z').toISOString()
  }
];
