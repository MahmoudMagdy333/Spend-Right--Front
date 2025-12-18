import { Badge } from "@/components/ui/badge";
import { Eye, Edit, Trash2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/useToast";
import Toast from "@/components/Toast";
import { ConfirmDialog, DetailModal, EditModal } from "@/components/Modals";
import { useTranslation } from "react-i18next";
import { receiptService } from "@/services/receipt.service";
import { useAppContext } from "@/contexts/useAppContext";

const categoryColors = {
  Groceries: "bg-green-50 text-green-600 dark:bg-green-900/20 dark:text-green-400",
  Restaurant: "bg-orange-50 text-orange-600 dark:bg-orange-900/20 dark:text-orange-400",
  Shopping: "bg-purple-50 text-purple-600 dark:bg-purple-900/20 dark:text-purple-400",
  Transportation: "bg-blue-50 text-blue-600 dark:bg-blue-900/20 dark:text-blue-400",
  Entertainment: "bg-pink-50 text-pink-600 dark:bg-pink-900/20 dark:text-pink-400",
  Utilities: "bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400",
  Healthcare: "bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400",
  Education: "bg-indigo-50 text-indigo-600 dark:bg-indigo-900/20 dark:text-indigo-400",
  Other: "bg-gray-50 text-gray-600 dark:bg-gray-900/20 dark:text-gray-400",
};

const statusColors = {
  Completed: "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400",
  Pending: "bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400",
  Processed: "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400",
  Processing: "bg-amber-50 text-amber-600 dark:bg-amber-900/20 dark:text-amber-400",
  Failed: "bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400",
};

export function RecentSalesTable({ receipts = [], loading = false }) {
  const { t, i18n } = useTranslation();
  const { theme } = useAppContext();
  const { toasts, showToast, removeToast } = useToast();
  const isRTL = i18n.language.startsWith("ar");

  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [selectedSale, setSelectedSale] = useState(null);

  const getCategoryTranslationKey = (category) => {
    const map = {
      groceries: 'cat_groceries',
      grocery: 'cat_groceries',
      'food & dining': 'cat_food',
      restaurant: 'cat_food',
      food: 'cat_food',
      dining: 'cat_food',
      shopping: 'cat_shopping',
      transportation: 'cat_transport',
      entertainment: 'cat_entertainment',
      utilities: 'cat_utilities',
      healthcare: 'cat_healthcare',
      education: 'cat_education',
      other: 'other'
    };
    if (!category) return 'other';
    const key = category.toString().trim().toLowerCase();
    return map[key] || 'other';
  };

  const getStatusTranslationKey = (status) => {
    if (!status) return 'pending';
    const key = status.toString().trim().toLowerCase();
    // Map received status values to translation keys
    const map = {
      processed: 'processed',
      processing: 'processing',
      pending: 'pending',
      failed: 'failed',
    };
    return map[key] || 'pending';
  };

  const formatReceiptForDisplay = (receipt) => {
    // Extract merchant name - handle both string and object cases
    let merchantName = t('unknown') || "Unknown Merchant";
    if (receipt?.merchantName) {
      merchantName = typeof receipt.merchantName === 'string' 
        ? receipt.merchantName 
        : receipt.merchantName.name || "Unknown Merchant";
    } else if (receipt?.merchant) {
      merchantName = typeof receipt.merchant === 'string' 
        ? receipt.merchant 
        : receipt.merchant.name || "Unknown Merchant";
    }
    
    return {
      id: receipt._id || `local-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      customer: (merchantName && merchantName.trim()) ? String(merchantName) : (t('unknown') || 'Unknown'),
      date: new Date(receipt.createdAt || receipt.date).toLocaleDateString(),
      rawDate: receipt.createdAt || receipt.date,
      category: receipt.category || "Other",
      amount: new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: receipt.currency || 'USD'
      }).format(receipt.total || 0),
      status: receipt.status || "Pending",
      rawData: receipt
    };
  };

  const displayReceipts = (receipts || []).filter(r => r && r._id).map(formatReceiptForDisplay);
  const [localReceipts, setLocalReceipts] = useState(displayReceipts);

  useEffect(() => {
    setLocalReceipts(displayReceipts);
  }, [receipts]);

  const handleView = (sale) => {
    setSelectedSale(sale);
    setShowDetailModal(true);
  };

  const handleEdit = (sale) => {
    setSelectedSale(sale);
    setShowEditModal(true);
  };

  const normalizeCategoryToBackend = (category) => {
    if (!category) return 'Other';
    const k = category.toString().trim().toLowerCase();
    // Map UI categories to backend enum values
    const map = {
      'groceries': 'Groceries',
      'grocery': 'Groceries',
      'restaurant': 'Food & Dining',
      'food': 'Food & Dining',
      'dining': 'Food & Dining',
      'shopping': 'Shopping',
      'transport': 'Transport',
      'transportation': 'Transport',
      'entertainment': 'Entertainment',
      'utilities': 'Utilities',
      'healthcare': 'Healthcare',
      'other': 'Other',
      'business': 'Other'
    };
    return map[k] || 'Other';
  };

  const normalizeStatusToBackend = (status) => {
    if (!status) return 'Pending';
    const k = status.toString().trim().toLowerCase();
    const map = {
      'processed': 'Processed',
      'processing': 'Processing',
      'pending': 'Pending',
      'failed': 'Failed',
      'completed': 'Processed',
      'cancelled': 'Failed',
      'canceled': 'Failed'
    };
    return map[k] || 'Pending';
  };

  const handleSaveEdit = async (formData) => {
    try {
      // Prepare payload for backend update
      const updatePayload = {
        merchant: { name: formData.customer },
        total: parseFloat(String(formData.amount).replace(/[^0-9.-]/g, "")) || 0,
        date: new Date(formData.date).toISOString(),
        category: normalizeCategoryToBackend(formData.category),
        status: normalizeStatusToBackend(formData.status),
      };

      // If we have an ID (from backend) attempt to persist change
      if (selectedSale?.rawData?._id) {
        const updated = await receiptService.updateReceipt(selectedSale.rawData._id, updatePayload);
        // Update local receipts with returned/updated values when available
        const updatedReceipt = updated || { ...selectedSale.rawData, ...updatePayload };
        const updatedFormatted = formatReceiptForDisplay(updatedReceipt);
        setLocalReceipts((prev) => prev.map((r) => (r.id === selectedSale.id ? updatedFormatted : r)));
        setSelectedSale(updatedFormatted);
      } else {
        // For local/mock data, just update local receipts
        const updatedFormatted = {
          ...selectedSale,
          customer: formData.customer,
          amount: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(parseFloat(String(formData.amount).replace(/[^0-9.-]/g, "")) || 0),
          category: normalizeCategoryToBackend(formData.category),
          status: normalizeStatusToBackend(formData.status),
        };
        setLocalReceipts((prev) => prev.map((r) => (r.id === selectedSale.id ? updatedFormatted : r)));
        setSelectedSale(updatedFormatted);
      }

      showToast(
        t("recentSales.updated", { customer: formData.customer }),
        "success",
        3000
      );
    } catch (err) {
      console.error("Failed to update sale:", err);
      const message = err.response?.data?.message || err.message || t("failed_edit");
      showToast(message, "error");
    } finally {
      setShowEditModal(false);
    }
  };

  const handleDelete = (sale) => {
    setSelectedSale(sale);
    setShowConfirmDialog(true);
  };

  const confirmDelete = () => {
    showToast(
      t("recentSales.deleted", { customer: selectedSale.customer }),
      "delete",
      4000
    );

    console.log("Delete sale:", selectedSale);

    setShowConfirmDialog(false);
    setSelectedSale(null);
  };

  const handleViewAll = () => {
    showToast(t("recentSales.viewAllToast"), "info");
  };

  return (
    <>
      {/* Toasts */}
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onClose={() => removeToast(toast.id)}
          duration={toast.duration}
        />
      ))}

      {showDetailModal && selectedSale && (
        <DetailModal
          title={t("recentSales.detailTitle")}
          details={[
            { label: t("recentSales.customer"), value: selectedSale.customer },
            { label: t("recentSales.amount"), value: selectedSale.amount },
            {
              label: t("recentSales.category"),
              value: (() => {
                const key = getCategoryTranslationKey(selectedSale.category);
                const translated = t(key);
                return translated && translated !== key ? translated : selectedSale.category;
              })(),
            },
            { label: t("recentSales.date"), value: selectedSale.date },
            {
              label: t("recentSales.status"),
              value: (() => {
                const sKey = getStatusTranslationKey(selectedSale.status);
                const translated = t(sKey);
                return translated && translated !== sKey ? translated : (selectedSale.status || sKey);
              })(),
            },
          ]}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedSale(null);
          }}
        />
      )}

      {showEditModal && selectedSale && (
        <EditModal
          title={t("recentSales.editTitle")}
          fields={[
            {
              name: "customer",
              label: t("recentSales.customer"),
              value: selectedSale.customer,
              type: "text",
              required: true,
            },
            {
              name: "amount",
              label: t("recentSales.amount"),
              value: selectedSale.rawData?.total ?? parseFloat((selectedSale.amount || "$0").replace(/[^0-9.-]+/g, "")),
              type: "number",
              step: "0.01",
              required: true,
            },
            {
              name: "category",
              label: t("recentSales.category"),
              value: selectedSale.rawData?.category || selectedSale.category,
              type: "select",
              options: [
                { value: "Food & Dining", label: t("cat_food") },
                { value: "Transport", label: t("cat_transport") },
                { value: "Shopping", label: t("cat_shopping") },
                { value: "Entertainment", label: t("cat_entertainment") },
                { value: "Utilities", label: t("cat_utilities") },
                { value: "Healthcare", label: t("cat_healthcare") },
                { value: "Groceries", label: t("cat_groceries") },
                { value: "Other", label: t("other") },
              ],
              required: true,
            },
            {
              name: "date",
              label: t("recentSales.date"),
              value: selectedSale.rawDate ? new Date(selectedSale.rawDate).toISOString().split('T')[0] : new Date(selectedSale.date).toISOString().split('T')[0],
              type: "date",
              required: true,
            },
            {
              name: "status",
              label: t("recentSales.status"),
              value: selectedSale.status,
              type: "select",
              options: [
                { value: "Completed", label: t("sale_statuses_list.Completed") },
                { value: "Pending", label: t("sale_statuses_list.Pending") },
                { value: "Cancelled", label: t("sale_statuses_list.Cancelled") },
                { value: "Processed", label: t("processed") },
                { value: "Processing", label: t("processing") },
                { value: "Failed", label: t("failed") },
              ],
              required: true,
            },
          ]}
          onSave={handleSaveEdit}
          onClose={() => {
            setShowEditModal(false);
            setSelectedSale(null);
          }}
        />
      )}

      {showConfirmDialog && selectedSale && (
        <ConfirmDialog
          message={t("recentSales.confirmDelete", {
            customer: selectedSale.customer,
            amount: selectedSale.amount,
          })}
          onConfirm={confirmDelete}
          onCancel={() => {
            setShowConfirmDialog(false);
            setSelectedSale(null);
          }}
        />
      )}

      <div
        className={`${
          theme === "light"
            ? "bg-white text-black border border-slate-200"
            : "bg-dark-gray text-white border border-slate-500"
        } rounded-xl shadow-sm`}
      >
        <div className="flex items-center justify-between p-5 border-b border-slate-200">
          <h3
            className={`${
              theme === "light" ? "text-slate-900" : "text-white"
            } text-lg font-semibold`}
          >
            {t("recentSales.title")}
          </h3>

          <button
            onClick={handleViewAll}
            className={`text-sm font-medium ${
              theme === "dark"
                ? "text-indigo-400 hover:text-indigo-300"
                : "text-indigo-600 hover:text-indigo-700"
            }`}
          >
            {t("recentSales.viewAll")}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table
            className={`w-full ${
              isRTL ? "direction-rtl text-right" : "text-left"
            }`}
          >
            <thead>
              <tr className={`border-b ${
                theme === "dark" ? "border-slate-700" : "border-slate-200"
              }`}>
                <th className={`text-xs font-medium uppercase tracking-wider px-5 py-3 ${
                  theme === "dark" ? "text-slate-400" : "text-slate-500"
                }`}>
                  {t('recentSales.customer')}
                </th>
                <th className={`text-xs font-medium uppercase tracking-wider px-5 py-3 ${
                  theme === "dark" ? "text-slate-400" : "text-slate-500"
                }`}>
                  {t('recentSales.date')}
                </th>
                <th className={`text-xs font-medium uppercase tracking-wider px-5 py-3 ${
                  theme === "dark" ? "text-slate-400" : "text-slate-500"
                }`}>
                  {t('recentSales.category')}
                </th>
                <th className={`text-xs font-medium uppercase tracking-wider px-5 py-3 ${
                  theme === "dark" ? "text-slate-400" : "text-slate-500"
                }`}>
                  {t('recentSales.amount')}
                </th>
                <th className={`text-xs font-medium uppercase tracking-wider px-5 py-3 ${
                  theme === "dark" ? "text-slate-400" : "text-slate-500"
                }`}>
                  {t('recentSales.status')}
                </th>
                <th className={`text-xs font-medium uppercase tracking-wider px-5 py-3 ${
                  theme === "dark" ? "text-slate-400" : "text-slate-500"
                }`}>
                  {t('recentSales.actions')}
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-5 py-8 text-center">
                    <div className="text-slate-500">{t('loading')}</div>
                  </td>
                </tr>
              ) : localReceipts.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-5 py-8 text-center">
                    <div className="text-slate-500">{t('no_receipts_found')}</div>
                  </td>
                </tr>
              ) : (
                localReceipts.map((sale, idx) => (
                  <tr
                    key={sale.id ?? `sale-${idx}-${(sale.customer || '').replace(/\s/g, '')}-${sale.date}`}
                    className={`border-b last:border-0 transition-colors ${
                      theme === "dark"
                        ? "border-slate-700 hover:bg-slate-700"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center">
                          <span className="text-sm font-medium text-indigo-600 dark:text-indigo-400 h-10 w-10 flex justify-center items-center rounded-full">
                            {sale.customer ? sale.customer.charAt(0).toUpperCase() : '?'}
                          </span>
                        </div>
                        <span
                          className={`${
                            theme === "light" ? "text-slate-900" : "text-white"
                          } font-medium`}
                        >
                          {sale.customer || t('unknown')}
                        </span>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-500">
                      {sale.date}
                    </td>

                  <td className="px-5 py-4">
                    <Badge
                      variant="secondary"
                      className={categoryColors[sale.category] || categoryColors.Other}
                    >
                      {t(getCategoryTranslationKey(sale.category)) || sale.category}
                    </Badge>
                  </td>

                  <td
                    className={`${
                      theme === "light" ? "text-slate-900" : "text-white"
                    } px-5 py-4 font-semibold`}
                  >
                    {sale.amount}
                  </td>

                  <td className="px-5 py-4">
                      <Badge
                        variant="secondary"
                        className={statusColors[sale.status]}
                      >
                        {(() => {
                          const sKey = getStatusTranslationKey(sale.status);
                          const translated = t(sKey);
                          return translated && translated !== sKey ? translated : (sale.status || sKey);
                        })()}
                      </Badge>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleView(sale)}
                        className={`p-1.5 rounded-lg transition-colors ${
                          theme === "dark"
                            ? "hover:bg-slate-600 text-slate-400 hover:text-slate-200"
                            : "hover:bg-slate-100 text-slate-500 hover:text-slate-900"
                        }`}
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleEdit(sale)}
                        className={`p-1.5 rounded-lg transition-colors ${
                          theme === "dark"
                            ? "hover:bg-slate-600 text-slate-400 hover:text-slate-200"
                            : "hover:bg-slate-100 text-slate-500 hover:text-slate-900"
                        }`}
                      >
                        <Edit className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => handleDelete(sale)}
                        className={`p-1.5 rounded-lg transition-colors ${
                          theme === "dark"
                            ? "hover:bg-red-900/20 text-slate-400 hover:text-red-400"
                            : "hover:bg-red-50 text-slate-500 hover:text-red-600"
                        }`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
