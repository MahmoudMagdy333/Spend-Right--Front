import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion as Motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { XCircleIcon } from '@heroicons/react/24/solid';

const SubscriptionCancel = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-50 dark:from-gray-900 dark:to-gray-800 p-4">
      <Motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8 max-w-md w-full text-center"
      >
        <Motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
        >
          <XCircleIcon className="w-24 h-24 mx-auto text-orange-500 mb-6" />
        </Motion.div>

        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
          {t('payment.subscription_cancelled')}
        </h1>

        <p className="text-gray-600 dark:text-gray-300 mb-8">
          {t('payment.subscription_cancel_message')}
        </p>

        <div className="space-y-3">
          <button
            onClick={() => navigate('/pricing')}
            className="w-full bg-purple-600 hover:bg-purple-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors"
          >
            {t('payment.view_plans')}
          </button>

          <button
            onClick={() => navigate('/dashboard')}
            className="w-full bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-900 dark:text-white font-semibold py-3 px-6 rounded-lg transition-colors"
          >
            {t('payment.back_to_dashboard')}
          </button>
        </div>
      </Motion.div>
    </div>
  );
};

export default SubscriptionCancel;
