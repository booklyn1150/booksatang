import { useState, useMemo } from "react";
import { Transaction, CATEGORY_COLORS } from "../types";
import { Search, Trash2, Calendar, FileText, ArrowUpRight, ArrowDownLeft, SlidersHorizontal, Eye } from "lucide-react";

interface TransactionHistoryProps {
  transactions: Transaction[];
  onDeleteTransaction: (id: string) => void;
}

export default function TransactionHistory({ transactions, onDeleteTransaction }: TransactionHistoryProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState<"all" | "income" | "expense">("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Derive unique categories present in the active list
  const uniqueCategories = useMemo(() => {
    const set = new Set(transactions.map((tx) => tx.category));
    return Array.from(set);
  }, [transactions]);

  // Filters & searches transactions dynamically
  const filteredTransactions = useMemo(() => {
    let result = [...transactions];

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter(
        (tx) =>
          tx.description.toLowerCase().includes(q) ||
          (tx.note && tx.note.toLowerCase().includes(q)) ||
          tx.category.toLowerCase().includes(q)
      );
    }

    if (selectedType !== "all") {
      result = result.filter((tx) => tx.type === selectedType);
    }

    if (selectedCategory !== "all") {
      result = result.filter((tx) => tx.category === selectedCategory);
    }

    // Sort by date newest first, then ID descending
    return result.sort((a, b) => {
      const dateDiff = new Date(b.date).getTime() - new Date(a.date).getTime();
      if (dateDiff !== 0) return dateDiff;
      return b.id.localeCompare(a.id);
    });
  }, [transactions, searchTerm, selectedType, selectedCategory]);

  // Paginated data block
  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage) || 1;
  const paginatedTransactions = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredTransactions.slice(start, start + itemsPerPage);
  }, [filteredTransactions, currentPage]);

  const handlePageChange = (p: number) => {
    if (p >= 1 && p <= totalPages) {
      setCurrentPage(p);
    }
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between h-full">
      {/* Search and filter controls */}
      <div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-base font-semibold text-slate-800">📋 รายการเดินบัญชีทั้งหมด</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              ค้นหา กรอง และเรียกดูประวัติเงินฝาก/ถอน/โอนเงิน สรุปรวมรายรายการ ({filteredTransactions.length} รายการ)
            </p>
          </div>
        </div>

        {/* Filters Panel */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-4">
          <div className="relative col-span-1 sm:col-span-2">
            <span className="absolute inset-y-0 left-3 flex items-center text-slate-400">
              <Search size={14} />
            </span>
            <input
              type="text"
              placeholder="ค้นหารายการ คำอธิบาย บันทึก หมวดหมู่..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 outline-emerald-500"
            />
          </div>

          <div>
            <select
              value={selectedType}
              onChange={(e) => {
                setSelectedType(e.target.value as any);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 outline-emerald-500 font-medium text-slate-600"
            >
              <option value="all">ทั้งหมด (รายรับ/รายจ่าย)</option>
              <option value="income">รายรับเท่านั้น (Income)</option>
              <option value="expense">รายจ่ายเท่านั้น (Expense)</option>
            </select>
          </div>

          <div>
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl bg-slate-50/50 outline-emerald-500 font-medium text-slate-600"
            >
              <option value="all">หมวดหมู่ทั้งหมด</option>
              {uniqueCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* History Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 font-medium bg-slate-50/30">
                <th className="py-2.5 px-3">ประเภท</th>
                <th className="py-2.5 px-3">คำอธิบาย/ร้านค้า</th>
                <th className="py-2.5 px-3">หมวดหมู่</th>
                <th className="py-2.5 px-3">วันที่</th>
                <th className="py-2.5 px-3 text-right">จำนวนเงิน</th>
                <th className="py-2.5 px-3 text-center">การจัดการ</th>
              </tr>
            </thead>
            <tbody>
              {paginatedTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 font-medium">
                    ไม่พบรายการเดินบัญชีตรงตามเงื่อนไขที่ค้นหา
                  </td>
                </tr>
              ) : (
                paginatedTransactions.map((tx) => {
                  const isExpense = tx.type === "expense";
                  return (
                    <tr
                      key={tx.id}
                      className="border-b border-slate-50 hover:bg-slate-50/80 transition-colors group align-middle"
                    >
                      {/* Icon type */}
                      <td className="py-2.5 px-3">
                        <span
                          className={`inline-flex p-1.5 rounded-lg ${
                            isExpense ? "bg-rose-50 text-rose-500" : "bg-emerald-50 text-emerald-500"
                          }`}
                        >
                          {isExpense ? <ArrowDownLeft size={14} /> : <ArrowUpRight size={14} />}
                        </span>
                      </td>

                      {/* Description + Notes + Badges */}
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-700">{tx.description}</div>
                        {tx.note && <div className="text-[10px] text-slate-400 mt-0.5">{tx.note}</div>}
                        {tx.scannedFromReceipt && (
                          <span className="inline-flex items-center gap-0.5 text-[8px] px-1 py-0.25 bg-amber-50 text-amber-600 font-semibold rounded mt-1">
                            🤖 สแกนสลิปด้วย AI
                          </span>
                        )}
                        {tx.accountId && (
                          <span className="inline-flex items-center gap-0.5 text-[8px] px-1 py-0.25 bg-blue-50 text-blue-600 font-semibold rounded mt-1 ml-1">
                            🏦 ธนาคารซิงก์
                          </span>
                        )}
                      </td>

                      {/* Category Label */}
                      <td className="py-2.5 px-3">
                        <span
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-medium"
                          style={{
                            backgroundColor: `${CATEGORY_COLORS[tx.category] || "#64748b"}15`,
                            color: CATEGORY_COLORS[tx.category] || "#64748b"
                          }}
                        >
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: CATEGORY_COLORS[tx.category] || "#64748b" }}
                          />
                          {tx.category}
                        </span>
                      </td>

                      {/* Date */}
                      <td className="py-2.5 px-3 text-slate-500 font-mono">
                        <div className="flex items-center gap-1">
                          <Calendar size={11} className="text-slate-300" />
                          {tx.date}
                        </div>
                      </td>

                      {/* Amount with conditional styling */}
                      <td
                        className={`py-2.5 px-3 text-right font-mono font-bold ${
                          isExpense ? "text-rose-500" : "text-emerald-500"
                        }`}
                      >
                        {isExpense ? "-" : "+"}฿{tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>

                      {/* Action buttons */}
                      <td className="py-2.5 px-3 text-center">
                        <button
                          onClick={() => onDeleteTransaction(tx.id)}
                          className="p-1 rounded text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-all cursor-pointer opacity-80 group-hover:opacity-100"
                          title="ลบธุรกรรม"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs mt-4 pt-3 border-t border-slate-50">
          <span className="text-slate-400 font-medium">
            ลำดับหน้า {currentPage} / {totalPages}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-transparent font-medium cursor-pointer"
            >
              ย้อนกลับ
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => handlePageChange(p)}
                className={`w-7 h-7 rounded-lg text-xs font-semibold ${
                  currentPage === p
                    ? "bg-slate-800 text-white"
                    : "border border-slate-200 hover:bg-slate-50"
                } cursor-pointer`}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:hover:bg-transparent font-medium cursor-pointer"
            >
              ถัดไป
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
