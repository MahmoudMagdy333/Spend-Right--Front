
import React, { useEffect, useState } from "react";
import { motion as Motion } from "framer-motion";
import { CheckIcon, ClockIcon } from "@heroicons/react/24/solid";
import { useTranslation } from "react-i18next";
import useDarkMode from "../pricing/useDarkMode";
import { useNavigate } from "react-router-dom";
import { subscriptionService } from "../../services/subscription.service";

const PricingCard = ({ plan, userSubscription, isCurrentPlan }) => {
  const { t, i18n } = useTranslation();
  const isArabic = i18n.language.startsWith("ar");
  const isDarkMode = useDarkMode();
  const navigate = useNavigate();
  const [daysRemaining, setDaysRemaining] = useState(null);
  const [isTrialExpired, setIsTrialExpired] = useState(false);
  const [countdownText, setCountdownText] = useState(null);

  const handleSelectPlan = async () => {
    try {
      // Check if user is authenticated
      const token = localStorage.getItem("token");
      if (!token) {
        alert(t("please_login_first") || "Please login to subscribe");
        navigate("/login");
        return;
      }

      // Normalize plan type (handle legacy 'customer' vs 'consumer') and create checkout session
      const normalizedPlan = (plan.type || "").toString().replace(/customer/gi, "consumer");
      const { sessionId, url } = await subscriptionService.createCheckoutSession(normalizedPlan);
      
      if (url) {
        // Redirect to Stripe checkout
        window.location.href = url;
      } else {
        throw new Error("No checkout URL returned");
      }
    } catch (err) {
      console.error("Checkout error:", err);
      const errorMsg = err.response?.data?.message || err.message || t("something_went_wrong");
      alert(errorMsg);
    }
  };
  const {
    type,
    monthlyPrice,
    billingKey,
    isPopular,
    buttonTextKey,
    features,
  } = plan;

  const subscriptionObj = userSubscription?.subscription || userSubscription;
  const limitsObj = userSubscription?.limits || {};

  // Calculate days remaining for trial (30 days from subscription start)
  // Update every second for live countdown
  useEffect(() => {
    if (!isCurrentPlan) {
      setDaysRemaining(null);
      setCountdownText(null);
      return;
    }

    // Determine start date and force a 30-days window from subscription start
    const startDateValue = new Date(
      subscriptionObj?.currentPeriodStart || subscriptionObj?.createdAt || subscriptionObj?.updatedAt || Date.now()
    );

    const endDateValue = new Date(startDateValue.getTime() + 30 * 24 * 60 * 60 * 1000);

    const updateCountdown = () => {
      const now = new Date();
      const diffTime = new Date(endDateValue) - now;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays <= 0) {
        setIsTrialExpired(true);
        setDaysRemaining(0);
        setCountdownText(t("trial_expired"));
      } else {
        setIsTrialExpired(false);
        setDaysRemaining(diffDays);

        const totalSeconds = Math.max(Math.floor(diffTime / 1000), 0);
        const days = Math.floor(totalSeconds / 86400);
        const hours = Math.floor((totalSeconds % 86400) / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        const pad = (v) => String(v).padStart(2, "0");
        setCountdownText(`${days}d ${pad(hours)}:${pad(minutes)}:${pad(seconds)}`);
      }
    };

    updateCountdown();
    const interval = setInterval(updateCountdown, 1000);

    return () => clearInterval(interval);
  }, [isCurrentPlan, userSubscription, t]);
  const currentPrice = monthlyPrice;

  const isProPlan = type === "Premium Consumer" || type === "Premium Customer";

  const isSpecialStyle = isDarkMode ? !isProPlan : isProPlan;
  const isProInDarkMode = isDarkMode && isProPlan;

  let cardBg, textColor, borderColor, headerBg, btnBg, btnText;

  if (isSpecialStyle) {
    cardBg = "var(--color-dark-blue-card)";
    textColor = "#ffffff";
    borderColor = "var(--color-dark-blue-card)";
    headerBg = "var(--color-dark-blue-header)";

    if (isDarkMode) {
      btnBg = "#000000";
      btnText = "#ffffff";
    } else {
      btnBg = "var(--color-light-gray-bg)";
      btnText = "var(--text-main)";
    }
  } else if (isProInDarkMode) {
    cardBg = "var(--color-light-gray-bg)";
    textColor = "#000000";
    borderColor = "var(--color-light-gray-bg)";
    headerBg = "rgba(0,0,0,0.05)";
    btnBg = "#000000";
    btnText = "#ffffff";
  } else {
    cardBg = "var(--bg-card)";
    textColor = "var(--text-main)";
    borderColor = "var(--color-card-border)";
    headerBg = "var(--bg-secondary)";
    btnBg = "var(--color-dark-blue-header)";
    btnText = "var(--text-inverse)";
  }

  return (
    <>
      <Motion.div
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ scale: 1.03 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        style={{
          background: cardBg,
          color: textColor,
        }}
        dir={isArabic ? "rtl" : "ltr"}
        className={`relative flex flex-col rounded-xl border shadow-xl ${
          isArabic ? "rtl" : "ltr"
        } ${
          isCurrentPlan
            ? "ring-4 ring-indigo-500 dark:ring-purple-500 ring-offset-2 ring-offset-background shadow-2xl"
            : ""
        }`}
      >
        <div
          className="absolute inset-0 rounded-xl pointer-events-none border"
          style={{ borderColor: isCurrentPlan ? "var(--color-card-border, #6366f1)" : borderColor }}
        ></div>
        {isPopular && (
          <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 text-xs font-semibold rounded-full bg-yellow-300 text-black z-10">
            {t("popular")}
          </div>
        )}

        {isCurrentPlan && ["Classic Consumer","Premium Consumer","Specialized Business"].includes(type) && (
          <div className="absolute top-2 right-2 flex items-center gap-1.5 px-2 py-1 text-xs font-semibold rounded-full bg-indigo-600 text-white dark:bg-purple-600 dark:text-white z-10 shadow-md max-w-[140px]">
            <ClockIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate text-[10px] sm:text-xs">{countdownText || t("payment.current_plan")}</span>
          </div>
        )}

        <div
          className={`py-6 px-8 rounded-t-xl`}
          style={{
            background: headerBg,
            color: textColor,
          }}
        >
          <Motion.h3
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-lg font-semibold uppercase tracking-wider font-600"
            style={{ fontFamily: "var(--font-primary)" }}
          >
            {t(type)}
          </Motion.h3>
        </div>

        <div
          className={`px-8 py-6 flex flex-col items-start ${
            isArabic ? "text-right" : "text-left"
          }`}
        >
          <Motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-5xl font-extrabold"
            style={{ color: textColor }}
          >
            {currentPrice}
          </Motion.div>
          <p
            className="mt-1 text-sm font-500"
            style={{
              fontFamily: "var(--font-primary)",
              color: textColor,
            }}
          >
            {t(billingKey)}
          </p>

          {/* Trial Countdown for Current Plan */}
          {isCurrentPlan && daysRemaining !== null && ["Classic Consumer","Premium Consumer","Specialized Business"].includes(type) && (
            <div className="mt-4 w-full">
              {isTrialExpired ? (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200">
                  <ClockIcon className="w-5 h-5" />
                  <span className="text-sm font-semibold">{t("trial_expired")}</span>
                </div>
              ) : (
                <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700">
                  <ClockIcon className="w-5 h-5 text-indigo-600 dark:text-purple-400" />
                  <div className="flex flex-col">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                      {t("days_remaining_label")}
                    </span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {countdownText}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
          {/* Free plan: show quota refresh date only after first upload */}
          {isCurrentPlan && type === "free" && limitsObj?.nextResetDate && (
            <div className="mt-4 w-full">
              <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700">
                <ClockIcon className="w-5 h-5 text-indigo-600 dark:text-purple-400" />
                <div className="flex flex-col">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                    {t("quotaRefreshOn")}
                  </span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {new Intl.DateTimeFormat(i18n.language, { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(limitsObj.nextResetDate))}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <ul className="grow px-8 pb-8 space-y-3">
          {features.map((feature, index) => (
            <Motion.li
              key={index}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: index * 0.1 }}
              className={`flex items-start text-sm font-600 ${
                isArabic ? "flex-row text-right" : "flex-row text-left"
              }`}
              style={{
                fontFamily: "var(--font-secondary)",
                color: textColor,
              }}
            >
              {feature.type === "check" && (
                <CheckIcon
                  className={`w-5 h-5 mt-0.5 ${
                    isArabic ? "ml-2" : "mr-2"
                  } text-green-500`}
                />
              )}
              <span className={isArabic ? "text-right" : "text-left"}>
                {t(feature.textKey)}
              </span>
            </Motion.li>
          ))}
        </ul>

        <Motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="p-8 pt-0"
        >
          {/* Hide button for free plan since it's the default */}
          {type !== "free" && (
            <button
              onClick={handleSelectPlan}
              style={{
                backgroundColor: btnBg,
                color: btnText,
              }}
              className="w-full py-3 rounded-lg font-semibold hover:bg-opacity-90 transition-colors"
            >
              {t(buttonTextKey)}
            </button>
          )}
        </Motion.div>
      </Motion.div>
    </>
  );
};
export default PricingCard;
