import { useTranslation } from "react-i18next";

export default function SmartFinancialAdvisor({ 
  onViewFullReport, 
  onSetBudgetGoals,
  topCategory,
  topCategoryPct,
  diningDelta,
  recurringCount,
  recurringTotal 
}) {
  const { t } = useTranslation();
  
  // Generate dynamic insights based on real data
  const getInsights = () => {
    const insights = [];
    
    // Top category insight
    if (topCategory && topCategory !== "-") {
      insights.push({
        icon: getCategoryIcon(topCategory),
        title: t("advisor.top_category_title") || `${topCategory} Spending`,
        description: t("advisor.top_category_desc", { 
          category: topCategory, 
          percent: topCategoryPct || 0 
        }) || `${topCategory} accounts for ${topCategoryPct || 0}% of your spending this month.`
      });
    }
    
    // Dining budget insight
    if (diningDelta !== undefined) {
      const isUnderBudget = diningDelta > 0;
      insights.push({
        icon: "🥗",
        title: t("advisor.food_budget_title") || "Food Budget Status",
        description: isUnderBudget
          ? (t("advisor.food_under_budget", { amount: Math.abs(diningDelta).toFixed(2) }) || `You're $${Math.abs(diningDelta).toFixed(2)} under your food budget. Great job!`)
          : (t("advisor.food_over_budget", { amount: Math.abs(diningDelta).toFixed(2) }) || `You've exceeded your food budget by $${Math.abs(diningDelta).toFixed(2)}.`)
      });
    }
    
    // Recurring expenses insight
    if (recurringCount > 0) {
      insights.push({
        icon: "🔔",
        title: t("advisor.subscriptions_title") || "Subscriptions Review",
        description: t("advisor.subscriptions_desc", { 
          count: recurringCount, 
          total: recurringTotal?.toFixed(2) || "0.00" 
        }) || `You have ${recurringCount} recurring expense${recurringCount !== 1 ? 's' : ''} totaling $${recurringTotal?.toFixed(2) || "0.00"}/month.`
      });
    }
    
    // Default insight if no data
    if (insights.length === 0) {
      insights.push({
        icon: "📊",
        title: t("advisor.start_tracking_title") || "Start Tracking",
        description: t("advisor.start_tracking_desc") || "Upload receipts to get personalized financial insights and recommendations."
      });
    }
    
    return insights;
  };
  
  const getCategoryIcon = (category) => {
    const icons = {
      "Food & Dining": "🍽️",
      "Transport": "🚗",
      "Shopping": "🛍️",
      "Entertainment": "🎬",
      "Utilities": "💡",
      "Healthcare": "🏥",
      "Groceries": "🛒",
      "Other": "📦"
    };
    return icons[category] || "📊";
  };

  const insights = getInsights();

  return (
    <section className="bg-gradient-to-r from-purple-600 to-purple-500 text-white rounded-2xl p-8 mt-10 shadow-lg">
      <h3 className="text-xl font-semibold mb-6">
        {t("advisor.title") || "Smart Financial Advisor"}
      </h3>
      <p className="text-sm text-purple-100 mb-6">
        {t("advisor.subtitle") || "AI-powered insights for better spending"}
      </p>

      <div className="space-y-4">
        {insights.map((insight, index) => (
          <div 
            key={index}
            className="bg-white/10 backdrop-blur-lg p-4 rounded-lg border border-white/20"
          >
            <p className="text-sm font-medium text-white">
              {insight.icon} {insight.title}
            </p>
            <p className="text-xs text-purple-100 mt-1">
              {insight.description}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-col md:flex-row gap-4 mt-8">
        <button 
          onClick={onViewFullReport}
          className="w-full md:w-1/2 bg-white text-purple-600 py-3 rounded-lg font-medium hover:opacity-90 transition"
        >
          {t("advisor.view_report") || "View Full Report"}
        </button>
        <button 
          onClick={onSetBudgetGoals}
          className="w-full md:w-1/2 border border-white py-3 rounded-lg font-medium hover:bg-white/10 transition"
        >
          {t("advisor.set_budget") || "Set Budget Goals"}
        </button>
      </div>
    </section>
  );
}
