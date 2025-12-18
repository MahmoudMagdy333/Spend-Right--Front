import React, { Suspense, useState, useEffect, useMemo } from "react";
import {
  DollarSign,
  TrendingUp,
  Wallet,
  Receipt,
  BarChart3,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

import StatCard from "@/components/StatCard";
import ActionCard from "@/components/ActionCard";
import RecentReceiptsTable from "@/components/RecentReceiptsTable";
import ErrorBoundary from "@/components/ErrorBoundary";
import { useAppContext } from "../contexts/useAppContext";
import { useAIInsights } from "../contexts/AIInsightsContext";
import { useTranslation } from "react-i18next";
import { receiptService } from "../services/receipt.service";
import { authService } from "../services/auth.service";
import { subscriptionService } from "../services/subscription.service";
import { formatCategory } from "../utils/formatters";

const SpendingTrendChart = React.lazy(() =>
  import("@/components/BusinessSalesTrendChart").then((module) => ({ default: module.SalesTrendChart }))
);
const CategoryDistributionChart = React.lazy(() =>
  import("@/components/CategoryDistributionChart")
);

export default function Dashboard() {
  const { theme } = useAppContext();
  const isDark = theme === "dark";
  const { t } = useTranslation();
  const { openWeeklyInsights } = useAIInsights();

  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [receipts, setReceipts] = useState([]);
  const [chartData, setChartData] = useState({ trend: [], categories: [] });
  const [user, setUser] = useState(null);
  const [userSubscription, setUserSubscription] = useState(null);



  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const storedUser = authService.getStoredUser();
      setUser(storedUser);

      // Use subscription from stored user if available (OAuth users), otherwise fetch from API
      if (storedUser?.subscription) {
        setUserSubscription(storedUser.subscription);
      } else {
        // Fetch subscription data for regular users
        try {
          const subResponse = await subscriptionService.getCurrentSubscription();
          setUserSubscription(subResponse.data?.subscription);
        } catch (err) {
          console.error("Failed to fetch subscription:", err);
        }
      }

      const [analytics, receiptsRes] = await Promise.all([
        receiptService.getAnalytics(),
        receiptService.getReceipts({ limit: 200, sort: "-createdAt" }),
      ]);

      const receiptsList = receiptsRes?.receipts || [];
      setReceipts(receiptsList);

      // Calculate current and previous month data
      const now = new Date();
      const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const previousMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const previousMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

      // Current month receipts
      const currentMonthReceipts = receiptsList.filter(r => {
        const date = new Date(r.createdAt || r.date);
        return date >= currentMonthStart;
      });

      // Previous month receipts
      const previousMonthReceipts = receiptsList.filter(r => {
        const date = new Date(r.createdAt || r.date);
        return date >= previousMonthStart && date <= previousMonthEnd;
      });

      // Calculate spending totals
      const currentSpending = currentMonthReceipts.reduce((sum, r) => sum + (Number(r.total) || 0), 0);
      const previousSpending = previousMonthReceipts.reduce((sum, r) => sum + (Number(r.total) || 0), 0);
      
      // Calculate percentage changes
      const spentChange = previousSpending > 0 
        ? ((currentSpending - previousSpending) / previousSpending) * 100 
        : currentSpending > 0 ? 100 : 0;

      const receiptsChange = previousMonthReceipts.length > 0
        ? ((currentMonthReceipts.length - previousMonthReceipts.length) / previousMonthReceipts.length) * 100
        : currentMonthReceipts.length > 0 ? 100 : 0;

      // Calculate average per receipt
      const avgPerReceipt = currentMonthReceipts.length > 0 ? currentSpending / currentMonthReceipts.length : 0;
      
      // Calculate top categories for current and previous month
      const calculateTopCategory = (receipts) => {
        const categorySpending = receipts.reduce((acc, r) => {
          const cat = r.category || 'Other';
          acc[cat] = (acc[cat] || 0) + (Number(r.total) || 0);
          return acc;
        }, {});
        const sorted = Object.entries(categorySpending).sort((a, b) => b[1] - a[1]);
        return sorted.length > 0 ? { name: sorted[0][0], amount: sorted[0][1] } : null;
      };

      const currentTopCategory = calculateTopCategory(currentMonthReceipts);
      const previousTopCategory = calculateTopCategory(previousMonthReceipts);
      
      setStats({
        totalSpend: currentSpending,
        receiptsCount: currentMonthReceipts.length,
        topCategory: currentTopCategory?.name || "food & dining",
        previousTopCategory: previousTopCategory?.name || null,
        topCategoryAmount: currentTopCategory?.amount || 0,
        avgPerReceipt: avgPerReceipt,
        spentChange: spentChange,
        receiptsChange: receiptsChange,
      });

      const trend = buildTrendData(receiptsList);
      const categories = buildCategoryData(receiptsList);
      setChartData({ trend, categories });
    } catch (error) {
      // Set default values on error
      setStats({
        totalSpend: 0,
        receiptsCount: 0,
        topCategory: t("dining"),
        topCategoryAmount: 0,
        avgPerReceipt: 0,
        spentChange: 0,
      });
      setChartData({ trend: [], categories: [] });
    } finally {
      setLoading(false);
    }
  };

  // Get receipt limits from subscription
  const receiptsLimit = useMemo(() => {
    const plan = userSubscription?.plan || 'free';
    const limits = {
      'free': 10,
      'Classic Consumer': 100,
      'Classic Customer': 100,
      'Premium Consumer': 500,
      'Premium Customer': 500,
      'Specialized Business': -1,
      'consumer': 100,
      'consumer-premium': 500,
      'business-premium': -1,
    };
    return limits[plan] || 10;
  }, [userSubscription]);

  const receiptsUsed = user?.limits?.receiptsUsedThisMonth || 0;

  const mockStats = stats
    ? [
        {
          title: t("totalSpend"),
          value: `$${stats.totalSpend.toFixed(2)}`,
          change: "",
          isPositive: true,
          icon: DollarSign,
          bgColor: "bg-emerald-50",
          iconColor: "text-emerald-600",
        },
        {
          title: t("currentReceipts"),
          value: stats.receiptsCount.toString(),
          change: "",
          isPositive: true,
          icon: Receipt,
          bgColor: "bg-sky-50",
          iconColor: "text-sky-600",
        },
        {
          title: t("topCategory"),
          value: (() => {
            // Get proper translation key for current top category
            const categoryKey = getCategoryTranslationKey(stats.topCategory);
            const translated = t(categoryKey);
            return translated && translated !== categoryKey ? translated : stats.topCategory;
          })(),
          change: "",
          isPositive: true,
          icon: Wallet,
          bgColor: "bg-orange-50",
          iconColor: "text-orange-600",
        },
        {
          title: t("avgPerReceipt"),
          value: `$${stats.avgPerReceipt.toFixed(2)}`,
          change: "",
          isPositive: true,
          icon: TrendingUp,
          bgColor: "bg-violet-50",
          iconColor: "text-violet-600",
        },
      ]
    : [];

  return (
    <div
      className={`min-h-screen flex flex-col ${
        isDark ? "py-6 bg-dark-gray text-white" : "bg-white text-slate-900"
      } font-sans`}
    >
      {/* Main content */}
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 flex-1 max-w-7xl py-8 mt-[6em]">
        {/* Page title */}
        <div className={isDark ? "mb-6" : "mb-8"}>
          <h1
            className={
              isDark
                ? "text-2xl sm:text-3xl font-bold"
                : "text-3xl font-bold text-slate-900"
            }
          >
            {t ? t("dashboarduser") || "User Dashboard" : "User Dashboard"}
          </h1>
          <p
            className={
              isDark
                ? "mt-1 text-sm sm:text-base text-gray-300"
                : "text-slate-500 mt-2"
            }
          >
            {t
              ? t("welcomeMessage") ||
                "Welcome back! Here's your expense overview for this month."
              : "Welcome back! Here's your expense overview for this month."}
          </p>
          {/* Receipt limit indicator */}
          <div className={`mt-2 text-sm ${isDark ? "text-gray-400" : "text-slate-500"}`}>
            {receiptsLimit === -1 ? (
              <span>{t("unlimitedReceipts")}</span>
            ) : (
              <span>
                {t("receiptsUsed")}: {receiptsUsed} / {receiptsLimit} {t("thisMonth")}
              </span>
            )}
          </div>
        </div>
        {/* Stats row */}
        <section
          aria-label="Quick stats"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6"
        >
          {loading ? (
            // Loading skeletons
            Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className={`p-6 rounded-xl animate-pulse ${isDark ? "bg-gray-700" : "bg-slate-100"}`}>
                <div className="h-6 bg-gray-300 rounded mb-2"></div>
                <div className="h-8 bg-gray-300 rounded mb-2"></div>
                <div className="h-4 bg-gray-300 rounded"></div>
              </div>
            ))
          ) : (
            mockStats.map((s, idx) => <StatCard key={idx} {...s} />)
          )}
        </section>
        {/* Charts row */}
        <ErrorBoundary>
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            <div
              className={`w-full h-full rounded-xl ${
                isDark ? "border border-slate-500" : ""
              } `}
            >
              <Suspense
                fallback={
                  <div
                    className={`w-full h-64 sm:h-80 md:h-96  animate-pulse ${
                      isDark ? "bg-gray-700 " : "bg-slate-100"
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
        {/* Recent receipts table */}
        <section className="mb-6 overflow-x-auto">
          <RecentReceiptsTable />
        </section>
        {/* Action cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <ActionCard
            titleKey="uploadReceiptuser"
            descriptionKey="uploadReceiptDescription"
            buttonTextKey="startUpload"
            icon={Receipt}
            bgColor="bg-gradient-to-br from-blue-700 to-blue-600"
          />
          <ActionCard
            titleKey="viewAnalytics"
            descriptionKey="viewAnalyticsDescription"
            buttonTextKey="viewReports"
            icon={BarChart3}
            bgColor="bg-gradient-to-br from-violet-600 to-purple-600"
            onAction={openWeeklyInsights}
          />
        </section>
      </main>
    </div>
  );
}

// Map category names to translation keys
function getCategoryTranslationKey(category) {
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
}

function buildTrendData(receipts = []) {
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
}

function buildCategoryData(receipts = []) {
  const sums = receipts.reduce((acc, r) => {
    const category = r.category || "Other";
    const amt = Number(r.total ?? r.amount ?? 0);
    acc[category] = (acc[category] || 0) + amt;
    return acc;
  }, {});

  // Return canonical category key (cat_*) so the chart component can translate
  return Object.entries(sums).map(([name, value]) => {
    const categoryKey = getCategoryTranslationKey(name);
    return { key: categoryKey, rawName: name, value };
  });
}
