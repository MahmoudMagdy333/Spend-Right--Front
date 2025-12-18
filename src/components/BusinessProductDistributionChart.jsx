import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from "recharts";
import { useTranslation } from "react-i18next";
import { useAppContext } from "@/contexts/useAppContext";
import { useMemo } from "react";

export function ProductDistributionChart({ receipts = [] }) {
  const { t } = useTranslation();
  const { theme } = useAppContext();

  const categoryColors = {
    Groceries: "#10b981",
    Restaurant: "#f59e0b",
    Shopping: "#6366f1",
    Transportation: "#3b82f6",
    Entertainment: "#ec4899",
    Utilities: "#f59e0b",
    Healthcare: "#ef4444",
    Education: "#8b5cf6",
    Other: "#64748b",
  };

  const chartData = useMemo(() => {
    const categoryTotals = {};
    
    receipts.forEach(receipt => {
      const category = receipt.category || "Other";
      categoryTotals[category] = (categoryTotals[category] || 0) + (receipt.total || 0);
    });
    
    return Object.entries(categoryTotals)
      .map(([name, value]) => ({
        name,
        value: Math.round(value),
        color: categoryColors[name] || categoryColors.Other
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [receipts]);

  const getCategoryTranslationKey = (category) => {
    const map = {
      groceries: 'cat_groceries',
      grocery: 'cat_groceries',
      restaurant: 'cat_food',
      food: 'cat_food',
      dining: 'cat_food',
      shopping: 'cat_shopping',
      transportation: 'cat_transport',
      entertainment: 'cat_entertainment',
      utilities: 'cat_utilities',
      healthcare: 'cat_healthcare',
      education: 'cat_education',
      other: 'other'
    };
    if (!category) return 'other';
    const key = category.toString().trim().toLowerCase();
    return map[key] || 'other';
  };

  return (
    <div
      className={`${
        theme === "light"
          ? "bg-white border border-slate-200"
          : "bg-dark-gray border border-slate-500"
      } rounded-xl p-3 sm:p-5 shadow-sm`}
    >
      <div className="flex items-center justify-between mb-4">
        <h3
          className={`$\n            theme === "light" ? "text-slate-900" : "text-white"\n          } text-base sm:text-lg font-semibold`}
        >
          {t("categoryDistribution")}
        </h3>
      </div>
      <div className="h-[280px] sm:h-[300px] w-full overflow-hidden">
        {chartData.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-slate-500">{t("noCategoryData")}</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="45%"
                innerRadius={50}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  backgroundColor: theme === "dark" ? "#1e293b" : "#ffffff",
                  border: `1px solid ${theme === "dark" ? "#475569" : "#e2e8f0"}`,
                  borderRadius: "8px",
                  color: theme === "dark" ? "#f1f5f9" : "#0f172a"
                }}
                formatter={(value) => [
                  `$${value.toLocaleString()}`,
                  t("amount"),
                ]}
              />
              <Legend
                verticalAlign="bottom"
                height={36}
                iconSize={10}
                wrapperStyle={{
                  fontSize: "12px",
                  paddingTop: "10px",
                  color: theme === "dark" ? "#94a3b8" : "#64748b"
                }}
                formatter={(value) => (
                  <span className={`text-xs sm:text-sm ${
                    theme === "dark" ? "text-slate-300" : "text-slate-600"
                  }`}>
                    {(() => {
                      const key = getCategoryTranslationKey(value);
                      const translated = t(key);
                      return translated && translated !== key ? translated : value;
                    })()}
                  </span>
                )}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
