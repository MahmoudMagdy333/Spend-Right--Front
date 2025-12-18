import React, { useEffect, useState } from "react";
import { X, Loader2 } from "lucide-react";
import { useAppContext } from "@/contexts/useAppContext";
import { useTranslation } from "react-i18next";
import { adminService } from "@/services/admin.service";
import { Button } from "@/components/ui/button";

export default function ViewAllUsersModal({ isOpen, onClose, onEdit }) {
  const { theme } = useAppContext();
  const { t } = useTranslation();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const getPlanLabel = (plan) => {
    const p = (plan || '').toString().toLowerCase();
    const map = {
      'free': 'Free',
      'classic consumer': 'ClassicConsumer',
      'classic customer': 'ClassicConsumer',
      'premium consumer': 'PremiumConsumer',
      'premium customer': 'PremiumConsumer',
      'consumer-premium': 'PremiumConsumer',
      'specialized business': 'SpecializedBusiness',
    };
    const key = map[p] || 'Free';
    return t(`usersTable.plan${key}`);
  };

  useEffect(() => {
    if (!isOpen) return;
    const load = async () => {
      setLoading(true);
      try {
        const res = await adminService.getAllUsers();
        const list = res?.users || res || [];
        setUsers(list);
      } catch (err) {
        console.error("Failed to load users:", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className={`max-w-4xl w-full mx-4 rounded-xl shadow-2xl ${theme === 'light' ? 'bg-white' : 'bg-dark-gray'} p-4 max-h-[80vh] overflow-auto`}>
        <div className="flex items-center justify-between mb-4">
          <h3 className={`text-lg font-semibold ${theme === 'light' ? 'text-slate-900' : 'text-white'}`}>
            {t('usersTable.viewAllUsers')}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X className="h-5 w-5" />
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-40">
            <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
          </div>
        ) : users.length === 0 ? (
          <div className="py-8 text-center text-slate-500">{t('usersTable.noUsers')}</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left p-3">{t('usersTable.name')}</th>
                <th className="text-left p-3">{t('usersTable.email')}</th>
                <th className="text-left p-3">{t('usersTable.role')}</th>
                <th className="text-left p-3">{t('usersTable.plan') || 'Plan'}</th>
                <th className="text-left p-3">{t('usersTable.registeredDate')}</th>
                <th className="text-left p-3">{t('usersTable.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id || u._id} className="border-b last:border-0">
                  <td className="p-3 font-medium">{u.name || u.fullName || '-'}</td>
                  <td className="p-3 text-slate-500">{u.email || '-'}</td>
                  <td className="p-3">{t(`usersTable.role${(u.role||'User').charAt(0).toUpperCase() + (u.role||'user').slice(1)}`)}</td>
                  <td className="p-3">{getPlanLabel(u.subscription?.plan || u.activePlan)}</td>
                  <td className="p-3 text-slate-500">{new Date(u.createdAt || u.registeredAt || Date.now()).toLocaleDateString()}</td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      <Button size="sm" variant="ghost" onClick={() => onEdit && onEdit(u)}>
                        {t('view') || 'View'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
