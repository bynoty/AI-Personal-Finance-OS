export type TransactionType = 'Income' | 'Expense';

export type TransactionSource = 'OCR' | 'Manual' | 'QuickEntry';

export interface ReceiptItem {
  item: string;
  qty: number;
  unitPrice: number;
  amount: number;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  merchant: string;
  branch?: string;
  category: string;
  wallet: string;
  paymentMethod: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:MM
  description?: string;
  remark?: string;
  items?: ReceiptItem[];
  subtotal?: number;
  discount?: number;
  vat?: number;
  total?: number;
  attachmentUrl?: string; // Base64 image or preview URL
  source: TransactionSource;
  createdAt: string;
}

export interface MasterCategory {
  id: string;
  name: string;
  type: TransactionType;
  icon?: string;
  disabled?: boolean;
}

export interface MasterWallet {
  id: string;
  name: string;
  icon?: string;
  disabled?: boolean;
}

export interface MasterPaymentMethod {
  id: string;
  name: string;
  icon?: string;
  disabled?: boolean;
}

export interface AppConfig {
  currencySymbol: string;
  currencyCode: string;
  dateFormat: string;
  timezone: string;
  spreadsheetId: string;
  driveFolderId: string;
  lineChannelToken: string;
  hasGeminiKey: boolean;
}

export interface FilterState {
  searchQuery: string;
  category: string;
  wallet: string;
  paymentMethod: string;
  type: string; // 'All' | 'Income' | 'Expense'
  dateFrom: string;
  dateTo: string;
  minAmount: string;
  maxAmount: string;
}
