import { Users, Tag, Receipt, DollarSign } from "lucide-react";
import StatCard from "@/components/StatCard";
import { useTranslation } from "react-i18next";
import { useState, useEffect } from "react";
import { adminService } from "@/services/admin.service";
import { formatCategory } from "@/utils/formatters";

const AdminCards = () => {
  const { t, i18n } = useTranslation();
  const isArabic = i18n.language.startsWith("ar");
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await adminService.getAdminStats();
        setStats(data);
      } catch (error) {
        console.error("Failed to fetch admin stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  // Format number with commas
  const formatNumber = (num) => {
    if (num === null || num === undefined) return "0";
    return num.toLocaleString();
  };

  // Format currency
  const formatCurrency = (num) => {
    if (num === null || num === undefined) return "$0";
    return `$${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };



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
    let key = category.toString().trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (key.startsWith("cat_")) return key;
    return categoryMap[key] || "other";
  };

  const adminStats = [
    {
      title: t("totalUsers"),
      value: loading ? "..." : formatNumber(stats?.totalUsers || 0),
      change: "",
      isPositive: true,
      icon: Users,
      bgColor: "bg-emerald-50",
      iconColor: "text-emerald-600",
    },
    {
      title: t("topCategory"),
      value: loading
        ? "..."
        : stats?.topCategory?.name
        ? (t(getCategoryTranslationKey(stats.topCategory.name)) || formatCategory(stats.topCategory.name))
        : t("noData"),
      change: "",
      isPositive: true,
      icon: Tag,
      bgColor: "bg-purple-50",
      iconColor: "text-purple-600",
    },
    {
      title: t("currentReceipts"),
      value: loading ? "..." : formatNumber(stats?.totalReceipts || 0),
      change: "",
      isPositive: true,
      icon: Receipt,
      bgColor: "bg-blue-50",
      iconColor: "text-blue-600",
    },
    {
      title: t("systemSpendTotal"),
      value: loading ? "..." : formatCurrency(stats?.totalSystemSpend || 0),
      change: "",
      isPositive: true,
      icon: DollarSign,
      bgColor: "bg-cyan-50",
      iconColor: "text-cyan-600",
    },
  ];

  return (
    <section
      aria-label="Admin statistics"
      className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 ${
        isArabic ? "text-right" : "text-left"
      }`}
    >
      {adminStats.map((stat, idx) => (
        <StatCard
          key={idx}
          title={stat.title}
          value={stat.value}
          change={stat.change}
          isPositive={stat.isPositive}
          icon={stat.icon}
          bgColor={stat.bgColor}
          iconColor={stat.iconColor}
        />
      ))}
    </section>
  );
};

export default AdminCards;
