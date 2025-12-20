import React, { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAppContext } from "@/contexts/useAppContext";
import { notificationService } from "@/services/notification.service";
import { Link } from "react-router-dom";

export default function NotificationsModal({ isOpen, onClose, onRefreshCount }) {
  const { t, i18n } = useTranslation();
  const { theme } = useAppContext();
  const isRTL = i18n.language?.startsWith("ar");

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setPage(1);
      setNotifications([]);
      loadNotifications(1);
    }
  }, [isOpen]);

  const loadNotifications = async (pageToLoad = 1) => {
    try {
      setLoading(true);
      setError(null);
      // Load a reasonably large page to show "all" notifications in modal
      const res = await notificationService.getNotifications({ page: pageToLoad, limit: 50 });
      const notifs = res.data?.notifications || res.notifications || [];
      setNotifications((prev) => (pageToLoad === 1 ? notifs : [...prev, ...notifs]));
      setHasMore((notifs?.length || 0) >= 50);
      setPage(pageToLoad);
    } catch (err) {
      console.error("Failed to load notifications for modal:", err);
      setError(t("notifications_menu.loading") || "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAllAsSeen = async () => {
    try {
      await notificationService.markAllAsSeen();
      setNotifications((prev) => prev.map((n) => ({ ...n, seen: true })));
      onRefreshCount?.();
    } catch (err) {
      console.error("Failed to mark all as seen:", err);
    }
  };

  const handleMarkAsSeen = async (id) => {
    try {
      await notificationService.markAsSeen([id]);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, seen: true } : n)));
      onRefreshCount?.();
    } catch (err) {
      console.error("Failed to mark as seen:", err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await notificationService.deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
      onRefreshCount?.();
    } catch (err) {
      console.error("Failed to delete notification:", err);
    }
  };

  // Helper: render localized notification message
  const renderMessage = (notification) => {
    // Prefer explicit localization keys sent from backend
    if (notification.messageKey) {
      const params = notification.messageParams || notification.metadata || {};
      const paramsForT = { ...params };

      // Localize plan name if a planId is provided
      if (paramsForT.planId) {
        paramsForT.plan = t(`plans.${paramsForT.planId}`);
      }

      // Format amount as currency for display
      if (paramsForT.amount !== undefined && paramsForT.amount !== null) {
        const amt = Number(paramsForT.amount);
        if (!isNaN(amt)) {
          paramsForT.amount = new Intl.NumberFormat(i18n.language, { style: 'currency', currency: 'USD' }).format(amt);
        }
      }

      try {
        return t(notification.messageKey, paramsForT);
      } catch (e) {
        // fallback to message if translation key missing
        return notification.message || "";
      }
    }

    // Backwards compatibility: parse English message patterns
    const message = notification.message || "";
    const metadata = notification.metadata || {};

    // Payment success pattern: "Your payment of $19.99 for Premium Consumer has been processed successfully"
    const paymentMatch = message.match(/Your payment of \$?([0-9,\.]+) for (.+?) has been processed successfully/i);
    if (paymentMatch) {
      const rawAmount = paymentMatch[1];
      const rawPlan = paymentMatch[2];
      const planId = rawPlan.toLowerCase().replace(/\s+/g, '_');
      const localizedPlan = t(`plans.${planId}`);
      const formattedAmount = (() => {
        const n = Number((rawAmount || '').replace(/,/g, ''));
        return isNaN(n) ? rawAmount : new Intl.NumberFormat(i18n.language, { style: 'currency', currency: 'USD' }).format(n);
      })();

      return t('notification_messages.payment_success', { amount: formattedAmount, plan: localizedPlan });
    }

    const createdMatch = message.match(/Receipt from (.+?) \(\$(.+?)\) has been successfully processed/);
    const updatedMatch = message.match(/Receipt from (.+?) \(\$(.+?)\) has been updated/);
    const deletedMatch = message.match(/Receipt from (.+?) \(\$(.+?)\) has been deleted/);

    if (createdMatch) {
      return t('notification_messages.receipt_created', {
        merchant: metadata.merchantName || createdMatch[1],
        amount: metadata.amount || createdMatch[2]
      });
    } else if (updatedMatch) {
      return t('notification_messages.receipt_updated', {
        merchant: metadata.merchantName || updatedMatch[1],
        amount: metadata.amount || updatedMatch[2]
      });
    } else if (deletedMatch) {
      return t('notification_messages.receipt_deleted', {
        merchant: metadata.merchantName || deletedMatch[1],
        amount: metadata.amount || deletedMatch[2]
      });
    }

    // Subscription activated fallback
    const subMatch = message.match(/Your (.+?) subscription is now active/i);
    if (subMatch) {
      const rawPlan = subMatch[1];
      const planId = rawPlan.toLowerCase().replace(/\s+/g, '_');
      const localizedPlan = t(`plans.${planId}`);
      return t('notification_messages.subscription_activated', { plan: localizedPlan });
    }

    // Payment failed fallback
    if (/couldn.?t process your payment/i.test(message)) {
      return t('notification_messages.payment_failed');
    }

    // Fallback to raw message
    return message;
  };

  // Helper: localized relative date label
  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now - date) / (1000 * 60 * 60);

    if (diffInHours < 1) {
      const diffInMinutes = Math.floor(diffInHours * 60);
      return diffInMinutes <= 1 ? t("notifications_menu.just_now") : t("notifications_menu.minutes_ago", { count: diffInMinutes });
    } else if (diffInHours < 24) {
      const hours = Math.floor(diffInHours);
      return hours === 1 ? t("notifications_menu.hour_ago") : t("notifications_menu.hours_ago", { count: hours });
    } else if (diffInHours < 48) {
      return t("notifications_menu.yesterday");
    } else {
      // Use Gregorian months for Arabic by specifying the 'u-ca-gregory' extension
      const locale = i18n.language === 'ar' ? 'ar-SA-u-ca-gregory' : 'en-US';
      return date.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div
        className={`relative w-full mx-4 rounded-2xl shadow-2xl max-w-3xl overflow-hidden ${
          theme === "dark" ? "bg-gray-800 border border-gray-700 text-white" : "bg-white"
        }`}
        dir={isRTL ? "rtl" : "ltr"}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`flex items-center justify-between p-4 border-b ${theme === "light" ? "border-gray-200" : "border-gray-600"}`}>
          <h2 className={`text-lg font-semibold ${theme === "dark" ? "text-white" : "text-gray-900"}`}>
            {t("notifications_modal.title") || "All Notifications"}
          </h2>
          <div className="flex items-center gap-3">
            <button
              onClick={handleMarkAllAsSeen}
              className="text-sm text-purple-pastel hover:text-purple-shiny"
            >
              {t("notifications_menu.mark_all_read")}
            </button>
            <button
              onClick={onClose}
              className={`p-2 rounded-lg transition-colors ${
                theme === "dark" ? "hover:bg-gray-700 text-gray-300" : "hover:bg-gray-100 text-gray-500"
              }`}
              aria-label={t("notifications_modal.close")}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="max-h-[60vh] sm:max-h-[70vh] overflow-y-auto">
          {loading ? (
            <div className="p-6 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-pastel mx-auto" />
              <p className="mt-2 text-sm text-gray-500">{t("notifications_menu.loading")}</p>
            </div>
          ) : error ? (
            <div className="p-6 text-center">
              <p className="text-red-500">{error}</p>
              <button onClick={() => loadNotifications(1)} className="mt-2 text-sm text-purple-pastel hover:text-purple-shiny">
                {t("notifications_menu.retry")}
              </button>
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-6 text-center text-gray-500">{t("notifications_menu.no_notifications")}</div>
          ) : (
            <div className="space-y-2 p-3">
              {notifications.map((notification) => (
                <div
                  key={notification._id}
                  className={`p-3 rounded-lg border ${
                    theme === "light" ? "border-gray-200 hover:bg-gray-50" : "border-gray-600 hover:bg-medium-gray"
                  } ${!notification.seen ? (theme === "light" ? "bg-purple-50" : "bg-purple-pastel bg-opacity-10") : ""}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${!notification.seen ? "font-semibold" : ""}`}>{renderMessage(notification)}</p>
                      <p className={`text-xs mt-1 ${theme === "light" ? "text-gray-500" : "text-gray-400"}`}>{formatDate(notification.createdAt)}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      {!notification.seen && (
                        <button onClick={() => handleMarkAsSeen(notification._id)} className="text-xs text-purple-pastel hover:text-purple-shiny">
                          ✓
                        </button>
                      )}
                      <button onClick={() => handleDelete(notification._id)} className="text-xs text-red-500 hover:text-red-700">×</button>
                    </div>
                  </div>
                </div>
              ))}

              {hasMore && (
                <div className="text-center">
                  <button onClick={() => loadNotifications(page + 1)} className="mt-3 text-sm text-purple-pastel hover:text-purple-shiny">
                    {t("notifications_modal.load_more") || "Load more"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className={`p-4 text-right border-t ${theme === "light" ? "border-gray-200" : "border-gray-600"}`}>
          <button onClick={onClose} className="text-sm text-gray-500 hover:text-gray-700">
            {t("notifications_modal.close") || "Close"}
          </button>
        </div>
      </div>
    </div>
  );
}
