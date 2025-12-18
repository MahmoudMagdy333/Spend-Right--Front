import { useAppContext } from "@/contexts/useAppContext";
import { Card } from "./ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { useTranslation } from "react-i18next";
import { formatCategory } from "../utils/formatters";
import { useState, useEffect } from "react";
import { adminService } from "@/services/admin.service";
import { Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";

// Default colors for categories
const categoryColors = {
  "Food & Dining": "#F97316",
  Transport: "#06B6D4",
  Shopping: "#8B5CF6",
  Entertainment: "#3B82F6",
  Utilities: "#10B981",
  Healthcare: "#EC4899",
  Groceries: "#22C55E",
  Other: "#64748B",
};

const AdminUserCategoriesChart = () => {
  const { t } = useTranslation();
  const { theme } = useAppContext();
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(null);

  // Map category names to translation keys (case-insensitive)
  const getCategoryTranslationKey = (category) => {
    const categoryMap = {
      "food & dining": "cat_food",
      "dining": "cat_food",
      "food": "cat_food",
      "transport": "cat_transport",
      "transportation": "cat_transport",
      "shopping": "cat_shopping",
      "entertainment": "cat_entertainment",
      "utilities": "cat_utilities",
      "healthcare": "cat_healthcare",
      "groceries": "cat_groceries",
      "grocery": "cat_groceries",
      "other": "other",
    };
    if (!category) return "other";
    let key = category.toString().trim().toLowerCase();
    if (key.startsWith("cat_")) return key;
    key = key.replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
    return categoryMap[key] || "other";
  };

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const result = await adminService.getCategoryDistribution();
        const categories = (result.categories || []).map((cat, index) => ({
          // Keep both raw name and a canonical translation key if possible
          name: cat.name,
          value: cat.value,
          color: categoryColors[cat.name] || `hsl(${index * 45}, 70%, 50%)`,
        }));
        setData(categories);
      } catch (error) {
        console.error("Failed to fetch category distribution:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  return (
    <Card className="p-6 h-full flex flex-col shadow-sm rounded-xl">
      <div className="flex items-center justify-between mb-2">
        <h3
          className={`text-lg font-semibold ${
            theme === "light" ? "text-slate-900" : "text-white"
          }`}
        >
          {t("dashboardAdmin.userCategoriesDistribution")}
        </h3>
        <button 
          onClick={() => navigate("/receipts")}
          className="text-sm text-indigo-600 font-medium hover:text-indigo-700 hover:underline"
        >
          {t("dashboardAdmin.viewAll")}
        </button>
      </div>

      {/* Chart */}
      <div className="flex-1 min-h-[200px] relative">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
          </div>
        ) : data.length === 0 ? (
          <div className="flex items-center justify-center h-full text-slate-500">
            {t("noData") || "No data available"}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={2}
                dataKey="value"
                stroke="none"
                onMouseEnter={(_, idx) => setActiveIndex(idx)}
                onMouseLeave={() => setActiveIndex(null)}
              >
                {data.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.color}
                    opacity={activeIndex === null || activeIndex === index ? 1 : 0.5}
                  />
                ))}
              </Pie>
              <Tooltip
                formatter={(value, _name, props) => [
                  `${value}%`,
                  // Translate category name when possible
                  t(getCategoryTranslationKey(props?.payload?.name || "")) || formatCategory(props?.payload?.name || ""),
                ]}
              />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2">
        {data.map((item) => (
          <div key={item.name} className="flex items-center gap-2">
            <div
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="text-sm text-slate-500">
              {t(getCategoryTranslationKey(item.name)) || formatCategory(item.name)} ({item.value}%)
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
};

export default AdminUserCategoriesChart;
