import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";

// === Imports from BOTH branches (merged without deleting anything) ===
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";

import { ChevronDown, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAppContext } from "@/contexts/useAppContext";
import { adminService } from "@/services/admin.service";
// ======================================================================

const periodDays = {
  last7: 7,
  last14: 14,
  last30: 30,
  last90: 90,
};

const AdminPlatformActivityChart = () => {
  const { t, i18n } = useTranslation();
  const { theme } = useAppContext();
  const isArabic = i18n.language.startsWith("ar");

  const periods = ["last7", "last14", "last30", "last90"];
  const [selectedPeriod, setSelectedPeriod] = useState("last7");
  const [isOpen, setIsOpen] = useState(false);
  const [data, setData] = useState([]);
  const [totalSystemSpend, setTotalSystemSpend] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchActivity = async () => {
      setLoading(true);
      try {
        const result = await adminService.getPlatformActivity(periodDays[selectedPeriod]);
        setData(result.activity || []);
        setTotalSystemSpend(result.totalSystemSpend || 0);
      } catch (error) {
        console.error("Failed to fetch platform activity:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchActivity();
  }, [selectedPeriod]);

  // Calculate max for Y axis
  const maxAmount = Math.max(...data.map((d) => d.amount), 10);
  const yAxisMax = Math.ceil(maxAmount / 10) * 10 + 10;

  return (
    <Card className="p-6 shadow-sm rounded-xl">
      <div className="flex items-center justify-between mb-6">
        <h3
          className={`text-lg font-semibold ${
            theme === "light" ? "text-slate-900" : "text-white"
          }`}
        >
          {t("dashboard.activityTrend")}
        </h3>

        <div className="relative">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className={`flex items-center gap-2 px-3 py-1.5 text-sm font-medium
              text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors
              ${isArabic ? "flex-row-reverse" : ""}`}
          >
            {t(`dashboard.${selectedPeriod}`)}
            <ChevronDown
              className={`h-4 w-4 transition-transform ${
                isOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {isOpen && (
            <div
              className={`absolute ${
                isArabic ? "left-0" : "right-0"
              } mt-2 w-40 bg-white border border-slate-200 rounded-lg shadow-lg z-10`}
            >
              {periods.map((period) => (
                <button
                  key={period}
                  onClick={() => {
                    setSelectedPeriod(period);
                    setIsOpen(false);
                  }}
                  className={`w-full px-4 py-2 text-sm transition-colors 
                  first:rounded-t-lg last:rounded-b-lg
                  ${isArabic ? "text-right" : "text-left"} 
                  ${
                    selectedPeriod === period
                      ? "bg-indigo-50 text-indigo-600 font-medium"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {t(`dashboard.${period}`)}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-[300px]">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        </div>
      ) : data.length === 0 ? (
        <div className="flex items-center justify-center h-[300px] text-slate-500">
          {t("noData") || "No data available"}
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart
            data={data}
            margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorAdminAmount" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
              </linearGradient>
            </defs>

            {/* From both branches */}
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="#e2e8f0"
              vertical={false}
            />

            <XAxis
              dataKey="date"
              stroke="#64748b"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              dy={10}
            />

            <YAxis
              stroke="#64748b"
              fontSize={12}
              tickLine={false}
              axisLine={false}
              domain={[0, yAxisMax]}
            />

            <Tooltip
              contentStyle={{
                backgroundColor: "#ffffff",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
                padding: "12px",
              }}
              labelStyle={{
                fontWeight: "bold",
                marginBottom: "8px",
              }}
              formatter={(value, name, props) => {
                const payload = props.payload;
                return null; // Return null to use custom content
              }}
              content={({ active, payload, label }) => {
                if (active && payload && payload.length) {
                  const point = payload[0].payload;
                  return (
                    <div className="bg-white border border-slate-200 rounded-lg p-3 shadow-lg">
                      <p className="font-semibold text-slate-900 mb-2">
                                {t("activityTrend.date")}: {point.date}
                      </p>
                                <p className="text-sm text-slate-600">
                                  {t("activityTrend.totalSpendings")}:
                                  {new Intl.NumberFormat(i18n.language, { style: 'currency', currency: 'USD' }).format(Number(point.totalSpent != null ? point.totalSpent : point.totalSpendings || point.amount || 0))}
                                </p>
                                <p className="text-sm text-slate-600">
                                  {t("activityTrend.totalSystemSpend")}:
                                  {new Intl.NumberFormat(i18n.language, { style: 'currency', currency: 'USD' }).format(Number(totalSystemSpend || 0))}
                                </p>
                                <p className="text-sm text-slate-600">
                                  {t("activityTrend.avgPerDayThisMonth")}: {" "}${(() => {
                                    try {
                                      const hoverIso = point.isoDate;
                                      if (!hoverIso) return Number(0).toFixed(2);
                                      const hoveredDate = new Date(hoverIso);
                                      const hoveredMonth = hoveredDate.getMonth();
                                      const hoveredYear = hoveredDate.getFullYear();

                                      // Entries for the same month and year
                                      const entriesInMonth = data.filter((d) => {
                                        const dIso = d.isoDate;
                                        if (!dIso) return false;
                                        const dt = new Date(dIso);
                                        return dt.getMonth() === hoveredMonth && dt.getFullYear() === hoveredYear;
                                      });

                                      // Sort and take entries up to hovered date
                                      const upTo = entriesInMonth
                                        .filter((e) => e.isoDate <= hoverIso)
                                        .sort((a, b) => a.isoDate.localeCompare(b.isoDate));

                                      const sum = upTo.reduce((s, e) => s + (Number(e.totalSpent) || 0), 0);
                                      const days = upTo.length || 1;
                                      return new Intl.NumberFormat(i18n.language, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(Number(sum / days));
                                    } catch (err) {
                                      return Number(0).toFixed(2);
                                    }
                                  })()}
                                </p>
                    </div>
                  );
                }
                return null;
              }}
            />

            <Area
              type="monotone"
              dataKey="amount"
              stroke="#8B5CF6"
              strokeWidth={3}
              fill="url(#colorAdminAmount)"
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </Card>
  );
};

export default AdminPlatformActivityChart;
