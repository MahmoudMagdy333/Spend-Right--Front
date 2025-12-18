import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Eye, Edit, Trash2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/useToast";
import Toast from "@/components/Toast";
import { ConfirmDialog, DetailModal, EditModal } from "@/components/Modals";
import { useAppContext } from "../contexts/useAppContext";
import { useTranslation } from "react-i18next";
import { receiptService } from "../services/receipt.service";
import { formatCategory } from "../utils/formatters";

const receiptsDev = [
  {
    merchant: "Starbucks Coffee",
    date: "Dec 15, 2024",
    categoryKey: "dining",
    category: "Dining",
    amount: "$12.45",
    statusKey: "processed",
    status: "Processed",
    icon: "S",
    iconBg: "bg-red-100",
    categoryColor: "bg-orange-100 text-orange-700",
  },
  {
    merchant: "Shell Gas Station",
    date: "Dec 14, 2024",
    categoryKey: "transportation",
    category: "Transportation",
    amount: "$45.20",
    statusKey: "processed",
    status: "Processed",
    icon: "S",
    iconBg: "bg-blue-100",
    categoryColor: "bg-blue-100 text-blue-700",
  },
  {
    merchant: "Amazon Purchase",
    date: "Dec 13, 2024",
    categoryKey: "shopping",
    category: "Shopping",
    amount: "$89.99",
    statusKey: "processing",
    status: "Processing",
    icon: "A",
    iconBg: "bg-green-100",
    categoryColor: "bg-purple-100 text-purple-700",
  },
  {
    merchant: "Office Supplies Co",
    date: "Dec 12, 24",
    categoryKey: "business",
    category: "Business",
    amount: "$156.78",
    statusKey: "processed",
    status: "Processed",
    icon: "O",
    iconBg: "bg-purple-100",
    categoryColor: "bg-indigo-100 text-indigo-700",
  },
];

