import { Transaction, Budget, BankAccount, NotificationItem } from "./types";

const TRANSACTIONS_KEY = "satang_ai_transactions";
const BUDGETS_KEY = "satang_ai_budgets";
const ACCOUNTS_KEY = "satang_ai_accounts";
const NOTIFICATIONS_KEY = "satang_ai_notifications";

// Initial seeding data
const DEFAULT_TRANSACTIONS: Transaction[] = [
  {
    id: "tx-1",
    date: "2026-05-22",
    amount: 180,
    type: "expense",
    category: "อาหารและเครื่องดื่ม",
    description: "Starbucks คอฟฟี่สเตชัน",
    note: "กาแฟเช้า สดชื่นกระปรี้กระเปร่า"
  },
  {
    id: "tx-2",
    date: "2026-05-21",
    amount: 4500,
    type: "expense",
    category: "ช้อปปิ้ง",
    description: "รองเท้าวิ่ง Nike ZoomX",
    note: "ซื้อตอนเซลล์ 20% ลดกระหน่ำ"
  },
  {
    id: "tx-3",
    date: "2026-05-20",
    amount: 1850,
    type: "expense",
    category: "บิลและสาธารณูปโภค",
    description: "ค่าไฟฟ้าประจำเดือนเมษายน",
    note: "หักผ่านแอปธนาคารอัตโนมัติ"
  },
  {
    id: "tx-4",
    date: "2026-05-19",
    amount: 790,
    type: "expense",
    category: "อาหารและเครื่องดื่ม",
    description: "ชาบูชิบุฟเฟต์ แฟลตฟอร์ม",
    note: "ฉลองสอบผ่านวิชาการเงิน"
  },
  {
    id: "tx-5",
    date: "2026-05-18",
    amount: 250,
    type: "expense",
    category: "เดินทาง",
    description: "ค่าทางด่วนและ GrabCar",
    note: "เดินทางไปพบลูกค้า"
  },
  {
    id: "tx-6",
    date: "2026-05-15",
    amount: 55000,
    type: "income",
    category: "เงินเดือน",
    description: "เงินเดือนประจําเดือน พฤษภาคม 2026",
    note: "เงินเดือนเต็มจำนวณ มีโบนัสเสริมพิเศษ"
  },
  {
    id: "tx-7",
    date: "2026-05-12",
    amount: 1400,
    type: "income",
    category: "การลงทุน",
    description: "ปันผลกองทุนรวมหุ้นปันผล",
    note: "กองทุนเพื่อการเลี้ยงชีพระดับกลาง"
  },
  {
    id: "tx-8",
    date: "2026-05-10",
    amount: 1200,
    type: "expense",
    category: "สุขภาพ",
    description: "ค่ายาคุมและค่าตรวจสุขภาพประจำปี",
    note: "คลิกนิกหมอสมชาย"
  }
];

const DEFAULT_BUDGETS: Budget[] = [
  { category: "อาหารและเครื่องดื่ม", limit: 8000, spent: 970, month: "2026-05" },
  { category: "ช้อปปิ้ง", limit: 5000, spent: 4500, month: "2026-05" },
  { category: "เดินทาง", limit: 3000, spent: 250, month: "2026-05" },
  { category: "บันเทิง", limit: 2000, spent: 0, month: "2026-05" },
  { category: "บิลและสาธารณูปโภค", limit: 4000, spent: 1850, month: "2026-05" },
  { category: "สุขภาพ", limit: 3000, spent: 1200, month: "2026-05" },
  { category: "อื่นๆ", limit: 2000, spent: 0, month: "2026-05" }
];

const DEFAULT_ACCOUNTS: BankAccount[] = [
  {
    id: "kbank-099",
    bankName: "Kasikorn Bank (KBank)",
    bankCode: "KBANK",
    accountNo: "xxx-x-x2485-x",
    accountName: "นาย สมเจตน์ มั่งมีบุญ",
    balance: 45280.50,
    currency: "THB",
    autoSyncEnabled: true,
    lastSynced: "2026-05-23T11:45:00.000Z"
  },
  {
    id: "scb-123",
    bankName: "Siam Commercial Bank (SCB)",
    bankCode: "SCB",
    accountNo: "xxx-x-x8912-x",
    accountName: "นาย สมเจตน์ มั่งมีบุญ",
    balance: 12500.00,
    currency: "THB",
    autoSyncEnabled: false,
    lastSynced: "2026-05-22T09:30:00.000Z"
  }
];

