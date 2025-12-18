import React from 'react';
import { useAppContext } from '@/contexts/useAppContext';
import { useTranslation } from 'react-i18next';

export default function TrendIndicator({ value = 0, text = null }) {
  const { t } = useTranslation();
  const { theme } = useAppContext();
  const arrow = value >= 0 ? '↑' : '↓';
  const pct = Math.abs(Number(value)).toFixed(1);
  const display = text || `${arrow} ${value >= 0 ? '+' : '-'}${pct}% ${t('fromLastMonth')}`;
  const colorClass = value >= 0 ? 'text-emerald-600' : 'text-red-600';

  return (
    <div className={`text-sm flex items-center gap-2 ${theme === 'dark' ? '' : ''}`}>
      <span className={`${colorClass} font-medium`}>{display}</span>
    </div>
  );
}