const RecentReceiptsTable = () => {
  const navigate = useNavigate();
  const { toasts, showToast, removeToast } = useToast();
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const { theme } = useAppContext();
  const { t, i18n } = useTranslation();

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
    const key = (category || "").toString().trim().toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
    if (key.startsWith("cat_")) return key;
    return categoryMap[key] || "other";
  };
  const isRTL = i18n.language.startsWith("ar");

  const toSafeText = (value, fallback = "") => {
    const raw =
      value && typeof value === "object"
        ? value.name ?? value.label ?? value.value
        : value;
    const result = raw ?? fallback;
    return typeof result === "string" ? result : String(result ?? "");
  };

  const toCategoryKey = (value) =>
    toSafeText(value, "Other").toLowerCase().replace(/\s+/g, "_");

  const toCurrency = (value) => {
    const numeric = (() => {
      if (typeof value === "number") return value;
      if (typeof value === "string")
        return Number(value.replace(/[^0-9.-]/g, ""));
      if (typeof value === "object" && value !== null)
        return Number(value.amount ?? value.value ?? value.numeric);
      return NaN;
    })();
    const safeNumber = Number.isFinite(numeric) ? numeric : 0;
    return `$${safeNumber.toFixed(2)}`;
  };

  useEffect(() => {
    fetchReceipts();
  }, []);

  const fetchReceipts = async () => {
    try {
      const response = await receiptService.getReceipts({
        limit: 5,
        sort: '-date'
      });
      
      // Transform API data to match component format
      const transformedReceipts = (response.receipts || []).map((receipt) => {
        const rawStatus = receipt.status || "processed";
        const statusKey = rawStatus.toString().toLowerCase();
        return {
          _id: receipt._id,
          merchant: toSafeText(receipt.merchant?.name || receipt.merchant, "Unknown"),
          merchantObject: receipt.merchant, // Store original merchant object for editing
          rawDate: receipt.date, // Store raw date for editing
          date: receipt.date ? new Date(receipt.date).toLocaleDateString() : "—",
          categoryKey: toCategoryKey(receipt.category),
          category: toSafeText(receipt.category, "Other"),
          rawCategory: receipt.category, // Store raw category for editing
          amount: toCurrency(receipt.total ?? receipt.amount),
          rawAmount: receipt.total ?? receipt.amount, // Store raw amount for editing
          statusKey: statusKey,
          status: (t && t(statusKey)) || toSafeText(receipt.status || rawStatus),
          rawStatus: receipt.status || rawStatus, // Store raw status for editing
          icon: toSafeText(receipt.merchant?.name || receipt.merchant, "?")[0]?.toUpperCase() || "?",
          iconBg: "bg-blue-100",
          categoryColor: "bg-blue-100 text-blue-700",
        };
      });

      setReceipts(transformedReceipts);
    } catch (error) {
      console.error("Failed to fetch receipts:", error);
      // Set empty array on error
      setReceipts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveEdit = async (formData) => {
    try {
      if (selectedReceipt._id) {
        // Prepare update payload matching backend expectations
        const updatePayload = {
          merchant: {
            name: formData.merchant,
            ...(selectedReceipt.merchantObject?.address && { address: selectedReceipt.merchantObject.address }),
            ...(selectedReceipt.merchantObject?.phone && { phone: selectedReceipt.merchantObject.phone }),
          },
          total: parseFloat(formData.amount),
          date: formData.date,
          category: formData.category,
          status: formData.status,
        };
        
        console.log('💾 Updating receipt with payload:', updatePayload);
        console.log('💾 Payload details:', {
          merchantName: updatePayload.merchant.name,
          total: updatePayload.total,
          totalType: typeof updatePayload.total,
          date: updatePayload.date,
          category: updatePayload.category
        });
        
        await receiptService.updateReceipt(selectedReceipt._id, updatePayload);
        
        showToast(t("receipt_updated_success") || "Receipt updated successfully!", "success");
        await fetchReceipts(); // Refresh the list
      } else {
        // Update local state for mock data
        setReceipts((prevReceipts) =>
          prevReceipts.map((r) =>
            r === selectedReceipt
              ? {
                  ...r,
                  merchant: formData.merchant,
                  amount: formData.amount,
                  date: formData.date,
                  category: formData.category,
                  status: formData.status,
                }
              : r
          )
        );
        showToast("Receipt updated!", "success");
      }
    } catch (error) {
      console.error("Failed to update receipt:", error);
      console.error("Error response:", error.response?.data);
      const errorMessage = error.response?.data?.message || "Failed to update receipt";
      showToast(errorMessage, "error");
    }
    setShowEditModal(false);
  };

  const getCategoryLabel = (r) => {
    // Use rawCategory if available (from API), otherwise use category
    const categoryValue = r.rawCategory || r.category || "Other";
    
    // Get proper translation key for category
    const categoryKey = getCategoryTranslationKey(categoryValue);
    const translated = t(categoryKey);
    
    // Use translated if available and different from key, otherwise use original
    return translated && translated !== categoryKey ? translated : categoryValue;
  };

  const getStatusLabel = (r) => {
    const statusKey = (r.statusKey || (r.status || "processed")).toString().toLowerCase();
    const translated = t && t(statusKey);
    return translated && translated !== statusKey ? translated : (r.status || statusKey);
  };

  const isStatusProcessed = (r) => {
    const status = (r.statusKey || r.status || "processed").toString().toLowerCase();
    return status === "processed";
  };

  const handleView = (receipt) => {
    setSelectedReceipt(receipt);
    setShowDetailModal(true);
  };

  const handleEdit = (receipt) => {
    setSelectedReceipt(receipt);
    setShowEditModal(true);
  };

  const handleDelete = (receipt) => {
    setSelectedReceipt(receipt);
    setShowConfirmDialog(true);
  };

  const confirmDelete = async () => {
    try {
      if (selectedReceipt._id) {
        await receiptService.deleteReceipt(selectedReceipt._id);
        showToast(t("receipt_deleted_success", { merchant: selectedReceipt.merchant }) || `${selectedReceipt.merchant} ${t("deleted_successfully") || "deleted successfully!"}`, "success", 3000);
        await fetchReceipts(); // Refresh the list
      } else {
        // Delete from local state for mock data
        setReceipts((prevReceipts) =>
          prevReceipts.filter((r) => r !== selectedReceipt)
        );
        showToast(`${selectedReceipt.merchant} deleted!`, "error", 3000);
      }
    } catch (error) {
      console.error("Failed to delete receipt:", error);
      showToast(t("failed_delete_receipt") || "Failed to delete receipt", "error");
    }
    setShowConfirmDialog(false);
    setSelectedReceipt(null);
  };

  const handleViewAll = () => {
    navigate('/receipts');
  };

  const headers = [
    { key: "merchant", label: t("merchant") || "Merchant" },
    { key: "date", label: t("date") || "Date" },
    { key: "category", label: t("category") || "Category" },
    { key: "amount", label: t("amount") || "Amount" },
    { key: "status", label: t("status") || "Status" },
    { key: "actions", label: t("actions") || "Actions" },
  ];

  return (
    <>
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          type={toast.type}
          onClose={() => removeToast(toast.id)}
          duration={toast.duration}
        />
      ))}

      {showDetailModal && selectedReceipt && (
        <DetailModal
          title={t("receiptDetails") || "Receipt Details"}
          cancelLabel={t("close") || "Close"}
          details={[
            {
              label: t("merchant") || "Merchant",
              value: selectedReceipt.merchant,
            },
            {
              label: t("amount") || "Amount",
              value: toCurrency(selectedReceipt.amount),
            },
            {
              label: t("category") || "Category",
              value: getCategoryLabel(selectedReceipt),
            },
            { label: t("date") || "Date", value: selectedReceipt.date },
            {
              label: t("status") || "Status",
              value: getStatusLabel(selectedReceipt),
            },
          ]}
          onClose={() => setShowDetailModal(false)}
        />
      )}

      {showEditModal && selectedReceipt && (
        <EditModal
          title={t("editReceipt") || "Edit Receipt"}
          fields={[
            {
              name: "merchant",
              label: t("merchant") || "Merchant",
              value: selectedReceipt.merchant,
              type: "text",
              required: true,
            },
            {
              name: "amount",
              label: t("amount") || "Amount",
              value: (selectedReceipt.rawAmount !== undefined ? selectedReceipt.rawAmount : selectedReceipt.amount).toString(),
              type: "number",
              step: "0.01",
              min: "0",
              required: true,
            },
            {
              name: "category",
              label: t("category") || "Category",

              value:
                selectedReceipt.rawCategory || selectedReceipt.category || "Other",
              type: "select",
              options: [
                { value: "Food & Dining", label: t("cat_food") || "Food & Dining" },
                { value: "Transport", label: t("cat_transport") || "Transport" },
                { value: "Shopping", label: t("cat_shopping") || "Shopping" },
                { value: "Entertainment", label: t("cat_entertainment") || "Entertainment" },
                { value: "Utilities", label: t("cat_utilities") || "Utilities" },
                { value: "Healthcare", label: t("cat_healthcare") || "Healthcare" },
                { value: "Groceries", label: t("cat_groceries") || "Groceries" },
                { value: "Other", label: t("other") || "Other" },
              ],
              required: true,
            },
            {
              name: "date",
              label: t("date") || "Date",
              value: selectedReceipt.rawDate ? new Date(selectedReceipt.rawDate).toISOString().split('T')[0] : selectedReceipt.date,
              type: "date",
              required: true,
            },
            {
              name: "status",
              label: t("status") || "Status",
              value: selectedReceipt.rawStatus || selectedReceipt.status || "Processed",
              type: "select",
              options: [
                { value: "Processed", label: t("processed") || "Processed" },
                { value: "Processing", label: t("processing") || "Processing" },
                { value: "Pending", label: t("pending") || "Pending" },
              ],
              required: true,
            },
          ]}
          onSave={handleSaveEdit}
          onClose={() => setShowEditModal(false)}
        />
      )}

      {showConfirmDialog && selectedReceipt && (
        <ConfirmDialog
          title={t("confirmDeleteReceipt") || "Delete Receipt?"}
          message={`${t("confirmDeleteMessage") || "Are you sure you want to delete the receipt from"} ${selectedReceipt.merchant}?`}
          onConfirm={confirmDelete}
          onCancel={() => setShowConfirmDialog(false)}
        />
      )}

      <Card
        className={`p-6 rounded-xl shadow-sm ${
          theme === "light"
            ? "bg-white "
            : "bg-dark-gray border border-slate-500"
        }`}
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className={`text-lg font-semibold ${theme === "dark" ? "text-white" : "text-black"}`}>
            {t("recentReceipts") || "Recent Receipts"}
          </h3>
          <button
            onClick={handleViewAll}
            className={`${theme === "dark" ? "text-white hover:text-white/80" : "text-sm text-primary hover:text-primary/80"} font-medium`}
          >
            {t("viewAllReceipts") || "View All Receipts"}
          </button>
        </div>

        <div className="overflow-x-auto -mx-6 px-6">
          <table
            className={`w-full border-collapse min-w-[700px] text-sm ${
              theme === "light"
                ? "bg-white text-black"
                : "bg-dark-gray text-white"
            } ${isRTL ? "direction-rtl text-right" : "text-left"}`}
          >
            <thead>
              <tr className="border-b border-slate-500">
                {headers.map((header) => (
                  <th
                    key={header.key}
                    className={`text-xs font-semibold ${theme === "dark" ? "text-white" : "text-black"} uppercase tracking-wider px-4 py-3 whitespace-nowrap ${
                      header.className
                    } ${isRTL ? "text-right" : "text-left"}`}
                  >
                    {header.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                // Loading skeleton
                Array.from({ length: 5 }).map((_, index) => (
                  <tr key={index} className="border-b border-slate-500">
                    <td colSpan={6} className="px-4 py-3">
                      <div className="animate-pulse flex space-x-4">
                        <div className="h-4 bg-gray-300 rounded w-full"></div>
                      </div>
                    </td>
                  </tr>
                ))
              ) : receipts.length === 0 ? (
                <tr>
                  <td colSpan={6} className={`text-center py-8 ${theme === "dark" ? "text-white" : "text-black"}`}>
                    {t("noReceipts") || "No receipts uploaded yet"}
                  </td>
                </tr>
              ) : (
                receipts.map((receipt, index) => (
                  <tr
                    key={receipt._id || `${index}-${receipt.merchant}`}
                    className="border-b border-slate-500 last:border-0 "
                  >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3 whitespace-nowrap">
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-full ${
                          receipt.iconBg
                        } ${
                          theme === "light" ? "text-black" : "text-white"
                        } font-semibold text-sm shrink-0`}
                      >
                        {receipt.icon}
                      </div>
                      <span
                        className={`font-semibold ${
                          theme === "light" ? "text-black" : "text-white"
                        }`}
                      >
                        {receipt.merchant}
                      </span>
                    </div>
                  </td>

                  <td className={`px-4 py-3 text-sm sm:table-cell whitespace-nowrap ${theme === "dark" ? "text-white" : "text-black"}`}>
                    {receipt.date}
                  </td>

                  <td className="px-4 py-3">
                    <Badge
                      variant="secondary"
                      className={`${
                        receipt.categoryColor ?? ""
                      } font-medium rounded-md px-3 py-1 text-xs border-0 whitespace-nowrap`}
                    >
                      {getCategoryLabel(receipt)}
                    </Badge>
                  </td>

                  <td
                    className={`px-4 py-3 font-semibold whitespace-nowrap ${
                      theme === "light" ? "text-black" : "text-white"
                    }`}
                  >
                    {receipt.amount}
                  </td>

                  <td className="px-4 py-3">
                    <Badge
                      variant="secondary"
                      className={`font-medium rounded-md px-3 py-1 text-xs border-0 whitespace-nowrap ${
                        isStatusProcessed(receipt)
                          ? "bg-emerald-50 text-emerald-600"
                          : "bg-amber-50 text-amber-600"
                      }`}
                    >
                      {getStatusLabel(receipt)}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 whitespace-nowrap">
                      <Button
                        onClick={() => handleView(receipt)}
                        variant="ghost"
                        size="icon"
                        className={`h-8 w-8 ${theme === "dark" ? "text-white" : "text-black"} hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all`}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        onClick={() => handleEdit(receipt)}
                        variant="ghost"
                        size="icon"
                        className={`h-8 w-8 ${theme === "dark" ? "text-white" : "text-black"} hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all`}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        onClick={() => handleDelete(receipt)}
                        variant="ghost"
                        size="icon"
                        className={`h-8 w-8 ${theme === "dark" ? "text-white" : "text-black"} hover:text-red-600 hover:bg-red-50 rounded-lg transition-all`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
};

export default RecentReceiptsTable;
