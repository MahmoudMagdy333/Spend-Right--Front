import { Card } from "./ui/card";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "@/contexts/useAppContext";
import { useState } from "react";
import { formatCategory } from "../utils/formatters";

const palette = ["#EF4444", "#3B82F6", "#14B8A6", "#8B5CF6", "#F59E0B", "#10B981", "#F97316", "#0EA5E9"];

const CategoryDistributionChart = ({ data = [] }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { theme } = useAppContext();
  const [activeIndex, setActiveIndex] = useState(null);
  const CATEGORY_KEY_MAP = {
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

  const hydrated = (data || []).map((item, idx) => {
    // If a canonical translation key is provided, use it to allow dynamic language changes
    const canonicalKey = item.key || item.categoryKey || null;
    let displayName = null;

    if (canonicalKey) {
      const translated = t(canonicalKey);
      displayName = translated && translated !== canonicalKey ? translated : (item.rawName || item.name || formatCategory(item.category || t("other")));
    } else {
      const rawName = (item.name || item.category || "").toString().trim();
      // Normalize category input to map different formats (underscore, hyphen, different whitespace)
      const normalized = rawName.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
      // Prefer explicit mapping for known categories to match dashboard keys (case-insensitive)
      const mappedKey = CATEGORY_KEY_MAP[normalized];

      if (mappedKey) {
        const translated = t(mappedKey);
        displayName = translated && translated !== mappedKey ? translated : (item.name || formatCategory(item.category || t("other")));
      } else {
        // Fallback: try to build a cat_ key then translate, otherwise format
        let key = rawName;
        if (!key.startsWith("cat_") && rawName) {
          key = "cat_" + String(rawName)
            .toLowerCase()
            .replace(/&/g, "and")
            .replace(/[^a-z0-9]+/g, "_")
            .replace(/^_+|_+$/g, "");
        }
        const translated = t(key);
        displayName = translated && translated !== key ? translated : (item.name || formatCategory(item.category || t("other")));
      }
    }

    return {
      name: displayName,
      value: Number(item.value || item.total || 0),
      color: item.color || palette[idx % palette.length],
    };
  }).filter((d) => d.value > 0);

  return (
    <Card
      className={`${
        theme === "light" ? "" : "border border-slate-500"
      } p-6 h-full flex flex-col shadow-sm rounded-xl`}
    >
      <div className="flex items-center justify-between mb-2">
        <h3 className={`text-lg font-semibold ${theme === "dark" ? "text-white" : "text-black"}`}>
          {t("categoryDistribution")}
        </h3>
        <button 
          onClick={() => navigate('/receipts')}
          className="text-sm text-indigo-600 font-medium hover:text-indigo-700 hover:underline"
        >
          {t("viewAll")}
        </button>
      </div>
      <div className="flex-1 min-h-[200px] relative">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={hydrated}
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
              {hydrated.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.color}
                  opacity={activeIndex === null || activeIndex === index ? 1 : 0.5}
                />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: theme === "dark" ? "#0b1220" : "#ffffff",
                border: theme === "dark" ? "1px solid #374151" : "1px solid #e2e8f0",
                color: theme === "dark" ? "#ffffff" : "#111827",
              }}
              itemStyle={{ color: theme === "dark" ? "#ffffff" : "#111827" }}
              formatter={(value, _name, props) => [
                value,
                // props.payload.name is already localized in hydrated
                props?.payload?.name || t("category"),
              ]}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      {hydrated.length ? (
        <div className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2">
          {hydrated.map((item) => (
            <div key={item.name} className="flex items-center gap-2">
              <div
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span className={`text-sm ${theme === "dark" ? "text-white" : "text-black"}`}>{String(item.name)}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className={`text-sm text-center mt-4 ${theme === "dark" ? "text-white" : "text-black"}`}>
          {t("noReceipts") || "No receipts uploaded yet"}
        </p>
      )}
    </Card>
  );
};

export default CategoryDistributionChart;
