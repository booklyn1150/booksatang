import React, { useState } from "react";
import { Transaction, CATEGORIES_EXPENSE, CATEGORIES_INCOME, TransactionType } from "../types";
import { PlusCircle, ShoppingBag, ArrowUpRight, ArrowDownLeft } from "lucide-react";

interface TransactionFormProps {
  onAddTransaction: (tx: Omit<Transaction, "id">) => void;
}

export default function TransactionForm({ onAddTransaction }: TransactionFormProps) {
  const [type, setType] = useState<TransactionType>("expense");
  const [amount, setAmount] = useState<string>("");
  const [category, setCategory] = useState<string>(CATEGORIES_EXPENSE[0]);
  const [description, setDescription] = useState<string>("");
  const [date, setDate] = useState<string>(new Date().toISOString().split("T")[0]);
  const [note, setNote] = useState<string>("");

  const handleTypeChange = (newType: TransactionType) => {
    setType(newType);
    setCategory(newType === "expense" ? CATEGORIES_EXPENSE[0] : CATEGORIES_INCOME[0]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) return;
    if (!description.trim()) return;

    onAddTransaction({
      date,
      amount: parsedAmount,
      type,
      category,
      description: description.trim(),
      note: note.trim() || undefined
    });

    // Reset some values
    setAmount("");
    setDescription("");
    setNote("");
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-full flex flex-col justify-between">
      <div>
        <h3 className="text-base font-semibold text-slate-800 flex items-center gap-2 mb-1">
          <PlusCircle size={18} className="text-emerald-500" /> จดบันทึกและจัดการด้วยตนเอง
        </h3>
        <p className="text-xs text-slate-500 mb-5">
          พิมพ์และป้อนข้อมูลรายรับหรือรายจ่ายแบบเร่งด่วน โดยไม่ต้องใช้โมเดล OCR
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type Selector Tabs */}
          <div className="grid grid-cols-2 gap-2 bg-slate-50 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => handleTypeChange("expense")}
              className={`py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition-all ${
                type === "expense"
                  ? "bg-rose-500 text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <ArrowDownLeft size={14} /> รายจ่าย (Expense)
            </button>
            <button
              type="button"
              onClick={() => handleTypeChange("income")}
              className={`py-2 text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition-all ${
                type === "income"
                  ? "bg-emerald-500 text-white shadow-sm"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <ArrowUpRight size={14} /> รายรับ (Income)
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Amount */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                จำนวนเงิน (THB) <span className="text-rose-500">*</span>
              </label>
              <input
                type="number"
                step="any"
                required
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-emerald-500 font-mono"
              />
            </div>

            {/* Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                วันที่ทำรายการ <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-emerald-500 font-mono"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              คำอธิบายรายการ / ชื่อร้านค้า <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. ข้าวกะเพราหมูกรอบ, ซ่อมรถยนต์, เงินเดือน"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Category selection */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">หมวดหมู่ทางการเงิน</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white outline-emerald-500 font-medium text-slate-700"
              >
                {type === "expense"
                  ? CATEGORIES_EXPENSE.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))
                  : CATEGORIES_INCOME.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
              </select>
            </div>

            {/* Notes */}
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">บันทึกช่วยจำ (ไม่บังคับ)</label>
              <input
                type="text"
                placeholder="e.g. กินกับที่บ้าน, ผ่อนบัตร"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl outline-emerald-500"
              />
            </div>
          </div>

          <button
            type="submit"
            className={`w-full py-2.5 rounded-xl text-white font-medium text-xs flex items-center justify-center gap-2 cursor-pointer transition-all ${
              type === "expense"
                ? "bg-rose-500 hover:bg-rose-600 hover:shadow-md active:scale-98"
                : "bg-emerald-500 hover:bg-emerald-600 hover:shadow-md active:scale-98"
            }`}
          >
            <PlusCircle size={15} /> บันทึกรายการลงกระเป๋าเงิน
          </button>
        </form>
      </div>
    </div>
  );
}
