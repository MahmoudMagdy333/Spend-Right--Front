import { useAppContext } from "@/contexts/useAppContext";
import React, { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { notificationService } from "../services/notification.service";

const NotificationsMenu = ({ onClose, onRefreshCount, onOpenAll }) => {
  const { t, i18n } = useTranslation();
  const { theme } = useAppContext();
  const isArabic = i18n.language === "ar";
  
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const response = await notificationService.getNotifications({ limit: 10 });
      console.log('📬 Notifications response:', response);
      const notifs = response.data?.notifications || response.notifications || [];
      console.log('📬 Parsed notifications:', notifs);
      
      // Log each notification type
      notifs.forEach((n, i) => {
        console.log(`  [${i}] Type: ${n.type} | Message: ${n.message}`);
      });
      
      setNotifications(notifs);
      setError(null);
    } catch (err) {
      console.error('Failed to load notifications:', err);
      setError('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsSeen = async (notificationId) => {
    try {
      await notificationService.markAsSeen([notificationId]);
      // Update local state
      setNotifications(prev => 
        prev.map(n => n._id === notificationId ? { ...n, seen: true } : n)
      );
      // Refresh badge count immediately
      onRefreshCount?.();
    } catch (err) {
      console.error('Failed to mark as seen:', err);
    }
  };

  const handleMarkAllAsSeen = async () => {
    try {
      await notificationService.markAllAsSeen();
      // Update local state
      setNotifications(prev => prev.map(n => ({ ...n, seen: true })));
      // Refresh badge count immediately
      onRefreshCount?.();
    } catch (err) {
      console.error('Failed to mark all as seen:', err);
    }
  };

  const handleDeleteNotification = async (notificationId) => {
    try {
      await notificationService.deleteNotification(notificationId);
      // Remove from local state
      setNotifications(prev => prev.filter(n => n._id !== notificationId));
      // Refresh badge count immediately
      onRefreshCount?.();
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'create':
        return '✅';
      case 'update':
        return '📝';
      case 'delete':
        return '🗑️';
      case 'reminder':
        return '⏰';
      default:
        return '📄';
    }
  };

  const getNotificationLink = (notification) => {
    if (notification.metadata?.receiptId || notification.receiptId) {
      return `/receipts`;
    }
    return '#';
  };

  const translateNotificationMessage = (notification) => {
    // If backend provided a messageKey use it directly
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

      return t(notification.messageKey, paramsForT);
    }

    // Try to parse the message to extract known English patterns (backwards compatibility)
    const message = notification.message || '';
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

    // Subscription activated fallback
    const subMatch = message.match(/Your (.+?) subscription is now active/i);
    if (subMatch) {
      const rawPlan = subMatch[1];
      const planId = rawPlan.toLowerCase().replace(/\s+/g, '_');
      const localizedPlan = t(`plans.${planId}`);
      return t('notification_messages.subscription_activated', { plan: localizedPlan });
    }

    // Receipt-related patterns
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

    // Payment failed fallback
    if (/couldn.?t process your payment/i.test(message)) {
      return t('notification_messages.payment_failed');
    }

    // Return original message if no pattern matches
    return message;
  };

  const formatDate = (dateString) => {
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
      const locale = isArabic ? 'ar-SA-u-ca-gregory' : 'en-US';
      return date.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
    }
  };

  return (
    <div
      className={`absolute ${
        isArabic ? "left-0" : "right-0"
      } mt-2 w-80 rounded-lg shadow-lg z-50 ${
        theme === "light"
          ? "bg-white text-slate-900"
          : "bg-dark-gray text-white"
      }`}
      style={{
        border:
          theme === "light" ? "1px solid #e5e7eb" : "1px solid #4b5563",
      }}
    >
      {/* Header */}
      <div
        className={`flex items-center justify-between p-4 border-b ${
          theme === "light" ? "border-gray-200" : "border-gray-600"
        }`}
      >
        <h3 className="font-semibold text-lg">
          {t("notifications")}
        </h3>
        {notifications.some(n => !n.seen) && (
          <button
            onClick={handleMarkAllAsSeen}
            className="text-sm text-purple-pastel hover:text-purple-shiny transition-colors"
          >
            {t("notifications_menu.mark_all_read")}
          </button>
        )}
      </div>

      {/* Notifications List */}
      <div className="max-h-96 overflow-y-auto">
        {loading ? (
          <div className={`p-8 text-center ${
            theme === "light" ? "text-gray-600" : "text-gray-400"
          }`}>
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-pastel mx-auto"></div>
            <p className="mt-2">{t("notifications_menu.loading")}</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-red-500">{error}</p>
            <button
              onClick={loadNotifications}
              className="mt-2 text-sm text-purple-pastel hover:text-purple-shiny transition-colors"
            >
              {t("notifications_menu.retry")}
            </button>
          </div>
        ) : notifications.length === 0 ? (
          <div className={`p-8 text-center ${
            theme === "light" ? "text-gray-600" : "text-gray-400"
          }`}>
            <p>{t("notifications_menu.no_notifications")}</p>
          </div>
        ) : (
          notifications.map((notification) => (
            <div
              key={notification._id}
              className={`p-4 border-b transition-colors ${
                theme === "light"
                  ? "border-gray-200 hover:bg-gray-50"
                  : "border-gray-600 hover:bg-medium-gray"
              } ${!notification.seen ? (theme === "light" ? 'bg-purple-100' : 'bg-purple-pastel bg-opacity-10') : ''}`}
            >
              <div className="flex items-start space-x-3">
                <span className="text-2xl shrink-0">
                  {getNotificationIcon(notification.type)}
                </span>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${!notification.seen ? 'font-semibold' : ''}`}>
                    {translateNotificationMessage(notification)}
                  </p>
                  <p
                    className={`text-xs mt-1 ${
                      theme === "light" ? "text-gray-500" : "text-gray-400"
                    }`}
                  >
                    {formatDate(notification.createdAt)}
                  </p>
                  {(notification.metadata?.receiptId || notification.receiptId) && (
                    <Link
                      to={getNotificationLink(notification)}
                      onClick={() => {
                        handleMarkAsSeen(notification._id);
                        onClose?.();
                      }}
                      className="text-xs text-purple-pastel hover:text-purple-shiny mt-1 inline-block"
                    >
                      {t("notifications_menu.view_receipt")} →
                    </Link>
                  )}
                </div>
                <div className="flex flex-col space-y-1">
                  {!notification.seen && (
                    <button
                      onClick={() => handleMarkAsSeen(notification._id)}
                      className="text-xs text-purple-pastel hover:text-purple-shiny"
                      title={t("notifications_menu.mark_as_read")}
                    >
                      ✓
                    </button>
                  )}
                  <button
                    onClick={() => handleDeleteNotification(notification._id)}
                    className="text-xs text-red-500 hover:text-red-700"
                    title={t("notifications_menu.delete")}
                  >
                    ×
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      {notifications.length > 0 && (
        <div
          className={`p-3 text-center border-t ${
            theme === "light" ? "border-gray-200" : "border-gray-600"
          }`}
        >
          <button
            onClick={() => { onClose?.(); onOpenAll?.(); }}
            className="text-sm text-purple-pastel hover:text-purple-shiny transition-colors"
          >
            {t("notifications_menu.view_all")}
          </button>
        </div>
      )}
    </div>
  );
};

export default NotificationsMenu;