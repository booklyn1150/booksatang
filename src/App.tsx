import { useState, useEffect, useMemo } from "react";
import {
  Transaction,
  Budget,
  BankAccount,
  NotificationItem,
  ReceiptScanResult,
  CATEGORIES_EXPENSE
} from "./types";
import { db } from "./db";
import {
  LayoutDashboard,
  Receipt,
  PiggyBank,
  Landmark,
  Bell,
  Wifi,
  WifiOff,
  Sparkles,
  Smartphone,
  X,
  CreditCard,
  TrendingDown,
  TrendingUp,
  LineChart,
  HelpCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Sub-components
import FinanceCharts from "./components/FinanceCharts";
import BudgetTracker from "./components/BudgetTracker";
import TransactionForm from "./components/TransactionForm";
import TransactionHistory from "./components/TransactionHistory";
import ReceiptScanner from "./components/ReceiptScanner";
import BankConnector from "./components/BankConnector";

export default function App() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "scanner" | "budget" | "bank">("dashboard");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  
  // Simulated offline network flag
  const [isOffline, setIsOffline] = useState<boolean>(false);
  const [activeAlert, setActiveAlert] = useState<{ title: string; message: string } | null>(null);

  // Load datasets initially
  useEffect(() => {
    const txList = db.getTransactions();
    const budList = db.getBudgets("2026-05");
    const accList = db.getAccounts();
    const notifList = db.getNotifications();

    setTransactions(txList);
    setBudgets(budList);
    setAccounts(accList);
    setNotifications(notifList);
  }, []);

  // Sync state back to local DB and recalculate budgets spent automatically
  const recalculateAndSave = (updatedTxs: Transaction[], updatedBuds: Budget[], updatedAccs: BankAccount[], updatedNotifs: NotificationItem[]) => {
    // 1. Recalculate spending per expense category
    const expenseTotals: Record<string, number> = {};
    updatedTxs
      .filter((tx) => tx.type === "expense")
      .forEach((tx) => {
        expenseTotals[tx.category] = (expenseTotals[tx.category] || 0) + tx.amount;
      });

    // 2. Map totals onto current budgets
    const processedBuds = updatedBuds.map((b) => {
      const spent = expenseTotals[b.category] || 0;
      
      // Proactive Check: if exceeded during this action, create a notification alert
      if (spent > b.limit && b.spent <= b.limit) {
        const id = `notif-auto-${Date.now()}`;
        const newNotif: NotificationItem = {
          id,
          title: `🚫 งบประมาณหมวด '${b.category}' เกินวงเงินแล้ว!`,
          message: `ยอดใช้จ่ายของหมวดนี้อยู่ที่ ฿${spent.toLocaleString()} เกินขีดจำกัดที่คุณตั้งไว้ ฿${b.limit.toLocaleString()}`,
          type: "warning",
          date: new Date().toISOString(),
          read: false
        };
        updatedNotifs = [newNotif, ...updatedNotifs];
        setActiveAlert({
          title: "แจ้งเตือนเกินงบประมาณ (Budget Exceeded Alert)",
          message: `ยอดใช้จ่ายหมวด ${b.category} เท่ากับ ฿${spent.toLocaleString()} (ขีดจำกัด ฿${b.limit.toLocaleString()})`
        });
      }
      
      return {
        ...b,
        spent
      };
    });

    setTransactions(updatedTxs);
    setBudgets(processedBuds);
    setAccounts(updatedAccs);
    setNotifications(updatedNotifs);

    db.saveTransactions(updatedTxs);
    db.saveBudgets(processedBuds);
    db.saveAccounts(updatedAccs);
    db.saveNotifications(updatedNotifs);
  };

  // 1. Action: Add custom transaction manually
  const handleAddTransaction = (newTx: Omit<Transaction, "id">) => {
    const added: Transaction = {
      ...newTx,
      id: `tx-${Date.now()}`
    };
    const updatedTxs = [added, ...transactions];
    recalculateAndSave(updatedTxs, budgets, accounts, notifications);
  };

  // 2. Action: Delete transaction
  const handleDeleteTransaction = (id: string) => {
    const updatedTxs = transactions.filter((tx) => tx.id !== id);
    recalculateAndSave(updatedTxs, budgets, accounts, notifications);
  };

  // 3. Action: Update Budget target
  const handleUpdateBudget = (category: string, newLimit: number) => {
    const updatedBuds = budgets.map((b) => {
      if (b.category === category) {
        return { ...b, limit: newLimit };
      }
      return b;
    });
    recalculateAndSave(transactions, updatedBuds, accounts, notifications);
  };

  // 4. Action: Save Scanned Receipt results
  const handleScanComplete = (scanned: ReceiptScanResult) => {
    // Scaffold transaction entry based on scan
    const added: Transaction = {
      id: `tx-scanned-${Date.now()}`,
      date: scanned.date || new Date().toISOString().split("T")[0],
      amount: scanned.totalAmount || 0,
      type: "expense",
      category: scanned.inferredCategory || CATEGORIES_EXPENSE[0],
      description: scanned.merchant || "ใบเสร็จถอดรหัส AI",
      note: `สแกนสิป/ใบเสร็จ ผ่าน Gemini AI (Confidence: ${Math.round(scanned.confidence * 100)}%) ${scanned.message || ""}`,
      scannedFromReceipt: true
    };

    const updatedTxs = [added, ...transactions];
    
    // Create direct log notification too
    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}`,
      title: "📌 สำเร็จ: บันทึกใบเสร็จด้วย AI",
      message: `นำเข้ายอด ฿${scanned.totalAmount.toLocaleString()} ร้าน '${scanned.merchant}' หมวดหมู่ ${scanned.inferredCategory} เรียบร้อย`,
      type: "success",
      date: new Date().toISOString(),
      read: false
    };

    recalculateAndSave(updatedTxs, budgets, accounts, [newNotif, ...notifications]);
    setActiveTab("dashboard");
  };

  // 5. Action: Sync connected bank account transactions
  const handleSyncAccount = (accountId: string, updatedBalance: number, newTransactions: Transaction[]) => {
    // Map account balances with current
    const updatedAccounts = accounts.map((ac) => {
      if (ac.id === accountId) {
        return {
          ...ac,
          balance: updatedBalance,
          lastSynced: new Date().toISOString()
        };
      }
      return ac;
    });

    // Merge transactions (prevent duplicating id checks)
    const filteredNew = newTransactions.map((tx) => ({
      ...tx,
      id: `${tx.id}-${Date.now()}` // guarantee unique keys on client
    }));

    const updatedTxs = [...filteredNew, ...transactions];
    
    // Push synced notifications
    const newNotif: NotificationItem = {
      id: `notif-sync-${Date.now()}`,
      title: "🏦 ธนาคารอัพเดตยอดแล้ว",
      message: `บัญชีเลขที่ ${accountId} ซิงก์ดึงข้อมูลสำเร็จและอัปเดตยอดคงเหลือล่าสุด`,
      type: "info",
      date: new Date().toISOString(),
      read: false
    };

    recalculateAndSave(updatedTxs, budgets, updatedAccounts, [newNotif, ...notifications]);
  };

  // 6. Action: Dismiss/mark read notification
  const handleMarkNotificationsRead = () => {
    const updated = notifications.map((n) => ({ ...n, read: true }));
    setNotifications(updated);
    db.saveNotifications(updated);
  };

  // 7. Clear specific warning toast
  const handleDismissAlert = () => {
    setActiveAlert(null);
  };

  // Compute stats totals
  const stats = useMemo(() => {
    let income = 0;
    let expense = 0;
    transactions.forEach((tx) => {
      if (tx.type === "income") income += tx.amount;
      else expense += tx.amount;
    });
    const savings = income - expense;
    const savingsRate = income > 0 ? Math.round((savings / income) * 100) : 0;
    const currentTotalBalance = accounts.reduce((sum, ac) => sum + ac.balance, 0);

    return {
      income,
      expense,
      savings,
      savingsRate: Math.max(0, savingsRate),
      currentTotalBalance
    };
  }, [transactions, accounts]);

  const unreadNotifCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col font-sans select-none pb-12">
      
      {/* ⚠️ Top Alert Banner for exceded budgets */}
      <AnimatePresence>
        {activeAlert && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="fixed top-4 left-4 right-4 z-50 max-w-lg mx-auto bg-rose-600 text-white p-4 rounded-xl shadow-2xl border border-rose-500 flex items-start gap-3"
          >
            <div className="text-xl">🚨</div>
            <div className="flex-1">
              <h4 className="font-bold text-xs">{activeAlert.title}</h4>
              <p className="text-[10px] text-rose-100 mt-1">{activeAlert.message}</p>
            </div>
            <button
              onClick={handleDismissAlert}
              className="p-1 rounded bg-rose-700/50 hover:bg-rose-700 text-white cursor-pointer"
            >
              <X size={12} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Application Bar Nav */}
      <header className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-slate-100 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo Brand Title */}
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
              <Sparkles size={20} className="fill-white/20 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold text-slate-800 tracking-tight font-display">
                  SatangAI
                </span>
                <span className="text-[8px] bg-emerald-50 text-emerald-600 font-bold px-1.5 py-0.25 rounded-md border border-emerald-100">
                  v1.2-beta
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-medium block">
                ระบบจัดการรายรับรายจ่ายสแกนสลิปอัจฉริยะ
              </span>
            </div>
          </div>

          {/* Network Sync toggle button (Simulated Offline/Online Mode) */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsOffline(!isOffline)}
              title={isOffline ? "เปิดรับการเชื่อมต่ออินเตอร์เน็ต" : "สลับเป็นโหมดออฟไลน์ไร้กังวล"}
              className={`p-1.5 sm:px-3 sm:py-1.5 rounded-full flex items-center gap-1.5 text-[10px] font-semibold transition-all cursor-pointer ${
                isOffline
                  ? "bg-amber-100 text-amber-800 hover:bg-amber-150 animate-pulse"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {isOffline ? (
                <>
                  <WifiOff size={11} className="text-amber-600" />
                  <span className="hidden sm:inline">โหมดออฟไลน์ (ทำงานในเครื่อง)</span>
                </>
              ) : (
                <>
                  <Wifi size={11} className="text-emerald-500" />
                  <span className="hidden sm:inline">ออนไลน์ (ซิงก์คลาวด์ภายนอก)</span>
                </>
              )}
            </button>

            {/* Notification area indicator */}
            <div className="relative group">
              <button
                onClick={handleMarkNotificationsRead}
                className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 cursor-pointer transition-colors"
                title="ล้างการแจ้งเตือน"
              >
                <Bell size={15} />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 rounded-full text-[8px] text-white flex items-center justify-center font-bold">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {/* Notification drop menu container on hover */}
              <div className="absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-100 p-4 opacity-0 scale-95 pointer-events-none group-focus-within:opacity-100 group-focus-within:scale-100 group-focus-within:pointer-events-auto group-hover:opacity-100 group-hover:scale-100 group-hover:pointer-events-auto transition-all z-4xl">
                <div className="flex justify-between items-center mb-3">
                  <h4 className="text-xs font-bold text-slate-800">🔔 การแจ้งเตือนด่วน</h4>
                  <span className="text-[9px] text-slate-400 font-medium">ทำเครื่องหมายอ่านแล้ว</span>
                </div>
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={`p-2 rounded-lg border text-[10px] leading-relaxed transition-all ${
                        n.read ? "bg-slate-50/50 border-slate-100/50 opacity-60" : "bg-emerald-50/20 border-emerald-50"
                      }`}
                    >
                      <div className="font-bold text-slate-700 flex justify-between">
                        <span>{n.title}</span>
                        {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />}
                      </div>
                      <p className="text-slate-500 mt-1">{n.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

        </div>
      </header>

      {/* Primary Container Wrap */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-6">
        
        {/* Mobile-friendly Offline banner summary if chosen */}
        {isOffline && (
          <div className="mb-6 bg-amber-500 text-slate-950 p-3 rounded-2xl flex items-center justify-between shadow-xs border border-amber-600/20">
            <div className="flex items-center gap-2">
              <span className="text-sm">📵</span>
              <p className="text-xs font-semibold">
                เปิดโหมดช่วยเหลือแบบออฟไลน์เรียบร้อย: ทุกธุรกรรมของคุณจะถูกเก็บบน PWA Local Database ทันทีโดยไม่ต้องต่ออินเทอร์เน็ต!
              </p>
            </div>
            <button
              onClick={() => setIsOffline(false)}
              className="text-[10px] bg-slate-950 text-white hover:bg-slate-900 px-2.5 py-1 rounded-lg font-bold shrink-0 shadow-sm"
            >
              เปิดโหมดเชื่อมต่อ
            </button>
          </div>
        )}

        {/* 💵 Highlights Summary Cards Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          
          {/* Card 1: Balance */}
          <div className="bg-white p-4 rounded-2xl border border-slate-150/60 shadow-xs flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                ยอดบัญชีรวม (Total Asset)
              </span>
              <div className="text-base sm:text-xl font-bold text-slate-800 font-mono mt-1.5">
                ฿{stats.currentTotalBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>
            <div className="mt-3 text-[10px] text-slate-400 flex items-center gap-1">
              <Landmark size={11} /> 2 บัญชีธนาคารซิงก์ด่วน
            </div>
          </div>

          {/* Card 2: Income */}
          <div className="bg-white p-4 rounded-2xl border border-slate-150/60 shadow-xs flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                รายรับเดือนนี้ (Income)
              </span>
              <div className="text-base sm:text-lg font-bold text-emerald-600 font-mono mt-1.5 flex items-baseline gap-1">
                <TrendingUp size={13} />
                ฿{stats.income.toLocaleString()}
              </div>
            </div>
            <div className="mt-3 text-[10px] text-slate-400">
              นับรวมจากช่องทางหลักทั้งหมด
            </div>
          </div>

          {/* Card 3: Expense */}
          <div className="bg-white p-4 rounded-2xl border border-slate-150/60 shadow-xs flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-404 uppercase tracking-wider block">
                รายจ่ายเดือนนี้ (Expenses)
              </span>
              <div className="text-base sm:text-lg font-bold text-rose-500 font-mono mt-1.5 flex items-baseline gap-1">
                <TrendingDown size={13} />
                ฿{stats.expense.toLocaleString()}
              </div>
            </div>
            <div className="mt-3 text-[10px] text-slate-400">
              ควบคุมด้วย KPI วงเงินงบประมาณ
            </div>
          </div>

          {/* Card 4: Savings Ratio */}
          <div className="bg-white p-4 rounded-2xl border border-slate-150/60 shadow-xs flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-bold text-slate-404 uppercase tracking-wider block">
                สัดส่วนออมเงิน (Savings Ratio)
              </span>
              <div className="text-base sm:text-lg font-bold text-indigo-500 font-mono mt-1.5 flex items-baseline gap-1">
                <LineChart size={13} />
                {stats.savingsRate}%
              </div>
            </div>
            <div className="mt-3 text-[10px] text-slate-400">
              ออมสุทธิ: ฿{stats.savings.toLocaleString()}
            </div>
          </div>

        </div>

        {/* 📋 Section Navigation Tabs */}
        <div className="flex border-b border-slate-200 mb-6 gap-2 sm:gap-4 overflow-x-auto min-w-full pb-1">
          <button
            onClick={() => setActiveTab("dashboard")}
            className={`py-2 px-3 sm:px-4 text-xs font-semibold border-b-2 flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              activeTab === "dashboard"
                ? "border-emerald-500 text-emerald-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <LayoutDashboard size={14} /> แดชบอร์ดสรุปผลกระเงินสด (Dashboard)
          </button>
          
          <button
            onClick={() => setActiveTab("scanner")}
            className={`py-2 px-3 sm:px-4 text-xs font-semibold border-b-2 flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              activeTab === "scanner"
                ? "border-emerald-500 text-emerald-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Receipt size={14} /> สแกนบิลใบเสร็จด่วนด้วย AI (Receipt AI Scanner)
          </button>

          <button
            onClick={() => setActiveTab("budget")}
            className={`py-2 px-3 sm:px-4 text-xs font-semibold border-b-2 flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              activeTab === "budget"
                ? "border-emerald-500 text-emerald-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <PiggyBank size={14} /> วิกฤตและควบคุมงบประมาณ (Budget Limits)
          </button>

          <button
            onClick={() => setActiveTab("bank")}
            className={`py-2 px-3 sm:px-4 text-xs font-semibold border-b-2 flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              activeTab === "bank"
                ? "border-emerald-500 text-emerald-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Landmark size={14} /> เชื่อมต่อบัญชีธนาคาร (Bank Connect)
          </button>
        </div>

        {/* 🚀 Dynamic Module Tab Content Switches */}
        <div>
          {activeTab === "dashboard" && (
            <div className="space-y-6">
              {/* Top Chart row */}
              <FinanceCharts transactions={transactions} />

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Left side column: transaction entry form */}
                <div className="lg:col-span-1">
                  <TransactionForm onAddTransaction={handleAddTransaction} />
                </div>

                {/* Right side column: history list */}
                <div className="lg:col-span-2">
                  <TransactionHistory
                    transactions={transactions}
                    onDeleteTransaction={handleDeleteTransaction}
                  />
                </div>

              </div>
            </div>
          )}

          {activeTab === "scanner" && (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              
              {/* Primary file scanner container */}
              <div className="xl:col-span-2">
                <ReceiptScanner onScanComplete={handleScanComplete} />
              </div>

              {/* Informative side panel layout */}
              <div className="xl:col-span-1 bg-white p-5 rounded-2xl border border-slate-100 flex flex-col justify-between h-full">
                <div>
                  <h4 className="text-sm font-bold text-slate-800 flex items-center gap-1">
                    🟢 ประโยชน์การสแกนด้วย Gemini AI
                  </h4>
                  <ul className="text-xs text-slate-500 space-y-3 mt-4 leading-relaxed list-disc list-inside">
                    <li>ประหยัดเวลาด้วยระบบคัดกรองข้อมูลร้านค้า ไม่ต้องคลิกกรอกทีละช่อง</li>
                    <li>สแกนรายการสินค้าเดี่ยว (Line items) พร้อมคิดแยกราคา และแวตภาษีจริง</li>
                    <li>รองรับสลิปโอนเงินมาตรฐานธนาคารไทย (K-EASY, SCB, Krungsri) ดึงตัวตนผู้ออกสลิป และยอดแบบสมบูรณ์</li>
                    <li>แมปเข้าหมวดหมู่โดยอัตโนมัติ ด้วยระบบวิเคราะห์ภาษาระดับลึก</li>
                  </ul>
                </div>
                <div className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl mt-6 text-[10px] text-slate-500 flex items-start gap-2">
                  <span className="text-sm">💡</span>
                  <div>
                    <strong>เคล็ดลับ:</strong> วิ่งถ่ายภาพใบเสร็จให้มีแสงเพียงพอเพื่อให้ AI วิเคราะห์ตัวอักษรอ่านยากได้อย่างชัดเจนและแม่นยำสูงสุด
                  </div>
                </div>
              </div>

            </div>
          )}

          {activeTab === "budget" && (
            <div className="space-y-6">
              <BudgetTracker budgets={budgets} onUpdateBudget={handleUpdateBudget} />
            </div>
          )}

          {activeTab === "bank" && (
            <div className="space-y-6">
              <BankConnector accounts={accounts} onSyncAccount={handleSyncAccount} />
            </div>
          )}
        </div>

      </main>
    </div>
  );
}
