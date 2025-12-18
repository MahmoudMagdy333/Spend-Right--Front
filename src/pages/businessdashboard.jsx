import React, { Suspense, useState, useEffect } from "react";
import { Receipt, TrendingUp, Calendar, Percent, BarChart3, Wallet } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAppContext } from "@/contexts/useAppContext";
import { useAIInsights } from "@/contexts/AIInsightsContext";
import { receiptService } from "@/services/receipt.service";

import { DashboardHeader } from "@/components/BusinessDashboardHeader";
import { MetricCard } from "@/components/BusinessMetricCard";
import RecentReceiptsTable from "@/components/RecentReceiptsTable";
import { ActionCards } from "@/components/BusinessActionCards";
import ErrorBoundary from "@/components/ErrorBoundary";
import StatCard from "@/components/StatCard";

const SpendingTrendChart = React.lazy(() =>
  import("@/components/BusinessSalesTrendChart").then((module) => ({ default: module.SalesTrendChart }))
);
const CategoryDistributionChart = React.lazy(() =>
  import("@/components/CategoryDistributionChart")
);

export default function BusinessDashboard() {
  const { t } = useTranslation();
  const { theme } = useAppContext();
  const { openWeeklyInsights } = useAIInsights();
  const isDark = theme === "dark";

  const [stats, setStats] = useState(null);
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);



  useEffect(() => {
    fetchBusinessData();
  }, []);

  const fetchBusinessData = async () => {
    try {
      setLoading(true);
      
      const receiptsData = await receiptService.getReceipts({ limit: 200, sort: "-createdAt" });
      const analyticsData = await receiptService.getAnalytics();

      const receiptsList = receiptsData.receipts || receiptsData.data?.receipts || receiptsData.data || [];
      
      setReceipts(receiptsList);
      setStats(analyticsData);
    } catch (error) {
      console.error("Failed to fetch business data:", error.message);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(value || 0);
  };

  const calculateMonthlyStats = () => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    const monthlyReceipts = receipts.filter(r => {
      const receiptDate = new Date(r.createdAt || r.date);
      return receiptDate.getMonth() === currentMonth && receiptDate.getFullYear() === currentYear;
    });

    const monthlyTotal = monthlyReceipts.reduce((sum, r) => sum + (r.total || 0), 0);
    const avgOrderValue = monthlyReceipts.length > 0 ? monthlyTotal / monthlyReceipts.length : 0;

    return {
      monthlyCount: monthlyReceipts.length,
      monthlyTotal,
      avgOrderValue
    };
  };

  const monthlyStats = calculateMonthlyStats();
  
  // Calculate overall average from all receipts
  const overallAverage = receipts.length > 0 
    ? receipts.reduce((sum, r) => sum + (r.total || 0), 0) / receipts.length 
    : 0;
    
  // Calculate total spending from receipts
  const calculatedTotal = receipts.reduce((sum, r) => sum + (r.total || 0), 0);
  
  // Build chart data using the same functions as user dashboard
  const buildTrendData = (receipts = []) => {
    const map = new Map();
    receipts.forEach((r) => {
      const dt = new Date(r.createdAt || r.date || Date.now());
      const key = dt.toISOString().slice(0, 10);
      const amount = Number(r.total ?? r.amount ?? 0);
      map.set(key, (map.get(key) || 0) + amount);
    });

    return Array.from(map.entries())
      .sort(([a], [b]) => new Date(a) - new Date(b))
      .map(([date, amount]) => {
        return { date, amount };
      });
  };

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
    const key = (category || "").toString().trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (key.startsWith("cat_")) return key;
    return categoryMap[key] || "other";
  };

  const buildCategoryData = (receipts = []) => {
    const sums = receipts.reduce((acc, r) => {
      const category = r.category || "Other";
      const amt = Number(r.total ?? r.amount ?? 0);
      acc[category] = (acc[category] || 0) + amt;
      return acc;
    }, {});

    return Object.entries(sums).map(([name, value]) => {
      const categoryKey = getCategoryTranslationKey(name);
      return { key: categoryKey, rawName: name, value };
    });
  };

  const chartData = {
    trend: buildTrendData(receipts),
    categories: buildCategoryData(receipts)
  };

  // Top category calculations (current vs previous month)
  const now = new Date();
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const previousMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

  const currentMonthReceipts = receipts.filter(r => {
    const date = new Date(r.createdAt || r.date || Date.now());
    return date >= currentMonthStart;
  });
  const previousMonthReceipts = receipts.filter(r => {
    const date = new Date(r.createdAt || r.date || Date.now());
    return date >= previousMonthStart && date <= previousMonthEnd;
  });

  const calculateTopCategory = (receiptsList) => {
    const sums = receiptsList.reduce((acc, r) => {
      const cat = r.category || 'Other';
      acc[cat] = (acc[cat] || 0) + (Number(r.total ?? r.amount ?? 0));
      return acc;
    }, {});
    const sorted = Object.entries(sums).sort((a,b) => b[1] - a[1]);
    return sorted.length > 0 ? { name: sorted[0][0], amount: sorted[0][1] } : null;
  };

  const currentTopCategory = calculateTopCategory(currentMonthReceipts);
  const previousTopCategory = calculateTopCategory(previousMonthReceipts);

  return (
    <div
      className={`min-h-screen ${
        theme === "light" ? "bg-white" : "bg-dark-gray"
      } pt-[5em] md:pt-[8em]`}
    >

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        <div>
          <h1
            className={`${
              isDark ? "text-white" : "text-slate-900"
            } text-2xl font-bold`}
          >
            {t("businessDashboard.title")}
          </h1>
          <p
            className={`${
              isDark ? "text-slate-300" : "text-slate-500"
            } text-sm mt-1`}
          >
            {t("businessDashboard.subtitle")}
          </p>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <MetricCard
            title={t("businessDashboard.metrics.totalRevenue.title")}
            value={loading ? "Loading..." : formatCurrency(calculatedTotal)}
            changeType="neutral"
            icon={Receipt}
            iconBg="blue"
          />

          <MetricCard
            title={t("currentReceipts")}
            value={loading ? "..." : (stats?.totalReceipts || receipts.length).toString()}
            changeType="positive"
            icon={Calendar}
            iconBg="green"
          />

          {/* Top category card - replicated from user dashboard */}
          <StatCard
            title={t("topCategory")}
            value={(() => {
              const name = currentTopCategory?.name || t("dining");
              const key = getCategoryTranslationKey(name);
              const translated = t(key);
              return translated && translated !== key ? translated : name;
            })()}
            change=""
            isPositive={true}
            icon={Wallet}
            bgColor={"bg-orange-50"}
            iconColor={"text-orange-600"}
            textColor={isDark ? "text-white" : "text-black"}
          />

          <MetricCard
            title={t("businessDashboard.metrics.monthlySales.title")}
            value={loading ? "Loading..." : formatCurrency(monthlyStats.monthlyTotal)}
            changeType="positive"
            icon={Percent}
            iconBg="amber"
          />
        </div>

        {/* Charts row - Same as user dashboard */}
        <ErrorBoundary>
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div
              className={`w-full h-full rounded-xl ${
                isDark ? "border border-slate-500" : ""
              }`}
            >
              <Suspense
                fallback={
                  <div
                    className={`w-full h-64 sm:h-80 md:h-96 animate-pulse ${
                      isDark ? "bg-gray-700" : "bg-slate-100"
                    }`}
                  />
                }
              >
                <SpendingTrendChart receipts={receipts} />
              </Suspense>
            </div>

            <div className="w-full h-full">
              <Suspense
                fallback={
                  <div
                    className={`w-full h-64 sm:h-80 md:h-96 rounded-xl animate-pulse ${
                      isDark ? "bg-gray-700" : "bg-slate-100"
                    }`}
                  />
                }
              >
                <CategoryDistributionChart data={chartData.categories} />
              </Suspense>
            </div>
          </section>
        </ErrorBoundary>

        {/* Recent receipts table - Same as user dashboard */}
        <section className="mb-6 overflow-x-auto">
          <RecentReceiptsTable />
        </section>

        <ActionCards theme={theme} onOpenInsights={openWeeklyInsights} />
      </main>
    </div>
  );
}
