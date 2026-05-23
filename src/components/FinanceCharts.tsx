import { useMemo } from "react";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { Transaction, CATEGORY_COLORS } from "../types";

interface FinanceChartsProps {
  transactions: Transaction[];
}

export default function FinanceCharts({ transactions }: FinanceChartsProps) {
  // 1. Calculate Daily balance trend over recent transactions
  const dailyFlowData = useMemo(() => {
    // Sort transactions by date ascending
    const sorted = [...transactions].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    const map: Record<string, { income: number; expense: number; date: string }> = {};

    // Get last 10 transaction dates or recent 7 days
    sorted.forEach((tx) => {
      const dateStr = tx.date;
      if (!map[dateStr]) {
        map[dateStr] = { income: 0, expense: 0, date: dateStr };
      }
      if (tx.type === "income") {
        map[dateStr].income += tx.amount;
      } else {
        map[dateStr].expense += tx.amount;
      }
    });

    return Object.values(map).slice(-8); // Show last 8 active days
  }, [transactions]);

  // 2. Calculate category distribution for expenses
  const expenseByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    transactions
      .filter((tx) => tx.type === "expense")
      .forEach((tx) => {
        map[tx.category] = (map[tx.category] || 0) + tx.amount;
      });

    return Object.entries(map).map(([name, value]) => ({
      name,
      value
    }));
  }, [transactions]);

  // Total summary calculations
  const summary = useMemo(() => {
    let income = 0;
    let expense = 0;
    transactions.forEach((tx) => {
      if (tx.type === "income") income += tx.amount;
      else expense += tx.amount;
    });
    return {
      income,
      expense,
      savings: income - expense,
      savingsRate: income > 0 ? Math.round(((income - expense) / income) * 100) : 0
    };
  }, [transactions]);

  return (
    <div id="chart-section" className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Chart 1: Cash Flow Trend */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-800">
            📊 แนวโน้มกระแสเงินสดตามวันที่ทำรายการ
          </h3>
          <p className="text-xs text-slate-500 mb-4 mt-1">
            เปรียบเทียบรายรับและรายจ่ายจากการทำธุรกรรมในช่วงที่ผ่านมา
          </p>
        </div>

        {dailyFlowData.length === 0 ? (
          <div className="h-64 flex flex-col justify-center items-center text-slate-400 bg-slate-50 rounded-xl">
            <span>ไม่มีข้อมูลสำหรับแสดงแนวโน้มธุรกรรม</span>
          </div>
        ) : (
          <div className="h-64 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={dailyFlowData}>
                <XAxis dataKey="date" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1e293b",
                    borderRadius: "8px",
                    color: "#fff",
                    border: "none",
                  }}
                  formatter={(value: any) => [`฿${Number(value).toLocaleString()}`, ""]}
                />
                <Legend iconType="circle" wrapperStyle={{ paddingTop: "10px" }} />
                <Area
                  type="monotone"
                  dataKey="income"
                  fill="#d1fae5"
                  stroke="#10b981"
                  name="รายรับ (Income)"
                  strokeWidth={2}
                />
                <Bar
                  dataKey="expense"
                  barSize={20}
                  fill="#fee2e2"
                  stroke="#ef4444"
                  name="รายจ่าย (Expense)"
                  radius={[4, 4, 0, 0]}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Chart 2: Category Breakdown */}
      <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between">
        <div>
          <h3 className="text-base font-semibold text-slate-800">
            🍕 สัดส่วนรายจ่ายแบ่งตามหมวดหมู่
          </h3>
          <p className="text-xs text-slate-500 mb-4 mt-1">
            แจกแจงค่าใช้จ่ายสะสมเพื่อช่วยวิเคราะห์จัดระเบียบเงินเดือน
          </p>
        </div>

        {expenseByCategory.length === 0 ? (
          <div className="h-64 flex flex-col justify-center items-center text-slate-400 bg-slate-50 rounded-xl">
            <span>ไม่มีข้อมูลสัดส่วนรายจ่ายสะสม</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div className="h-48 w-full text-xs">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseByCategory}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {expenseByCategory.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={CATEGORY_COLORS[entry.name] || "#64748b"}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1e293b",
                      borderRadius: "8px",
                      color: "#fff",
                      border: "none"
                    }}
                    formatter={(value: any) => [`฿${Number(value).toLocaleString()}`, ""]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Custom Legend to make spacing elegant */}
            <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
              {expenseByCategory
                .sort((a, b) => b.value - a.value)
                .map((item, idx) => {
                  const percentage =
                    summary.expense > 0 ? Math.round((item.value / summary.expense) * 100) : 0;
                  return (
                    <div key={idx} className="flex justify-between items-center text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{
                            backgroundColor: CATEGORY_COLORS[item.name] || "#64748b",
                          }}
                        />
                        <span className="text-slate-600 font-medium truncate max-w-[100px]">
                          {item.name}
                        </span>
                      </div>
                      <span className="text-slate-400 font-mono">
                        ฿{item.value.toLocaleString()} ({percentage}%)
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
