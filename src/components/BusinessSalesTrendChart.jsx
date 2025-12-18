import { useState, useMemo, useEffect } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAppContext } from "@/contexts/useAppContext";

export function SalesTrendChart({ receipts = [] }) {
  const { t, i18n } = useTranslation();
  
  const periods = t("businessDashboard.salesTrend.periods", {
    returnObjects: true,
  }) || []; 

  const defaultPeriod = periods.length > 0 ? periods[0] : t("Last 7 days");

  // Use an index to track selected period so the choice maps across languages
  const defaultIndex = periods.length > 0 ? 0 : 0;
  const [selectedIndex, setSelectedIndex] = useState(defaultIndex);
  const selectedPeriod = periods[selectedIndex] || defaultPeriod;
  const [isOpen, setIsOpen] = useState(false);
  const { theme } = useAppContext();

  // Ensure index stays valid when localized options change (e.g., language switch)
  useEffect(() => {
    if (periods.length === 0) return;
    if (selectedIndex >= periods.length) {
      setSelectedIndex(0);
    }
  }, [periods, selectedIndex]);

  const chartData = useMemo(() => {
    // Determine number of days from selectedPeriod using index in periods array
    const daysOptions = [7, 14, 30, 90];
    const idx = periods.indexOf(selectedPeriod);
    const days = daysOptions[idx >= 0 ? idx : 0];

    const data = [];
    const today = new Date();

    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dayName = date.toLocaleDateString(i18n?.language || 'en-US', { month: 'short', day: 'numeric' });

      const dayReceipts = receipts.filter(r => {
        const receiptDate = new Date(r.createdAt || r.date);
        return receiptDate.toDateString() === date.toDateString();
      });

      const totalSales = dayReceipts.reduce((sum, r) => sum + (r.total || 0), 0);

      data.push({
        name: dayName,
        sales: Math.round(totalSales),
      });
    }

    return data;
  }, [receipts, selectedPeriod, periods]);

  return (
    <div
      className={`${
        theme === "light"
          ? "bg-white border-slate-200"
          : "bg-dark-gray border-slate-500"
      } rounded-xl p-5 border  shadow-sm`}
    >
      <div className="flex items-center justify-between mb-6">

        <h3
          className={`${theme === "light" ? "text-slate-900" : "text-white"} text-lg font-semibold`}
        >
          {t("businessDashboard.salesTrend.title")}
        </h3>
        <div className="relative">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              theme === "dark"
                ? "text-slate-300 bg-slate-700 hover:bg-slate-600"
                : "text-slate-600 bg-slate-100 hover:bg-slate-200"
            }`}
          >
            {selectedPeriod}
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {isOpen && (
            <div className={`absolute right-0 mt-2 w-40 rounded-lg shadow-lg z-10 border ${
              theme === "dark"
                ? "bg-slate-800 border-slate-700"
                : "bg-white border-slate-200"
            }`}>
              {periods.map((period, idx) => (
                <button
                  key={period}
                  onClick={() => {
                    setSelectedIndex(idx);
                    setIsOpen(false);
                  }}

                  className={`w-full text-left px-4 py-2 text-sm transition-colors first:rounded-t-lg last:rounded-b-lg ${
                    theme === "dark"
                      ? "hover:bg-slate-700"
                      : "hover:bg-slate-50"
                  } ${
                    selectedIndex === idx
                      ? "bg-indigo-50 text-indigo-600 font-medium dark:bg-indigo-900/20 dark:text-indigo-400"
                      : theme === "dark" ? "text-slate-300" : "text-slate-700"
                  }`}
                >
                  {period}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="h-[280px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <defs>
              <linearGradient id="businessSales" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={theme === "dark" ? "#475569" : "#e2e8f0"} vertical={false} />
            <XAxis
              dataKey="name"
              axisLine={false}
              tickLine={false}
              tick={{ fill: theme === "dark" ? "#94a3b8" : "#64748b", fontSize: 12 }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fill: theme === "dark" ? "#94a3b8" : "#64748b", fontSize: 12 }}
              tickFormatter={(value) => `$${value >= 1000 ? (value / 1000).toFixed(1) + 'k' : value}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: theme === "dark" ? "#0b1220" : "#ffffff",
                border: theme === "dark" ? "1px solid #374151" : "1px solid #e2e8f0",
                borderRadius: "8px",
                boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                color: theme === "dark" ? "#d1d5db" : "#111827",
              }}
              labelStyle={{ color: theme === "dark" ? "#94a3b8" : "#64748b" }}
              itemStyle={{ color: theme === "dark" ? "#ffffff" : "#111827" }}
              formatter={(value) => [
                `$${value.toLocaleString()}`,
                t("businessDashboard.salesTrend.title"),
              ]}
            />
            <Area
              type="monotone"
              dataKey="sales"
              stroke="#6366f1"
              strokeWidth={3}
              fill="url(#businessSales)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}