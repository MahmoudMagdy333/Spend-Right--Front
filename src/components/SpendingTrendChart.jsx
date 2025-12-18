import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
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
import { useAppContext } from "../contexts/useAppContext";
import { useTranslation } from "react-i18next";

const periods = [
  "Last 7 days",
  "Last 30 days",
  "Last 6 months",
  "Last year",
  "Last 5 years"
];
const SpendingTrendChart = ({ data = [], period = "Last 30 days" }) => {
  const [selectedPeriod, setSelectedPeriod] = useState(periods[1]);
  const [isOpen, setIsOpen] = useState(false);

  const { theme } = useAppContext();
  const isDark = theme === "dark";

  const { t, i18n } = useTranslation();

  const filteredData = useMemo(() => {
    if (!Array.isArray(data)) return [];
    if (!data.length) return [];
    
    const now = new Date();
    const cutoff = new Date();
    
    // Calculate lookback period
    if (selectedPeriod === "Last 7 days") {
      cutoff.setDate(now.getDate() - 7);
    } else if (selectedPeriod === "Last 30 days") {
      cutoff.setDate(now.getDate() - 30);
    } else if (selectedPeriod === "Last 6 months") {
      cutoff.setMonth(now.getMonth() - 6);
    } else if (selectedPeriod === "Last year") {
      cutoff.setFullYear(now.getFullYear() - 1);
    } else if (selectedPeriod === "Last 5 years") {
      cutoff.setFullYear(now.getFullYear() - 5);
    }
    
    return data
      .filter((d) => {
        const dt = new Date(d.date);
        return dt >= cutoff;
      })
      .sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [data, selectedPeriod]);

  const dataMax = Math.max(...filteredData.map((d) => Number(d.amount) || 0), 0);
  const suggestedMax = dataMax > 0 ? dataMax * 1.2 : 100;
  const yMax = Math.max(dataMax, suggestedMax);
  const containerHeight = 350;

  const formatNumber = (value) => {
    return new Intl.NumberFormat(i18n.language, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);
  };

  const formatDateLabel = (value) => {
    const dt = new Date(value);
    if (Number.isNaN(dt.getTime())) return value;
    
    // Dynamic formatting based on selected period
    if (selectedPeriod === "Last 7 days" || selectedPeriod === "Last 30 days") {
      return dt.toLocaleDateString(i18n.language, { month: "short", day: "numeric" });
    } else if (selectedPeriod === "Last 6 months") {
      return dt.toLocaleDateString(i18n.language, { month: "short", year: "2-digit" });
    } else {
      // For year and 5 years, show month and year
      return dt.toLocaleDateString(i18n.language, { month: "short", year: "numeric" });
    }
  };

  return (
    <Card
      className={`p-6 ${
        isDark
          ? "h-full bg-dark-gray text-white"
          : "shadow-sm border border-slate-100 rounded-xl"
      }`}
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold">{t("spendingTrend")}</h3>
          <p className={`text-xs mt-1 ${isDark ? "text-slate-400" : "text-slate-500"}`}>
            {t("amount")} ({t("currency_usd") || "USD"})
          </p>
        </div>

        <div className="relative flex items-center flex-wrap justify-end gap-3">
          <button
            className={`text-sm hover:opacity-80 ${
              isDark ? "text-gray-300" : "text-muted-foreground"
            }`}
          >
          </button>

          <div className="relative">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
            >
              {t(selectedPeriod)}
              <ChevronDown
                className={`h-4 w-4 transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isOpen && (
              <div className="absolute right-0 mt-2 w-44 bg-white border border-slate-200 rounded-lg shadow-lg z-10">
                {periods.map((period) => (
                  <button
                    key={period}
                    onClick={() => {
                      setSelectedPeriod(period);
                      setIsOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-sm hover:bg-slate-50 transition-colors first:rounded-t-lg last:rounded-b-lg ${
                      selectedPeriod === period
                        ? "bg-indigo-50 text-indigo-600 font-medium"
                        : "text-slate-700"
                    }`}
                  >
                    {t(period)}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={containerHeight}>
        <AreaChart
          data={filteredData}
          margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
        >
          <defs>
            <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor={isDark ? "#a855f7" : "#8b5cf6"}
                stopOpacity={0.3}
              />
              <stop
                offset="95%"
                stopColor={isDark ? "#a855f7" : "#8b5cf6"}
                stopOpacity={0}
              />
            </linearGradient>
          </defs>

          <CartesianGrid
            strokeDasharray="3 3"
            stroke={isDark ? "#4b5563" : "#e5e7eb"}
            vertical={false}
          />

          <XAxis
            dataKey="date"
            stroke={isDark ? "#e5e7eb" : "#000000"}
            fontSize={11}
            tickLine={true}
            axisLine={true}
            tickFormatter={formatDateLabel}
            dy={8}
            label={{ 
              value: t("time") || "Time", 
              position: "insideBottom", 
              offset: -5,
              style: { fill: isDark ? "#e5e7eb" : "#000000", fontSize: 12, fontWeight: 500 }
            }}
          />

          <YAxis
            stroke={isDark ? "#e5e7eb" : "#000000"}
            fontSize={11}
            tickLine={true}
            axisLine={true}
            tickFormatter={formatNumber}
            domain={[0, yMax]}
            ticks={[
              0,
              Math.round(yMax * 0.25),
              Math.round(yMax * 0.5),
              Math.round(yMax * 0.75),
              yMax,
            ]}
            label={{ 
              value: t("costs") || "Costs", 
              angle: -90, 
              position: "insideLeft",
              style: { fill: isDark ? "#e5e7eb" : "#000000", fontSize: 12, fontWeight: 500 }
            }}
          />

          <Tooltip
            contentStyle={{
              backgroundColor: isDark ? "#2c2c2c" : "hsl(var(--card))",
              border: `1px solid ${isDark ? "#555" : "hsl(var(--border))"}`,
              borderRadius: "8px",
              color: isDark ? "#fff" : "#000",
            }}
            formatter={(value) => [formatNumber(value), t("amount")]}
            labelFormatter={formatDateLabel}
          />

          <Area
            type="monotone"
            dataKey="amount"
            stroke={isDark ? "#a855f7" : "#8b5cf6"}
            strokeWidth={2.5}
            fill="url(#colorAmount)"
            dot={{ r: 3, strokeWidth: 2, stroke: isDark ? "#a855f7" : "#8b5cf6", fill: isDark ? "#1e293b" : "#ffffff" }}
            activeDot={{ r: 5, stroke: isDark ? "#a855f7" : "#8b5cf6", strokeWidth: 2 }}
            animationDuration={800}
            connectNulls
          />
        </AreaChart>
      </ResponsiveContainer>
      {!filteredData.length && (
        <p className="text-sm text-center text-slate-500 mt-4">
          {t("noReceipts") || "No receipts uploaded yet"}
        </p>
      )}
    </Card>
  );
};

export default SpendingTrendChart;
