export type TransactionType = "income" | "expense";

export interface Transaction {
  id: string;
  date: string;
  amount: number;
  type: TransactionType;
  category: string;
  description: string;
  note?: string;
  accountId?: string; // bank account link if any
  scannedFromReceipt?: boolean;
  importedAt?: string;
}

export interface Budget {
  category: string;
  limit: number;
  spent: number;
  month: string; // YYYY-MM
}

export interface BankAccount {
  id: string;
  bankName: string;
  bankCode: string;
  accountNo: string;
  accountName: string;
  balance: number;
  currency: string;
  autoSyncEnabled: boolean;
  lastSynced?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: "warning" | "info" | "success";
  date: string;
  read: boolean;
}

export interface ReceiptScanResult {
  merchant: string;
  date: string;
  items: Array<{ name: string; quantity: number; price: number }>;
  tax: number;
  totalAmount: number;
  inferredCategory: string;
  isReceipt: boolean;
  confidence: number;
  message?: string;
}

export const CATEGORIES_EXPENSE = [
  "อาหารและเครื่องดื่ม",
  "ช้อปปิ้ง",
  "เดินทาง",
  "บันเทิง",
  "บิลและสาธารณูปโภค",
  "สุขภาพ",
  "อื่นๆ"
];

export const CATEGORIES_INCOME = [
  "เงินเดือน",
  "ธุรกิจส่วนตัว",
  "โบนัส/เงินรางวัล",
  "การลงทุน",
  "อื่นๆ"
];

export const CATEGORY_COLORS: Record<string, string> = {
  "อาหารและเครื่องดื่ม": "#10b981", // Emerald
  "ช้อปปิ้ง": "#f59e0b", // Amber
  "เดินทาง": "#3b82f6", // Blue
  "บันเทิง": "#ec4899", // Pink
  "บิลและสาธารณูปโภค": "#6366f1", // Indigo
  "สุขภาพ": "#ef4444", // Red
  "อื่นๆ": "#64748b", // Slate
  "เงินเดือน": "#10b981",
  "ธุรกิจส่วนตัว": "#8b5cf6", // Purple
  "โบนัส/เงินรางวัล": "#14b8a6", // Teal
  "การลงทุน": "#06b6d4" // Cyan
};
