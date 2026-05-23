import { useState } from "react";
import { Budget, CATEGORIES_EXPENSE } from "../types";
import { Edit2, Save, AlertTriangle, CheckCircle, Info } from "lucide-react";

interface BudgetTrackerProps {
  budgets: Budget[];
  onUpdateBudget: (category: string, newLimit: number) => void;
}

export default function BudgetTracker({ budgets, onUpdateBudget }: BudgetTrackerProps) {
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>("");

  const handleStartEdit = (budget: Budget) => {
    setEditingCategory(budget.category);
    setEditValue(budget.limit.toString());
  };

  const handleSaveEdit = (category: string) => {
    const val = parseFloat(editValue);
    if (!isNaN(val) && val >= 0) {
      onUpdateBudget(category, val);
    }
    setEditingCategory(null);
  };

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            🎯 ดัชนีและการจัดการค่าควบคุมงบประมาณ
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            ตั้งวงเงินประจำเดือนหมวดหมู่ต่างๆ เพื่อรับการแจ้งเตือนแบบออฟไลน์เรียลไทม์เมื่อใช้เกินงบ
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {budgets.map((budget) => {
          const ratio = budget.limit > 0 ? budget.spent / budget.limit : 0;
          const pct = Math.round(ratio * 100);

          // Alert status determination
          let statusColor = "bg-emerald-500";
          let textColor = "text-emerald-700";
          let alertMsg = null;
          let containerBorder = "border-slate-100";

          if (pct >= 100) {
            statusColor = "bg-rose-500 animate-pulse";
            textColor = "text-rose-600 font-semibold";
            containerBorder = "border-rose-100 bg-rose-50/10";
            alertMsg = (
              <span className="flex items-center gap-1 text-xs text-rose-600 bg-rose-50 px-2 py-0.5 rounded font-medium shrink-0">
                <AlertTriangle size={12} /> เกินงบที่กำหนด!
              </span>
            );
          } else if (pct >= 80) {
            statusColor = "bg-amber-500";
            textColor = "text-amber-700";
            containerBorder = "border-amber-100 bg-amber-50/10";
            alertMsg = (
              <span className="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded font-medium shrink-0">
                <Info size={12} /> ใกล้เกินงบ (80%+)
              </span>
            );
          } else {
            statusColor = "bg-emerald-500";
            alertMsg = (
              <span className="flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded font-medium shrink-0">
                <CheckCircle size={12} /> ปลอดภัย
              </span>
            );
          }

          const isEditing = editingCategory === budget.category;

          return (
            <div
              key={budget.category}
              className={`p-4 rounded-xl border ${containerBorder} flex flex-col justify-between transition-all hover:shadow-sm`}
            >
              {/* Header block info */}
              <div className="flex justify-between items-start gap-2 mb-3">
                <div>
                  <h4 className="text-sm font-semibold text-slate-800">{budget.category}</h4>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-slate-400">ใช้ไปแล้ว:</span>
                    <span className="text-xs font-mono font-medium text-slate-700">
                      ฿{budget.spent.toLocaleString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {alertMsg}
                  
                  {isEditing ? (
                    <button
                      onClick={() => handleSaveEdit(budget.category)}
                      className="p-1 rounded bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors"
                      title="save"
                    >
                      <Save size={14} />
                    </button>
                  ) : (
                    <button
                      onClick={() => handleStartEdit(budget)}
                      className="p-1 rounded bg-slate-50 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                      title="edit"
                    >
                      <Edit2 size={14} />
                    </button>
                  )}
                </div>
              </div>

              {/* Input for editing limit */}
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="text-slate-400">ขีดจำกัดงบประมาณสัปดาห์/เดือน:</span>
                {isEditing ? (
                  <div className="flex items-center gap-1">
                    <span className="text-slate-500 font-mono">฿</span>
                    <input
                      type="number"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      className="w-20 px-1 py-0.5 text-xs text-right border border-slate-300 rounded font-mono outline-emerald-600"
                      autoFocus
                    />
                  </div>
                ) : (
                  <span className="font-mono font-semibold text-slate-800">
                    ฿{budget.limit.toLocaleString()}
                  </span>
                )}
              </div>

              {/* Progress bar container */}
              <div>
                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${statusColor}`}
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                </div>
                <div className="flex justify-between items-center mt-1.5 text-[10px] text-slate-400 font-mono">
                  <span>0%</span>
                  <span className={textColor}>{pct}%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