const DEFAULT_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-1",
    title: "ใกล้เกินงบประมาณแล้ว!",
    message: "งบประมาณหมวด 'ช้อปปิ้ง' ของคุณใช้ไปแล้ว 4,500 THB จากวงเงินเต็ม 5,000 THB (90%)",
    type: "warning",
    date: "2026-05-21T18:00:00.000Z",
    read: false
  },
  {
    id: "notif-2",
    title: "ยินดีต้อนรับสู่ SatangAI",
    message: "คุณทำการติดตั้งระบบกระเป๋าเงินจำลองเรียบร้อย สามารถสแกนใบเสร็จด้วย AI และเชื่อมต่อธนาคารได้ทันที แม้กระทั่งตอนไม่มีเน็ต!",
    type: "success",
    date: "2026-05-23T12:00:00.000Z",
    read: false
  }
];

// Helper to check if localStorage is available
const isLocalStorageAvailable = () => {
  try {
    const test = "__test__";
    localStorage.setItem(test, test);
    localStorage.removeItem(test);
    return true;
  } catch (e) {
    return false;
  }
};

export const db = {
  getTransactions: (): Transaction[] => {
    if (!isLocalStorageAvailable()) return DEFAULT_TRANSACTIONS;
    const value = localStorage.getItem(TRANSACTIONS_KEY);
    if (!value) {
      localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(DEFAULT_TRANSACTIONS));
      return DEFAULT_TRANSACTIONS;
    }
    return JSON.parse(value);
  },

  saveTransactions: (txs: Transaction[]) => {
    if (isLocalStorageAvailable()) {
      localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(txs));
    }
  },

  getBudgets: (month: string = "2026-05"): Budget[] => {
    if (!isLocalStorageAvailable()) return DEFAULT_BUDGETS;
    const value = localStorage.getItem(BUDGETS_KEY);
    if (!value) {
      localStorage.setItem(BUDGETS_KEY, JSON.stringify(DEFAULT_BUDGETS));
      return DEFAULT_BUDGETS;
    }
    const list: Budget[] = JSON.parse(value);
    // Filter by month
    const filtered = list.filter((b) => b.month === month);
    if (filtered.length === 0) {
      // Clone default for new month
      const newMonthBudgets = DEFAULT_BUDGETS.map(b => ({ ...b, month, spent: 0 }));
      const allBudgets = [...list, ...newMonthBudgets];
      localStorage.setItem(BUDGETS_KEY, JSON.stringify(allBudgets));
      return newMonthBudgets;
    }
    return filtered;
  },

  saveBudgets: (budgets: Budget[]) => {
    if (isLocalStorageAvailable()) {
      const stored = localStorage.getItem(BUDGETS_KEY);
      if (!stored) {
        localStorage.setItem(BUDGETS_KEY, JSON.stringify(budgets));
        return;
      }
      const all: Budget[] = JSON.parse(stored);
      // Merging updated budgets back to appropriate month
      budgets.forEach((update) => {
        const index = all.findIndex((item) => item.category === update.category && item.month === update.month);
        if (index > -1) {
          all[index] = update;
        } else {
          all.push(update);
        }
      });
      localStorage.setItem(BUDGETS_KEY, JSON.stringify(all));
    }
  },

  getAccounts: (): BankAccount[] => {
    if (!isLocalStorageAvailable()) return DEFAULT_ACCOUNTS;
    const value = localStorage.getItem(ACCOUNTS_KEY);
    if (!value) {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(DEFAULT_ACCOUNTS));
      return DEFAULT_ACCOUNTS;
    }
    return JSON.parse(value);
  },

  saveAccounts: (accs: BankAccount[]) => {
    if (isLocalStorageAvailable()) {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accs));
    }
  },

  getNotifications: (): NotificationItem[] => {
    if (!isLocalStorageAvailable()) return DEFAULT_NOTIFICATIONS;
    const value = localStorage.getItem(NOTIFICATIONS_KEY);
    if (!value) {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(DEFAULT_NOTIFICATIONS));
      return DEFAULT_NOTIFICATIONS;
    }
    return JSON.parse(value);
  },

  saveNotifications: (notifs: NotificationItem[]) => {
    if (isLocalStorageAvailable()) {
      localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifs));
    }
  }
};
