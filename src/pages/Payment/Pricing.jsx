import React, { useEffect, useState } from "react";
import { motion as Motion } from "framer-motion";
import { useTranslation } from "react-i18next";

import useDarkMode from "../../components/pricing/useDarkMode";
import { plans } from "../../components/pricing/plansData";
import PricingCard from "../../components/pricing/PricingCard";
import { subscriptionService } from "../../services/subscription.service";

const Pricing = () => {
  const { t, i18n } = useTranslation();
  const isArabic = i18n.language.startsWith("ar");
  const isDarkMode = useDarkMode();
  const [userSubscription, setUserSubscription] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSubscription = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        console.log("Pricing - No token, skipping subscription fetch");
        setLoading(false);
        return;
      }

      try {
        const response = await subscriptionService.getCurrentSubscription();
        // Response shape may be: { subscription: {...}, limits: {...} }
        console.log("Pricing - Subscription response:", response);
        const subscriptionObj = (response && response.subscription) || response;
        const limitsObj = response?.limits || null;
        setUserSubscription({ subscription: subscriptionObj, limits: limitsObj });
      } catch (error) {
        console.error("Failed to fetch subscription:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSubscription();
  }, []);

  const normalizePlan = (val) => (val || "").toLowerCase().replace(/\s+/g, "");

  return (
    <Motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.9 }}
      className={`min-h-screen py-40 px-4 sm:px-6 lg:px-8 font-sans transition-colors duration-300 ${
        isArabic ? "rtl" : "ltr"
      }`}
      style={{
        backgroundColor: isDarkMode ? "#111217" : "var(--bg-main)",
        color: "var(--text-main)",
      }}
    >
      <h1
        className="text-center mb-8 text-4xl"
        style={{ fontFamily: "var(--font-primary)", color: "var(--primary)" }}
      >
        {t("choosePlan")}{" "}
      </h1>

      <p
        className="text-center mb-8 text-xl"
        style={{
          fontFamily: "var(--font-secondary)",
          color: "var(--text-muted)",
        }}
      >
        {t("startManaging")}
      </p>

      <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {plans.map((plan) => {
          const currentPlanValue =
            userSubscription?.subscription?.plan || userSubscription?.plan || userSubscription;
          const isCurrentPlan =
            normalizePlan(currentPlanValue) === normalizePlan(plan.type) ||
            normalizePlan(currentPlanValue) === normalizePlan(plan.legacyKey);
          return (
            <PricingCard
              key={plan.type}
              plan={plan}
              userSubscription={userSubscription}
              isCurrentPlan={isCurrentPlan}
            />
          );
        })}
      </div>
    </Motion.div>
  );
};

export default Pricing;
