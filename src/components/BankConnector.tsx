import { useState } from "react";
import { BankAccount, Transaction } from "../types";
import { Link2, Unlink, RefreshCw, Smartphone, CreditCard, ChevronRight, Check, CheckCircle } from "lucide-react";

interface BankConnectorProps {
  accounts: BankAccount[];
  onSyncAccount: (id: string, updatedBalance: number, newTransactions: Transaction[]) => void;
}

export default function BankConnector({ accounts, onSyncAccount }: BankConnectorProps) {
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [syncedAccountSuccess, setSyncedAccountSuccess] = useState<string | null>(null);

  const handleSync = async (account: BankAccount) => {
    setSyncingId(account.id);
    setSyncedAccountSuccess(null);

    try {
      const res = await fetch(`/api/bank/sync/${account.id}`, {
        method: "POST"
      });
      const data = await res.json();

      if (data.success) {
        // Trigger parent state updates
        onSyncAccount(account.id, data.updatedBalance, data.syncedTransactions);
        setSyncedAccountSuccess(account.id);
        
        // Clear message after 3 seconds
        setTimeout(() => {
          setSyncedAccountSuccess(null);
        }, 3500);
      }
    } catch (err) {
      console.error("Failed to Sync Bank Account:", err);
    } finally {
      setSyncingId(null);
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-base font-bold text-slate-800 flex items-center gap-1.5">
            🏦 เชื่อมโยงบัญชีธนาคาร (Open Banking API)
          </h3>
          <span className="text-[9px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 font-bold uppercase">
            เชื่อมต่อตรง K-API / SCB-API
          </span>
        </div>
        <p className="text-xs text-slate-500 mb-5">
          เชื่อมโยงบัญชีธนาคารเพื่อดึงข้อมูลสลิปและสเตทเมนท์ธนาคารเข้ามาอัปเดตให้อัตโนมัติเป็นปัจจุบันตลอดเวลา
        </p>

        {/* Bank accounts listed */}
        <div className="space-y-4">
          {accounts.map((ac) => {
            const isSyncing = syncingId === ac.id;
            const isSuccess = syncedAccountSuccess === ac.id;

            // Bank Specific Badging/Coloring
            const isKBank = ac.bankCode === "KBANK";
            const bankPrimaryColor = isKBank ? "bg-emerald-600 text-white" : "bg-purple-600 text-white";
            const bankBgLight = isKBank ? "bg-emerald-50/40 border-emerald-100" : "bg-purple-50/40 border-purple-100";

            return (
              <div
                key={ac.id}
                className={`p-4 border rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-all ${bankBgLight}`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 shadow-xs ${bankPrimaryColor}`}>
                    {ac.bankCode}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 flex items-center gap-2">
                      {ac.bankName}
                      <span className="text-[8px] bg-slate-100 font-mono text-slate-500 font-medium px-1.5 py-0.25 rounded-md">
                        {ac.accountNo}
                      </span>
                    </h4>
                    <span className="text-[10px] text-slate-500 block mt-0.5">
                      เจ้าของบัญชี: {ac.accountName}
                    </span>
                    {ac.lastSynced && (
                      <span className="text-[9px] text-slate-400 block mt-0.5 font-mono">
                        อัปเดตล่าสุด: {new Date(ac.lastSynced).toLocaleString("th-TH")}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex sm:flex-col items-end justify-between w-full sm:w-auto shrink-0 border-t sm:border-0 border-dashed border-slate-200/60 pt-3 sm:pt-0">
                  <div className="text-right">
                    <span className="text-[9px] text-slate-400 font-medium font-sans">ยอดเงินคงเหลือปัจจุบัน</span>
                    <div className="text-sm font-mono font-bold text-slate-800">
                      ฿{ac.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 mt-2">
                    {/* Sync button with premium transitions */}
                    <button
                      onClick={() => handleSync(ac)}
                      disabled={isSyncing}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                        isSuccess
                          ? "bg-emerald-500 text-white"
                          : isSyncing
                          ? "bg-slate-100 text-slate-400"
                          : "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200"
                      }`}
                    >
                      {isSuccess ? (
                        <>
                          <CheckCircle size={10} className="animate-bounce" /> ซิงก์เรียบร้อย
                        </>
                      ) : isSyncing ? (
                        <>
                          <RefreshCw size={10} className="animate-spin" /> กำลังซิงก์ดึงสลิป...
                        </>
                      ) : (
                        <>
                          <RefreshCw size={10} /> รีเฟรชยอด / ดึงข้อมูล
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Synchronized Notice Toast */}
      {syncedAccountSuccess && (
        <div className="mt-4 p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-800 flex items-center gap-2 animate-bounce">
          <CheckCircle size={15} className="text-emerald-500 shrink-0" />
          <div>ดึงใบเสนอธุรกรรมล่ารวม 2 รายการ และปรับปรุงยอดเงินเสร็จสิ้น!</div>
        </div>
      )}
    </div>
  );
}
