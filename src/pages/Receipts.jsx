import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams, useNavigate } from "react-router-dom";
import i18n from "../i18n";
import { useAppContext } from "../contexts/useAppContext";
import { receiptService } from "../services/receipt.service";
import { userService } from "../services/user.service";
import { useToast } from "../components/hooks/use-toast";

const CATEGORIES = [
  "All Categories",
  "Food & Dining",
  "Transport",
  "Shopping",
  "Entertainment",
  "Utilities",
  "Healthcare",
  "Groceries",
  "Other",
];

const CATEGORY_KEYS = {
  "All Categories": "all_categories",
  "Food & Dining": "cat_food",
  Transport: "cat_transport",
  Shopping: "cat_shopping",
  Entertainment: "cat_entertainment",
  Utilities: "cat_utilities",
  Healthcare: "cat_healthcare",
  Groceries: "cat_groceries",
  Other: "other",
};

const DATE_RANGES = ["Last 7 days", "Last 30 days", "Last 90 days", "All Time"];

const toNumber = (value) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/[^0-9.-]/g, ""));
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
};

const formatCurrency = (value) => `$${toNumber(value).toFixed(2)}`;

const formatText = (text) => {
  if (!text) return text;
  // Replace underscores with spaces and handle special characters
  return String(text).replace(/_/g, " ").replace(/&amp;/g, "&");
};

const parseISODate = (value) => {
  if (!value) return null;
  const safe = String(value).slice(0, 10);
  const parsed = new Date(`${safe}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

export default function Receipts() {
  const { theme, isArabic } = useAppContext();
  const { t } = useTranslation();
  const { toast: showToast } = useToast();
  const { receiptId } = useParams();
  const navigate = useNavigate();

  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(
    Boolean(localStorage.getItem("token"))
  );

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Categories");
  const [dateRange, setDateRange] = useState("Last 30 days");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadError, setUploadError] = useState("");

  const [pendingFile, setPendingFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [currentReceiptId, setCurrentReceiptId] = useState("");
  const [uploadedImageUrl, setUploadedImageUrl] = useState("");
  const [initialReceiptData, setInitialReceiptData] = useState(null);
  const [detailsForm, setDetailsForm] = useState({
    merchant: "",
    total: "",
    date: new Date().toISOString().slice(0, 10),
    category: "",
    description: "",
  });
  const [viewReceiptOpen, setViewReceiptOpen] = useState(false);
  const [viewingReceipt, setViewingReceipt] = useState(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletingReceiptId, setDeletingReceiptId] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [quotaLimitDialogOpen, setQuotaLimitDialogOpen] = useState(false);

  // Reports and Budget state
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [budgetDialogOpen, setBudgetDialogOpen] = useState(false);
  const [detailedReport, setDetailedReport] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [budgetGoals, setBudgetGoals] = useState({
    monthly: 0,
    categories: {
      "Food & Dining": 0,
      Transport: 0,
      Shopping: 0,
      Entertainment: 0,
      Utilities: 0,
      Healthcare: 0,
      Groceries: 0,
      Other: 0,
    },
  });
  const [savingBudget, setSavingBudget] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  useEffect(() => {
    setIsAuthenticated(Boolean(localStorage.getItem("token")));
  }, []);

  useEffect(() => {
    loadReceipts();
  }, [isAuthenticated]);

  // Handle receiptId from email link - fetch directly if not in list
  useEffect(() => {
    const openReceiptFromUrl = async () => {
      if (!receiptId || !isAuthenticated) return;

      // First check if already in loaded receipts
      const existingReceipt = receipts.find(
        (r) => (r._id || r.id) === receiptId
      );
      if (existingReceipt) {
        setViewingReceipt(existingReceipt);
        setViewReceiptOpen(true);
        return;
      }

      // If not found in list, fetch directly from API
      try {
        const response = await receiptService.getReceipt(receiptId);
        const receipt = response?.receipt || response;
        if (receipt) {
          setViewingReceipt(receipt);
          setViewReceiptOpen(true);
        }
      } catch (err) {
        console.error("Failed to load receipt from URL:", err);
        showToast({
          title: t("error"),
          description: t("failed_load_details") || "Failed to load receipt",
        });
        // Clean URL on error
        navigate("/receipts", { replace: true });
      }
    };

    openReceiptFromUrl();
  }, [receiptId, receipts, isAuthenticated]);

  const loadReceipts = async () => {
    setLoading(true);
    setError("");
    const authed = Boolean(localStorage.getItem("token"));
    setIsAuthenticated(authed);
    if (!authed) {
      setReceipts([]);
      setLoading(false);
      return;
    }
    try {
      const response = await receiptService.getReceipts({
        limit: 200,
        sort: "-date",
      });
      const data = response.receipts || response.data || [];
      setReceipts(Array.isArray(data) ? data : []);
    } catch (err) {
      const message = err.response?.data?.message || "Failed to load receipts";
      setError(message);
      setReceipts([]);
    } finally {
      setLoading(false);
    }
  };

  const cutoffDate = useMemo(() => {
    if (dateRange === "All Time") return null;
    const days = dateRange === "Last 7 days" ? 7 : dateRange === "Last 30 days" ? 30 : 90;
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d;
  }, [dateRange]);

  const filtered = useMemo(() => {
    return receipts
      .filter((r) => {
        const merchantName = String(r.merchant?.name || r.merchant || "");
        const cat = String(r.category || "");

        if (search) {
          const q = search.toLowerCase();
          if (
            !merchantName.toLowerCase().includes(q) &&
            !cat.toLowerCase().includes(q)
          ) {
            return false;
          }
        }

        if (category !== "All Categories" && cat !== category) return false;

        if (cutoffDate) {
          const dt = parseISODate(r.createdAt);
          if (!dt || dt < cutoffDate) return false;
        }

        return true;
      })
      .sort((a, b) => {
        const aDate = parseISODate(a.createdAt)?.getTime() || 0;
        const bDate = parseISODate(b.createdAt)?.getTime() || 0;
        return bDate - aDate;
      });
  }, [category, cutoffDate, receipts, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageData = filtered.slice((page - 1) * pageSize, page * pageSize);

  const stats = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const receiptsThisMonth = receipts.filter((r) => {
      const dt = parseISODate(r.createdAt);
      return dt && dt >= startOfMonth;
    }).length;

    const totalSpent = receipts.reduce(
      (sum, r) => sum + toNumber(r.total ?? r.amount),
      0
    );

    const categorySums = receipts.reduce((acc, r) => {
      const key = r.category || "Other";
      acc[key] = (acc[key] || 0) + toNumber(r.total ?? r.amount);
      return acc;
    }, {});

    const topCategory = Object.keys(categorySums).sort(
      (a, b) => categorySums[b] - categorySums[a]
    )[0];

    const avgPerDay = totalSpent / 30;

    return {
      receiptsThisMonth,
      totalSpent,
      topCategory: topCategory || "-",
      avgPerDay,
    };
  }, [receipts]);

  const advisor = useMemo(() => {
    const categorySums = receipts.reduce((acc, r) => {
      const key = r.category || "Other";
      acc[key] = (acc[key] || 0) + toNumber(r.total ?? r.amount);
      return acc;
    }, {});

    const total = Object.values(categorySums).reduce((s, n) => s + n, 0) || 1;
    const topCategory =
      Object.keys(categorySums).sort(
        (a, b) => categorySums[b] - categorySums[a]
      )[0] || "-";
    const topCategoryPct = Math.round(
      ((categorySums[topCategory] || 0) / total) * 100
    );

    const diningSum = categorySums["Food & Dining"] || 0;
    const diningBudget = 600;
    const diningDelta = diningBudget - diningSum;

    const recurringMatches = ["netflix", "spotify", "prime", "hulu"];
    const recurring = receipts.filter((r) => {
      const name = String(r.merchant?.name || r.merchant || "").toLowerCase();
      return recurringMatches.some((m) => name.includes(m));
    });
    const recurringTotal = recurring.reduce(
      (s, r) => s + toNumber(r.total ?? r.amount),
      0
    );

    return {
      topCategory,
      topCategoryPct,
      diningDelta,
      recurringCount: recurring.length,
      recurringTotal,
    };
  }, [receipts]);

  const dateRangeLabel = (range) => t(range) || range;
  const categoryLabel = (cat) => t(CATEGORY_KEYS[cat]) || cat;

  const formatCategory = (category) => {
    if (!category) return t("other");

    let formatted = String(category);

    // Remove cat_ prefix if present
    if (formatted.startsWith("cat_")) {
      formatted = formatted.substring(4);
    }

    // First check if it's in CATEGORY_KEYS for translation
    const translationKey = CATEGORY_KEYS[category];
    if (translationKey) {
      return t(translationKey);
    }

    // If not found, format the category properly
    return formatted
      .replace(/_/g, " ")
      .replace(/&amp;/g, "&")
      .split(" ")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  };

  const handleUploadClick = () => fileInputRef.current?.click();

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isAuthenticated) {
      setUploadError(
        t("login_required") || "Please log in before uploading receipts."
      );
      return;
    }

    // Validate file type (only JPG and PNG supported by Tabscanner)
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png"];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      setUploadError(
        "Only JPG and PNG images are supported. Please choose a different file."
      );
      return;
    }

    setUploadMessage("");
    setUploadError("");
    setPendingFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setDetailsForm((prev) => ({
      ...prev,
      date: new Date().toISOString().slice(0, 10),
      category: category === "All Categories" ? "" : category,
    }));
    setConfirmOpen(true);
  };

  const handleConfirmUpload = async () => {
    if (!pendingFile) return;
    setConfirmOpen(false);
    setUploading(true);
    setUploadMessage(t("processing") || "Processing receipt...");

    const formData = new FormData();
    formData.append("receipt", pendingFile);
    if (category && category !== "All Categories") {
      formData.append("category", category);
    }

    try {
      const res = await receiptService.uploadReceipt(formData);
      const created = res?.receipt || res?.data || res;
      const newReceipt = created?.receipt || created;

      // Store the initial receipt data for comparison
      setInitialReceiptData(newReceipt);

      setCurrentReceiptId(newReceipt?._id || newReceipt?.id || "");
      // Get image URL from receipt or use the preview
      const imageUrl =
        newReceipt?.receiptImage?.url ||
        newReceipt?.imageUrl ||
        newReceipt?.image ||
        newReceipt?.fileUrl ||
        previewUrl;
      setUploadedImageUrl(imageUrl);
      setDetailsForm({
        merchant: newReceipt?.merchant?.name || newReceipt?.merchant || "",
        total: newReceipt?.total || newReceipt?.amount || "",
        date: (
          newReceipt?.createdAt ||
          newReceipt?.date ||
          new Date().toISOString()
        ).slice(0, 10),
        category:
          newReceipt?.category ||
          (category === "All Categories" ? "" : category),
        description:
          newReceipt?.description ||
          newReceipt?.notes ||
          newReceipt?.desc ||
          "",
      });

      // Add the new receipt to the list immediately
      setReceipts((prev) => [newReceipt, ...prev]);

      setShowDetails(true);
      setUploadMessage(t("upload_success") || "Receipt uploaded successfully!");
      showToast({
        title: t("upload_success_title") || "Upload complete",
        description:
          t("upload_success_desc") || "Receipt uploaded. Review details below.",
      });

      // Reload receipts in the background to ensure consistency
      loadReceipts().catch((err) =>
        console.error("Background reload failed:", err)
      );
    } catch (err) {
      // Check if it's a quota limit error (403 status)
      if (err.response?.status === 403) {
        setQuotaLimitDialogOpen(true);
        setUploadError("");
        setUploadMessage("");
        return;
      }
      
      const msg =
        err.response?.data?.message ||
        err.message ||
        t("upload_failed") ||
        "Upload failed. Please try again.";
      setUploadError(msg);
      showToast({
        title: t("upload_failed_title") || "Upload failed",
        description: msg,
      });
    } finally {
      setUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleSaveDetails = async () => {
    try {
      if (currentReceiptId) {
        // Check if any values actually changed from the initial receipt data
        const hasChanges =
          detailsForm.merchant !==
            (initialReceiptData?.merchant?.name ||
              initialReceiptData?.merchant ||
              "") ||
          parseFloat(detailsForm.total || 0) !==
            parseFloat(
              initialReceiptData?.total || initialReceiptData?.amount || 0
            ) ||
          detailsForm.date !==
            (
              initialReceiptData?.createdAt ||
              initialReceiptData?.date ||
              new Date().toISOString()
            ).slice(0, 10) ||
          detailsForm.category !== (initialReceiptData?.category || "") ||
          detailsForm.description !==
            (initialReceiptData?.description ||
              initialReceiptData?.notes ||
              initialReceiptData?.desc ||
              "");

        if (hasChanges) {
          console.log("💾 Saving changes to receipt...");
          await receiptService.updateReceipt(currentReceiptId, {
            merchant: { name: detailsForm.merchant },
            total: toNumber(detailsForm.total),
            amount: toNumber(detailsForm.total),
            date: detailsForm.date,
            category: detailsForm.category || undefined,
            description: detailsForm.description,
            notes: detailsForm.description,
          });
          showToast({
            title:
              t("receipt_updated_success") || "Receipt updated successfully",
            description:
              t("receipt_saved_desc") || "Your changes have been saved.",
            className: "bg-green-50 border-green-200 text-green-800",
          });
        } else {
          console.log("⏭️ No changes detected, skipping update");
          showToast({
            title: t("receipt_saved"),
            description: t("no_changes_made"),
          });
        }
      }
      setShowDetails(false);
      setPendingFile(null);
      setPreviewUrl("");
      await loadReceipts();
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        t("save_failed") ||
        "Could not save receipt.";
      setUploadError(msg);
      showToast({ title: t("save_failed") || "Save failed", description: msg });
    }
  };

  const handleCancelConfirm = () => {
    setConfirmOpen(false);
    setPendingFile(null);
    setPreviewUrl("");
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleCancelDetails = async () => {
    // Only delete if this is a newly uploaded receipt (no initial data)
    // If initialReceiptData exists, it means we're editing an existing receipt
    if (currentReceiptId && !initialReceiptData) {
      try {
        console.log(
          "🗑️ Deleting uploaded receipt due to cancellation:",
          currentReceiptId
        );
        await receiptService.deleteReceipt(currentReceiptId);

        // Remove from local state
        setReceipts((prev) =>
          prev.filter((r) => (r._id || r.id) !== currentReceiptId)
        );

        showToast({
          title: t("cancelled") || "Cancelled",
          description:
            t("receipt_upload_cancelled") ||
            "Receipt upload cancelled and deleted.",
        });
      } catch (err) {
        console.error("Failed to delete cancelled receipt:", err);
        // Still close the dialog even if delete fails
      }
    } else if (initialReceiptData) {
      // Just closing the edit dialog without saving changes
      showToast({
        title: t("cancelled") || "Cancelled",
        description:
          t("edit_cancelled") || "Edit cancelled. No changes were saved.",
      });
    }

    setShowDetails(false);
    setPendingFile(null);
    setPreviewUrl("");
    setCurrentReceiptId("");
    setUploadedImageUrl("");
    setInitialReceiptData(null);
  };

  const handleViewReceipt = async (receiptId) => {
    try {
      const receipt = await receiptService.getReceipt(receiptId);
      setViewingReceipt(receipt?.receipt || receipt);
      setViewReceiptOpen(true);
    } catch (err) {
      const msg = err.response?.data?.message || t("failed_load_details");
      showToast({ title: t("error"), description: msg });
    }
  };

  const handleCloseViewReceipt = () => {
    setViewReceiptOpen(false);
    setViewingReceipt(null);
    // Clean URL if receiptId parameter exists
    if (receiptId) {
      navigate("/receipts", { replace: true });
    }
  };

  const handleEditReceipt = async (receiptId) => {
    try {
      const receipt = await receiptService.getReceipt(receiptId);
      const data = receipt?.receipt || receipt;
      setCurrentReceiptId(data?._id || data?.id || "");
      setUploadedImageUrl(
        data?.receiptImage?.url ||
          data?.imageUrl ||
          data?.image ||
          data?.fileUrl ||
          ""
      );

      // Store initial data to compare on save
      setInitialReceiptData(data);

      setDetailsForm({
        merchant: data?.merchant?.name || data?.merchant || "",
        total: data?.total || data?.amount || "",
        date: (data?.createdAt || data?.date || new Date().toISOString()).slice(
          0,
          10
        ),
        category: data?.category || "",
        description: data?.description || data?.notes || data?.desc || "",
      });
      setShowDetails(true);
    } catch (err) {
      const msg = err.response?.data?.message || t("failed_edit");
      showToast({ title: t("error"), description: msg });
    }
  };

  const handleDeleteClick = (receiptId) => {
    setDeletingReceiptId(receiptId);
    setDeleteConfirmOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingReceiptId) return;
    setIsDeleting(true);
    try {
      await receiptService.deleteReceipt(deletingReceiptId);
      showToast({
        title: t("receipt_deleted"),
        description: t("receipt_deleted_desc"),
      });
      setDeleteConfirmOpen(false);
      setDeletingReceiptId(null);
      await loadReceipts();
    } catch (err) {
      const msg = err.response?.data?.message || t("failed_delete");
      showToast({ title: t("delete_failed"), description: msg });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCancelDelete = () => {
    setDeleteConfirmOpen(false);
    setDeletingReceiptId(null);
  };

  // Handle View Full Report
  const handleViewFullReport = async () => {
    console.log("📊 Opening detailed report...");
    setLoadingReport(true);
    setReportDialogOpen(true);
    try {
      console.log("🔄 Fetching report from backend...");
      const report = await receiptService.getDetailedReport({ period: "all" });
      console.log("✅ Report received:", report);
      console.log("📝 Report summary:", report.summary);
      console.log("📝 Report data structure:", JSON.stringify(report, null, 2));
      setDetailedReport(report);
    } catch (err) {
      console.error("❌ Error loading report:", err);
      const msg =
        err.response?.data?.message || err.message || "Failed to load report.";
      showToast({ title: "Error", description: msg, variant: "destructive" });
      setReportDialogOpen(false);
    } finally {
      setLoadingReport(false);
    }
  };

  // Handle Set Budget Goals
  const handleSetBudgetGoals = async () => {
    setBudgetDialogOpen(true);
    try {
      const response = await userService.getBudgetGoals();
      if (response.budgetGoals) {
        setBudgetGoals(response.budgetGoals);
      }
    } catch (err) {
      console.error("Failed to load budget goals:", err);
    }
  };

  // Save budget goals
  const handleSaveBudgetGoals = async () => {
    console.log("💾 Saving budget goals...");
    setSavingBudget(true);
    try {
      // Convert empty strings to 0 before sending to backend
      const budgetData = {
        monthly: budgetGoals.monthly === "" ? 0 : Number(budgetGoals.monthly),
        categories: Object.keys(budgetGoals.categories).reduce((acc, key) => {
          acc[key] =
            budgetGoals.categories[key] === ""
              ? 0
              : Number(budgetGoals.categories[key]);
          return acc;
        }, {}),
      };

      console.log("📊 Budget data to save:", budgetData);

      const response = await userService.updateBudgetGoals(budgetData);
      console.log("✅ Budget saved successfully:", response);

      showToast({
        title: t("success"),
        description: t("budget_updated"),
      });
      // Close dialog after successful save
      setBudgetDialogOpen(false);
    } catch (err) {
      console.error("❌ Error saving budget:", err);
      const msg =
        err.response?.data?.message || err.message || t("failed_delete");
      showToast({
        title: t("error"),
        description: msg,
        variant: "destructive",
      });
    } finally {
      setSavingBudget(false);
      console.log("🔄 Save process completed");
    }
  };

  // Update budget goal value
  const handleBudgetChange = (field, value) => {
    // Allow empty string, otherwise parse to number
    const numValue = value === "" ? "" : parseFloat(value) || 0;
    if (field === "monthly") {
      setBudgetGoals((prev) => ({ ...prev, monthly: numValue }));
    } else {
      setBudgetGoals((prev) => ({
        ...prev,
        categories: { ...prev.categories, [field]: numValue },
      }));
    }
  };

  const gotoPage = (n) => setPage(Math.max(1, Math.min(totalPages, n)));

  const renderEmptyRow = (message, showUpload = false) => (
    <tr>
      <td colSpan={5} className="p-6 text-center text-sm text-gray-500">
        <div className="mb-3">{message}</div>
        {showUpload && (
          <button
            onClick={handleUploadClick}
            className="inline-flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg shadow hover:bg-purple-700"
          >
            {t("upload_receipt") || "Upload Receipt"}
          </button>
        )}
      </td>
    </tr>
  );

  return (
    <div
      className={`min-h-screen p-8 ${
        theme === "dark" ? "bg-dark-gray text-white" : "bg-gray-50 text-black"
      }`}
    >
      <div className="max-w-6xl mx-auto">
        <header className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-4">
          <div>
            <h1
              className={`text-3xl font-bold ${
                theme === "dark" ? "text-white" : "text-black"
              }`}
            >
              {t("my_receipts")}
            </h1>
            <p
              className={`${
                theme === "dark" ? "text-gray-300" : "text-gray-600"
              }`}
            >
              {t("receipts_subtitle")}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={handleUploadClick}
              disabled={uploading}
              className={`inline-flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg shadow transition-all ${
                uploading
                  ? "opacity-50 cursor-not-allowed"
                  : "hover:bg-purple-700"
              }`}
            >
              {uploading ? (
                <svg
                  className="animate-spin h-4 w-4"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
              ) : (
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 5v14m7-7H5"
                  />
                </svg>
              )}
              {uploading
                ? uploadMessage || t("uploading") || "Processing..."
                : t("upload_receipt")}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png"
              className="hidden"
              onChange={handleFileChange}
            />
            {(uploadMessage || uploadError) && (
              <div className="text-sm">
                {uploadMessage && (
                  <p className="text-emerald-600 font-medium">
                    {uploadMessage}
                  </p>
                )}
                {uploadError && (
                  <p className="text-red-600 font-medium">{uploadError}</p>
                )}
              </div>
            )}
          </div>
        </header>

        {confirmOpen && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center px-4">
            <div
              className="w-full max-w-md rounded-2xl shadow-xl p-6"
              style={{
                backgroundColor: "var(--bg-card)",
                color: "var(--text-main)",
                border: "1px solid var(--border-color)",
              }}
            >
              <h3 className="text-lg font-semibold mb-2">
                {t("confirm_upload_title") || "Upload this receipt?"}
              </h3>
              <p
                className="text-sm mb-4"
                style={{ color: "var(--text-muted)" }}
              >
                {t("confirm_upload_body") ||
                  "We'll process the image and extract the details so you can review before saving."}
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={handleCancelConfirm}
                  className="px-4 py-2 rounded-lg border hover:opacity-80"
                  style={{
                    borderColor: "var(--border-color)",
                    color: "var(--text-main)",
                    backgroundColor: "var(--bg-secondary)",
                  }}
                >
                  {t("cancel") || "Cancel"}
                </button>
                <button
                  onClick={handleConfirmUpload}
                  className="px-4 py-2 rounded-lg font-semibold hover:opacity-90"
                  style={{
                    backgroundColor: "var(--color-primary-purple)",
                    color: "white",
                  }}
                  disabled={uploading}
                >
                  {uploading
                    ? t("uploading") || "Uploading..."
                    : t("upload_receipt")}
                </button>
              </div>
            </div>
          </div>
        )}

        <div
          className={`rounded-lg shadow p-4 mb-6 ${
            theme === "dark" ? "bg-medium-gray" : "bg-white"
          }`}
        >
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
            <div
              className={`text-sm font-semibold ${
                theme === "dark" ? "text-white" : "text-gray-800"
              }`}
            >
              {t("filter_receipts") || "Filter receipts"}
            </div>
            <button
              onClick={handleUploadClick}
              disabled={uploading}
              className={`inline-flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg shadow transition-all ${
                uploading
                  ? "opacity-50 cursor-not-allowed"
                  : "hover:bg-purple-700"
              }`}
            >
              {uploading ? (
                <svg
                  className="animate-spin h-4 w-4"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  ></circle>
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                  ></path>
                </svg>
              ) : null}
              {uploading
                ? t("uploading") || "Uploading..."
                : t("upload_receipt") || "Upload Receipt"}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label
                className={`${
                  isArabic ? "text-right block" : `text-sm ${theme === "dark" ? "text-white" : "text-black"}`
                }`}
              >
                {t("search_label")}
              </label>
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder={t("search_placeholder")}
                className={`mt-2 w-full border rounded px-3 py-2 text-sm ${
                  theme === "dark"
                    ? "bg-transparent text-white border-gray-600 placeholder:text-white"
                    : "bg-white text-black"
                }`}
              />
            </div>
            <div>
              <label
                className={`${
                  isArabic ? "text-right block" : `text-sm ${theme === "dark" ? "text-white" : "text-black"}`
                }`}
              >
                {t("date_range_label")}
              </label>
              <select
                value={dateRange}
                onChange={(e) => {
                  setDateRange(e.target.value);
                  setPage(1);
                }}
                className={`mt-2 w-full border rounded px-3 py-2 text-sm ${
                  theme === "dark"
                    ? "bg-gray-800 text-white border-gray-600 [&>option]:bg-gray-800 [&>option]:text-white"
                    : "bg-white text-black [&>option]:bg-white [&>option]:text-black"
                }`}
              >
                {DATE_RANGES.map((d) => (
                  <option key={d} value={d}>
                    {dateRangeLabel(d)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                className={`${
                  isArabic ? "text-right block" : `text-sm ${theme === "dark" ? "text-white" : "text-black"}`
                }`}
              >
                {t("category_label")}
              </label>
              <select
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
                className={`mt-2 w-full border rounded px-3 py-2 text-sm ${
                  theme === "dark"
                    ? "bg-gray-800 text-white border-gray-600 [&>option]:bg-gray-800 [&>option]:text-white"
                    : "bg-white text-black [&>option]:bg-white [&>option]:text-black"
                }`}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {categoryLabel(c)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {showDetails && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div
              className={`${
                theme === "dark" ? "bg-medium-gray" : "bg-white"
              } rounded-lg shadow p-4`}
            >
              <h3 className="text-lg font-semibold mb-3">
                {t("receipt_image_preview") || "Receipt image"}
              </h3>
              <div className="rounded-lg border border-gray-200 bg-gray-50 overflow-hidden min-h-[260px] flex items-center justify-center">
                {previewUrl || uploadedImageUrl ? (
                  <img
                    src={previewUrl || uploadedImageUrl}
                    alt="Receipt preview"
                    className="max-h-80 w-full object-contain"
                  />
                ) : (
                  <div className="text-sm text-gray-500 py-10">
                    {t("no_image_preview") || "No image available"}
                  </div>
                )}
              </div>
            </div>

            <div
              className={`${
                theme === "dark" ? "bg-medium-gray" : "bg-white"
              } rounded-lg shadow p-4`}
            >
              <h3 className="text-lg font-semibold mb-3">
                {t("review_receipt_details") || "Review details"}
              </h3>
              <div className="space-y-3">
                <div>
                  <label className="text-sm text-gray-600">
                    {t("merchant_label")}
                  </label>
                  <input
                    value={detailsForm.merchant}
                    onChange={(e) =>
                      setDetailsForm((p) => ({
                        ...p,
                        merchant: e.target.value,
                      }))
                    }
                    className="mt-1 w-full border rounded px-3 py-2 text-sm"
                    style={{
                      borderColor: "var(--border-color)",
                      backgroundColor: "var(--bg-card)",
                      color: "var(--text-main)",
                    }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm text-gray-600">
                      {t("total_label")}
                    </label>
                    <input
                      value={detailsForm.total}
                      onChange={(e) =>
                        setDetailsForm((p) => ({ ...p, total: e.target.value }))
                      }
                      className="mt-1 w-full border rounded px-3 py-2 text-sm"
                      style={{
                        borderColor: "var(--border-color)",
                        backgroundColor: "var(--bg-card)",
                        color: "var(--text-main)",
                      }}
                    />
                  </div>
                  <div>
                    <label className="text-sm text-gray-600">
                      {t("date_label")}
                    </label>
                    <input
                      type="date"
                      value={detailsForm.date}
                      onChange={(e) =>
                        setDetailsForm((p) => ({ ...p, date: e.target.value }))
                      }
                      className="mt-1 w-full border rounded px-3 py-2 text-sm"
                      style={{
                        borderColor: "var(--border-color)",
                        backgroundColor: "var(--bg-card)",
                        color: "var(--text-main)",
                      }}
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm text-gray-600">
                    {t("category_label")}
                  </label>
                  <select
                    value={detailsForm.category}
                    onChange={(e) =>
                      setDetailsForm((p) => ({
                        ...p,
                        category: e.target.value,
                      }))
                    }
                    className="mt-1 w-full border rounded px-3 py-2 text-sm"
                    style={{
                      borderColor: "var(--border-color)",
                      backgroundColor: "var(--bg-card)",
                      color: "var(--text-main)",
                    }}
                  >
                    <option value="">
                      {t("choose_category") || "Choose category"}
                    </option>
                    {CATEGORIES.filter((c) => c !== "All Categories").map(
                      (c) => (
                        <option key={c} value={c}>
                          {categoryLabel(c)}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="text-sm text-gray-600">
                    {t("description") || "Description"}
                  </label>
                  <textarea
                    value={detailsForm.description}
                    onChange={(e) =>
                      setDetailsForm((p) => ({
                        ...p,
                        description: e.target.value,
                      }))
                    }
                    className="mt-1 w-full border rounded px-3 py-2 text-sm min-h-20"
                    style={{
                      borderColor: "var(--border-color)",
                      backgroundColor: "var(--bg-card)",
                      color: "var(--text-main)",
                    }}
                  />
                </div>
                <div className="flex gap-3 justify-end pt-2">
                  <button
                    onClick={handleCancelDetails}
                    className="px-4 py-2 rounded-lg border hover:opacity-80"
                    style={{
                      borderColor: "var(--border-color)",
                      color: "var(--text-main)",
                      backgroundColor: "var(--bg-secondary)",
                    }}
                  >
                    {t("cancel") || "Cancel"}
                  </button>
                  <button
                    onClick={handleSaveDetails}
                    className="px-4 py-2 rounded-lg font-semibold hover:opacity-90"
                    style={{
                      backgroundColor: "var(--color-primary-purple)",
                      color: "white",
                    }}
                  >
                    {t("save_receipt") || "Save receipt"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        <div
          className={`${
            theme === "dark" ? "bg-medium-gray" : "bg-white"
          } rounded-lg shadow overflow-hidden`}
        >
          <table className="min-w-full table-auto">
            <thead
              className={theme === "dark" ? "bg-medium-gray" : "bg-gray-50"}
            >
              <tr
                className={`${isArabic ? "text-right" : "text-left"} text-xs ${
                  theme === "dark" ? "text-gray-300" : "text-gray-600"
                }`}
              >
                <th className="p-4">{t("merchant_label")}</th>
                <th className="p-4">{t("date_label")}</th>
                <th className="p-4">{t("total_label")}</th>
                <th className="p-4">{t("category_label")}</th>
                <th className="p-4">{t("actions_label")}</th>
              </tr>
            </thead>
            <tbody>
              {loading && renderEmptyRow(t("loading") || "Loading receipts...")}
              {!loading && error && renderEmptyRow(error)}
              {!loading &&
                !error &&
                pageData.length === 0 &&
                renderEmptyRow(
                  !isAuthenticated
                    ? t("login_to_view") || "Please log in to view your receipts."
                    : receipts.length === 0
                    ? t("noReceipts") || "No receipts uploaded yet"
                    : t("receiptNotFound") || "Receipt was not found",
                  isAuthenticated
                )}
              {!loading &&
                !error &&
                pageData.map((r) => {
                  const merchant =
                    formatText(r.merchant?.name || r.merchant) || "-";
                  const dateStr = (() => {
                    const dt = parseISODate(r.createdAt || r.date);
                    return dt ? dt.toLocaleDateString() : "-";
                  })();
                  const amount = formatCurrency(r.total ?? r.amount);
                  const categoryText = formatCategory(r.category);
                  const id = r._id || r.id || `${merchant}-${dateStr}`;

                  return (
                    <tr key={id} className="border-t">
                      <td className="p-4">
                        <div
                          className={`font-medium ${
                            theme === "dark" ? "text-white" : "text-black"
                          }`}
                        >
                          {merchant}
                        </div>
                        <div
                          className={`${
                            theme === "dark"
                              ? "text-gray-300"
                              : "text-xs text-gray-500"
                          }`}
                        >
                          {formatText(r.desc || r.description) || ""}
                        </div>
                      </td>
                      <td
                        className={`${
                          theme === "dark"
                            ? "p-4 text-gray-300"
                            : "p-4 text-gray-600"
                        }`}
                      >
                        {dateStr}
                      </td>
                      <td
                        className={`p-4 font-semibold ${
                          theme === "dark" ? "text-white" : "text-black"
                        }`}
                      >
                        {amount}
                      </td>
                      <td className="p-4">
                        <span
                          className={`${
                            theme === "dark"
                              ? "inline-block px-3 py-1 text-sm rounded-full bg-gray-700 text-gray-200"
                              : "inline-block px-3 py-1 text-sm rounded-full bg-indigo-50 text-indigo-700"
                          }`}
                        >
                          {categoryText}
                        </span>
                      </td>
                      <td className="p-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleViewReceipt(id)}
                            className={`px-2 py-1 rounded text-sm ${
                              theme === "dark"
                                ? "text-blue-400 hover:bg-gray-700"
                                : "text-blue-600 hover:bg-blue-50"
                            }`}
                            title={t("view") || "View"}
                          >
                            {t("view") || "View"}
                          </button>
                          <button
                            onClick={() => handleEditReceipt(id)}
                            className={`px-2 py-1 rounded text-sm ${
                              theme === "dark"
                                ? "text-yellow-400 hover:bg-gray-700"
                                : "text-yellow-600 hover:bg-yellow-50"
                            }`}
                            title={t("edit") || "Edit"}
                          >
                            {t("edit") || "Edit"}
                          </button>
                          <button
                            onClick={() => handleDeleteClick(id)}
                            className={`px-2 py-1 rounded text-sm ${
                              theme === "dark"
                                ? "text-red-400 hover:bg-gray-700"
                                : "text-red-600 hover:bg-red-50"
                            }`}
                            title={t("delete") || "Delete"}
                          >
                            {t("delete") || "Delete"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>

          <div
            className={`p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 ${
              theme === "dark" ? "text-gray-300" : "text-gray-500"
            }`}
          >
            <div className="text-sm">
              {t("showing_receipts", {
                start: Math.min(filtered.length, (page - 1) * pageSize + 1),
                end: Math.min(filtered.length, page * pageSize),
                total: filtered.length,
              })}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => gotoPage(page - 1)}
                disabled={page === 1}
                className={`px-3 py-1 border rounded disabled:opacity-50 ${
                  theme === "dark"
                    ? "bg-transparent text-gray-300 border-gray-600"
                    : ""
                }`}
              >
                {t("previous")}
              </button>
              <div className="inline-flex items-center border rounded overflow-hidden">
                {Array.from({ length: totalPages }).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => gotoPage(i + 1)}
                    className={`px-3 py-1 ${
                      page === i + 1
                        ? "bg-purple-600 text-white"
                        : "text-gray-600"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <button
                onClick={() => gotoPage(page + 1)}
                disabled={page === totalPages}
                className={`px-3 py-1 border rounded disabled:opacity-50 ${
                  theme === "dark"
                    ? "bg-transparent text-gray-300 border-gray-600"
                    : ""
                }`}
              >
                {t("next")}
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
          <div
            className={`${
              theme === "dark"
                ? "bg-medium-gray text-white"
                : "bg-white text-black"
            } rounded-lg p-4 shadow`}
          >
            <div
              className={`${
                theme === "dark" ? "text-gray-300" : "text-gray-500"
              } text-xs`}
            >
              {t("total_receipts_this_month")}
            </div>
            <div className="text-xl font-bold mt-2">
              {stats.receiptsThisMonth}
            </div>
          </div>
          <div
            className={`${
              theme === "dark"
                ? "bg-medium-gray text-white"
                : "bg-white text-black"
            } rounded-lg p-4 shadow`}
          >
            <div
              className={`${
                theme === "dark" ? "text-gray-300" : "text-gray-500"
              } text-xs`}
            >
              {t("total_spent")}
            </div>
            <div className="text-xl font-bold mt-2">
              {formatCurrency(stats.totalSpent)}
            </div>
          </div>
          <div
            className={`${
              theme === "dark"
                ? "bg-medium-gray text-white"
                : "bg-white text-black"
            } rounded-lg p-4 shadow`}
          >
            <div
              className={`${
                theme === "dark" ? "text-gray-300" : "text-gray-500"
              } text-xs`}
            >
              {t("top_spending_category")}
            </div>
            <div className="text-xl font-bold mt-2">
              {formatCategory(stats.topCategory)}
            </div>
          </div>
          <div
            className={`${
              theme === "dark"
                ? "bg-medium-gray text-white"
                : "bg-white text-black"
            } rounded-lg p-4 shadow`}
          >
            <div
              className={`${
                theme === "dark" ? "text-gray-300" : "text-gray-500"
              } text-xs`}
            >
              {t("average_per_day")}
            </div>
            <div className="text-xl font-bold mt-2">
              {formatCurrency(stats.avgPerDay)}
            </div>
          </div>
        </div>

        <div
          className={`mt-6 rounded-2xl p-6 shadow ${
            theme === "dark"
              ? "bg-medium-gray text-white"
              : "bg-white text-black"
          }`}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className={`md:${i18n.language === 'ar' ? 'order-2' : 'order-1'}`}>
              <h2 className="text-xl font-bold">{t("view_full_report")}</h2>
              <div className="text-sm opacity-90">
                {t("view_report_summary")}
              </div>
            </div>
            <div className={`md:${i18n.language === 'ar' ? 'order-1 text-right' : 'order-2'}`}>
              <h3 className="text-lg font-semibold">{t("set_budget_goals")}</h3>
              <div className="text-sm opacity-90">
                {t("set_budget_goals_desc")}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            <div
              className={`p-4 rounded-lg border shadow flex flex-col justify-between h-full ${i18n.language === 'ar' ? 'md:order-2' : ''}`}
              style={{
                backgroundColor: "var(--bg-card)",
                color: "var(--text-main)",
                borderColor: "var(--border-color)",
              }}
            >
              <div>
                <p
                  className="text-sm font-medium mb-4 leading-relaxed"
                  style={{
                    color: "var(--text-muted)",
                    fontFamily: "var(--font-secondary)",
                  }}
                >
                  {t("view_report_highlight") ||
                    "Comprehensive monthly summary and exportable insights."}
                </p>
              </div>
              <div>
                <button
                  onClick={handleViewFullReport}
                  className="w-full py-3 rounded-lg font-semibold transition"
                  style={{
                    backgroundColor: "var(--color-primary-purple)",
                    color: "white",
                    fontFamily: "var(--font-primary)",
                  }}
                >
                  {t("view_full_report")}
                </button>
              </div>
            </div>
            <div
              className={`p-4 rounded-lg border shadow flex flex-col justify-between h-full ${i18n.language === 'ar' ? 'md:order-1' : ''}`}
              style={{
                backgroundColor: "var(--bg-card)",
                color: "var(--text-main)",
                borderColor: "var(--border-color)",
              }}
            >
              <div>
                <p
                  className="text-sm font-medium mb-4 leading-relaxed"
                  style={{
                    color: "var(--text-muted)",
                    fontFamily: "var(--font-secondary)",
                  }}
                >
                  {t("set_budget_highlight") ||
                    "Create and manage monthly and category budgets to control your spending."}
                </p>
              </div>
              <div>
                <button
                  onClick={handleSetBudgetGoals}
                  className="w-full py-3 rounded-lg font-semibold transition"
                  style={{
                    backgroundColor: "var(--color-primary-purple)",
                    color: "white",
                    fontFamily: "var(--font-primary)",
                  }}
                >
                  {t("set_budget_goals")}
                </button>
              </div>
            </div>
          </div>
        </div>

        {viewReceiptOpen && viewingReceipt && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center px-4 py-4">
            <div
              className={`w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl shadow-xl overflow-hidden ${
                theme === "dark"
                  ? "bg-medium-gray text-white"
                  : "bg-white text-black"
              }`}
            >
              <div
                className={`shrink-0 flex items-center justify-between p-6 pb-4 border-b ${
                  theme === "dark" ? "border-gray-700" : "border-gray-200"
                }`}
              >
                <h3 className="text-xl font-semibold">
                  {t("receipt_details")}
                </h3>
                <button
                  onClick={handleCloseViewReceipt}
                  className={`p-1 rounded-lg transition-colors ${
                    theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-100"
                  }`}
                >
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                    <div>
                      <label
                        className={`text-sm font-medium ${
                          theme === "dark" ? "text-gray-300" : "text-gray-600"
                        }`}
                      >
                        {t("merchant_label") || "Merchant"}
                      </label>
                      <p className="mt-1 text-lg font-semibold">
                        {formatText(
                          viewingReceipt?.merchant?.name ||
                            viewingReceipt?.merchant
                        ) || "-"}
                      </p>
                    </div>
                    <div>
                      <label
                        className={`text-sm font-medium ${
                          theme === "dark" ? "text-gray-300" : "text-gray-600"
                        }`}
                      >
                        {t("total_label") || "Total"}
                      </label>
                      <p className="mt-1 text-lg font-semibold text-purple-600">
                        {formatCurrency(
                          viewingReceipt?.total || viewingReceipt?.amount || 0
                        )}
                      </p>
                    </div>
                    <div>
                      <label
                        className={`text-sm font-medium ${
                          theme === "dark" ? "text-gray-300" : "text-gray-600"
                        }`}
                      >
                        {t("date_label") || "Date"}
                      </label>
                      <p className="mt-1">
                        {parseISODate(
                          viewingReceipt?.createdAt || viewingReceipt?.date
                        )?.toLocaleDateString() || "-"}
                      </p>
                    </div>
                    <div>
                      <label
                        className={`text-sm font-medium ${
                          theme === "dark" ? "text-gray-300" : "text-gray-600"
                        }`}
                      >
                        {t("category_label") || "Category"}
                      </label>
                      <p className="mt-1">
                        <span
                          className={`inline-block px-3 py-1 text-sm rounded-full ${
                            theme === "dark"
                              ? "bg-gray-700 text-gray-200"
                              : "bg-indigo-50 text-indigo-700"
                          }`}
                        >
                          {formatCategory(viewingReceipt?.category)}
                        </span>
                      </p>
                    </div>
                    {viewingReceipt?.description && (
                      <div>
                        <label
                          className={`text-sm font-medium ${
                            theme === "dark" ? "text-gray-300" : "text-gray-600"
                          }`}
                        >
                          {t("description") || "Description"}
                        </label>
                        <p className="mt-1">
                          {formatText(viewingReceipt.description)}
                        </p>
                      </div>
                    )}
                  </div>

                  {(viewingReceipt?.imageUrl ||
                    viewingReceipt?.image ||
                    viewingReceipt?.fileUrl) && (
                    <div>
                      <label
                        className={`text-sm font-medium ${
                          theme === "dark" ? "text-gray-300" : "text-gray-600"
                        }`}
                      >
                        {t("receipt_image") || "Receipt Image"}
                      </label>
                      <img
                        src={
                          viewingReceipt.imageUrl ||
                          viewingReceipt.image ||
                          viewingReceipt.fileUrl
                        }
                        alt="Receipt"
                        className="mt-2 w-full rounded-lg border"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div
                className={`shrink-0 flex justify-end gap-3 p-6 pt-4 border-t ${
                  theme === "dark" ? "border-gray-700" : "border-gray-200"
                }`}
              >
                <button
                  onClick={handleCloseViewReceipt}
                  className={`px-4 py-2 rounded-lg border font-medium transition-colors ${
                    theme === "dark"
                      ? "border-gray-600 text-gray-300 hover:bg-gray-700"
                      : "border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {t("close")}
                </button>
              </div>
            </div>
          </div>
        )}

        {deleteConfirmOpen && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center px-4">
            <div
              className={`w-full max-w-md rounded-2xl shadow-xl p-6 ${
                theme === "dark"
                  ? "bg-medium-gray text-white"
                  : "bg-white text-black"
              }`}
            >
              <h3 className="text-lg font-semibold mb-2">
                {t("confirm_delete_title") || "Delete Receipt?"}
              </h3>
              <p
                className={`text-sm mb-4 ${
                  theme === "dark" ? "text-gray-300" : "text-gray-600"
                }`}
              >
                {t("confirm_delete_body") ||
                  "Are you sure you want to delete this receipt? This action cannot be undone."}
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={handleCancelDelete}
                  disabled={isDeleting}
                  className={`px-4 py-2 rounded-lg border ${
                    theme === "dark"
                      ? "border-gray-600 text-gray-300 hover:bg-gray-700"
                      : "border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {t("cancel") || "Cancel"}
                </button>
                <button
                  onClick={handleConfirmDelete}
                  disabled={isDeleting}
                  className={`px-4 py-2 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700 ${
                    isDeleting ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  {isDeleting
                    ? t("deleting") || "Deleting..."
                    : t("delete") || "Delete"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Detailed Report Dialog */}
        {reportDialogOpen && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center px-4 py-4">
            <div
              className={`w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl shadow-xl overflow-hidden ${
                theme === "dark"
                  ? "bg-medium-gray text-white"
                  : "bg-white text-black"
              }`}
            >
              <div
                className={`shrink-0 flex items-center justify-between p-6 pb-4 border-b ${
                  theme === "dark" ? "border-gray-700" : "border-gray-200"
                }`}
              >
                <h3 className="text-xl md:text-2xl font-semibold">
                  {t("detailed_report")}
                </h3>
                <button
                  onClick={() => setReportDialogOpen(false)}
                  className={`p-1 rounded-lg transition-colors ${
                    theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-100"
                  }`}
                >
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-4">
                {loadingReport ? (
                  <div className="text-center py-12">
                    <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
                    <p className={`mt-4 ${theme === "dark" ? "text-white" : "text-black"}`}>{t("loading_report")}</p>
                  </div>
                ) : detailedReport ? (
                  <div className="space-y-6">
                    {/* Summary Section */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div
                        className={`p-4 rounded-lg ${
                          theme === "dark" ? "bg-gray-700" : "bg-gray-50"
                        }`}
                      >
                        <p className={`text-sm ${
                          theme === "dark" ? "text-white" : "text-gray-600"
                        }`}>
                          {t("total_spent")}
                        </p>
                        <p className="text-2xl font-bold text-purple-600">
                          ${detailedReport.summary?.totalSpent || "0.00"}
                        </p>
                      </div>
                      <div
                        className={`p-4 rounded-lg ${
                          theme === "dark" ? "bg-gray-700" : "bg-gray-50"
                        }`}
                      >
                        <p className={`text-sm ${
                          theme === "dark" ? "text-white" : "text-gray-600"
                        }`}>
                          {t("total_receipts")}
                        </p>
                        <p className={`text-2xl font-bold ${
                          theme === "dark" ? "text-white" : "text-black"
                        }`}>
                          {detailedReport.summary?.totalReceipts || 0}
                        </p>
                      </div>
                      <div
                        className={`p-4 rounded-lg ${
                          theme === "dark" ? "bg-gray-700" : "bg-gray-50"
                        }`}
                      >
                        <p className={`text-sm ${
                          theme === "dark" ? "text-white" : "text-gray-600"
                        }`}>
                          {t("avg_per_receipt")}
                        </p>
                        <p className={`text-2xl font-bold ${
                          theme === "dark" ? "text-white" : "text-black"
                        }`}>
                          ${detailedReport.summary?.averagePerReceipt || "0.00"}
                        </p>
                      </div>
                    </div>

                    {/* Category Breakdown with Budget */}
                    <div>
                      <h4 className="text-lg font-semibold mb-3">
                        {t("category_breakdown")}
                      </h4>
                      <div className="space-y-3">
                        {detailedReport.budgetComparison?.categories?.length > 0 
                          ? detailedReport.budgetComparison.categories.map((cat, idx) => (
                          <div
                            key={idx}
                            className={`p-3 rounded-lg ${
                              theme === "dark" ? "bg-gray-700" : "bg-gray-50"
                            }`}
                          >
                            <div className="flex justify-between items-center">
                              <span className="font-medium">
                                {CATEGORY_KEYS[cat.category] ? t(CATEGORY_KEYS[cat.category]) : (cat.category || t("unknown"))}
                              </span>
                              <div className="text-right">
                                <span className="text-purple-600 font-semibold">
                                  ${cat.spent?.toFixed(2) || "0.00"}
                                </span>
                                {cat.budget > 0 && (
                                  <span className={theme === "dark" ? "text-gray-300" : "text-gray-600"}>
                                    {" "}/ ${cat.budget?.toFixed(2)}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className={`text-sm mt-1 ${
                              theme === "dark" ? "text-gray-300" : "text-gray-600"
                            }`}>
                              {cat.count} {t("receipts")} • Avg: $
                              {cat.avgAmount?.toFixed(2) || "0.00"}
                            </div>
                            {/* Budget progress bar for category */}
                            {cat.budget > 0 && (
                              <div className="mt-2">
                                <div className="w-full bg-gray-200 rounded-full h-2">
                                  <div
                                    className={`h-2 rounded-full ${
                                      cat.percentage > 100
                                        ? "bg-red-500"
                                        : cat.percentage > 80
                                        ? "bg-yellow-500"
                                        : "bg-green-500"
                                    }`}
                                    style={{
                                      width: `${Math.min(cat.percentage, 100)}%`,
                                    }}
                                  ></div>
                                </div>
                                <div className={`text-xs mt-1 flex justify-between ${
                                  theme === "dark" ? "text-gray-400" : "text-gray-500"
                                }`}>
                                  <span>{cat.percentage?.toFixed(0) || 0}% {t("of_budget") || "of budget"}</span>
                                  <span className={cat.remaining >= 0 ? "text-green-500" : "text-red-500"}>
                                    {cat.remaining >= 0 
                                      ? `$${cat.remaining?.toFixed(2)} ${t("remaining") || "remaining"}`
                                      : `$${Math.abs(cat.remaining)?.toFixed(2)} ${t("over_budget") || "over budget"}`
                                    }
                                  </span>
                                </div>
                              </div>
                            )}
                          </div>
                        ))
                        : detailedReport.categoryBreakdown?.map((cat, idx) => (
                          <div
                            key={idx}
                            className={`p-3 rounded-lg ${
                              theme === "dark" ? "bg-gray-700" : "bg-gray-50"
                            }`}
                          >
                            <div className="flex justify-between items-center">
                              <span className="font-medium">
                                {CATEGORY_KEYS[cat._id] ? t(CATEGORY_KEYS[cat._id]) : (cat._id || t("unknown"))}
                              </span>
                              <span className="text-purple-600 font-semibold">
                                ${cat.total?.toFixed(2) || "0.00"}
                              </span>
                            </div>
                            <div className={`text-sm mt-1 ${
                              theme === "dark" ? "text-gray-300" : "text-gray-600"
                            }`}>
                              {cat.count} {t("receipts")} • Avg: $
                              {cat.avgAmount?.toFixed(2) || "0.00"}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Budget Comparison */}
                    {detailedReport.budgetComparison && (
                      <div>
                        <h4 className="text-lg font-semibold mb-3">
                          {t("budget_vs_actual")}
                        </h4>
                        <div
                          className={`p-4 rounded-lg mb-3 ${
                            theme === "dark" ? "bg-gray-700" : "bg-gray-50"
                          }`}
                        >
                          <div className="flex justify-between items-center mb-2">
                            <span className="font-medium">
                              {t("monthly_budget")}
                            </span>
                            <div className="text-right">
                              <span className="text-purple-600 font-semibold">
                                $
                                {detailedReport.budgetComparison.monthly?.spent?.toFixed(
                                  2
                                ) || "0.00"}
                              </span>
                              <span className={theme === "dark" ? "text-white" : "text-gray-700"}>
                                {" "}
                                / $
                                {detailedReport.budgetComparison.monthly?.budget?.toFixed(
                                  2
                                ) || "0.00"}
                              </span>
                            </div>
                          </div>
                          {detailedReport.budgetComparison.monthly?.budget >
                            0 && (
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className={`h-2 rounded-full ${
                                  detailedReport.budgetComparison.monthly
                                    .percentage > 100
                                    ? "bg-red-600"
                                    : "bg-green-600"
                                }`}
                                style={{
                                  width: `${Math.min(
                                    detailedReport.budgetComparison.monthly
                                      .percentage,
                                    100
                                  )}%`,
                                }}
                              ></div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Top Merchants */}
                    {detailedReport.topMerchants &&
                      detailedReport.topMerchants.length > 0 && (
                        <div>
                          <h4 className="text-lg font-semibold mb-3">
                            {t("top_merchants")}
                          </h4>
                          <div className="space-y-2">
                            {detailedReport.topMerchants
                              .slice(0, 5)
                              .map((merchant, idx) => (
                                <div
                                  key={idx}
                                  className={`p-3 rounded-lg flex justify-between ${
                                    theme === "dark"
                                      ? "bg-gray-700"
                                      : "bg-gray-50"
                                  }`}
                                >
                                  <span>{merchant._id || t("unknown")}</span>
                                  <div className="text-right">
                                    <span className="font-semibold text-purple-600">
                                      ${merchant.total?.toFixed(2) || "0.00"}
                                    </span>
                                    <span className={`text-sm ml-2 ${
                                      theme === "dark" ? "text-gray-300" : "text-gray-600"
                                    }`}>
                                      ({merchant.count} {t("receipts")})
                                    </span>
                                  </div>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}
                  </div>
                ) : null}
              </div>

              <div
                className={`shrink-0 flex justify-end gap-3 p-6 pt-4 border-t ${
                  theme === "dark" ? "border-gray-700" : "border-gray-200"
                }`}
              >
                <button
                  onClick={() => setReportDialogOpen(false)}
                  className={`px-4 py-2 rounded-lg border font-medium transition-colors ${
                    theme === "dark"
                      ? "border-gray-600 text-gray-300 hover:bg-gray-700"
                      : "border-gray-300 text-black hover:bg-gray-50"
                  }`}
                >
                  {t("close")}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Budget Goals Dialog */}
        {budgetDialogOpen && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center px-4 py-4">
            <div
              className={`w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl shadow-xl overflow-hidden ${
                theme === "dark"
                  ? "bg-medium-gray text-white"
                  : "bg-white text-black"
              }`}
            >
              <div
                className={`shrink-0 flex items-center justify-between p-6 pb-4 border-b ${
                  theme === "dark" ? "border-gray-700" : "border-gray-200"
                }`}
              >
                <h3 className="text-xl md:text-2xl font-semibold">
                  {t("set_budget_goals")}
                </h3>
                <button
                  onClick={() => setBudgetDialogOpen(false)}
                  className={`p-1 rounded-lg transition-colors ${
                    theme === "dark" ? "hover:bg-gray-700" : "hover:bg-gray-100"
                  }`}
                >
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-4">
                <div className="space-y-4">
                  {/* Monthly Budget */}
                  <div>
                    <label
                      className={`block text-sm font-medium mb-2 ${
                        theme === "dark" ? "text-gray-300" : "text-gray-700"
                      }`}
                    >
                      {t("monthly_budget_label")}
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={budgetGoals.monthly}
                      onChange={(e) =>
                        handleBudgetChange("monthly", e.target.value)
                      }
                      className={`w-full px-4 py-2 rounded-lg border ${
                        theme === "dark"
                          ? "bg-gray-700 border-gray-600 text-white"
                          : "bg-white border-gray-300"
                      }`}
                      placeholder={t("enter_monthly_budget")}
                    />
                  </div>

                  {/* Category Budgets */}
                  <div>
                    <label
                      className={`block text-sm font-medium mb-2 ${
                        theme === "dark" ? "text-gray-300" : "text-gray-700"
                      }`}
                    >
                      {t("category_budgets")}
                    </label>
                    <div className="space-y-3">
                      {Object.keys(budgetGoals.categories).map((category) => (
                        <div key={category} className="flex items-center gap-3">
                          <label
                            className={`w-40 text-sm ${
                              theme === "dark"
                                ? "text-gray-300"
                                : "text-gray-600"
                            }`}
                          >
                            {formatCategory(category)}
                          </label>
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={budgetGoals.categories[category]}
                            onChange={(e) =>
                              handleBudgetChange(category, e.target.value)
                            }
                            className={`flex-1 px-4 py-2 rounded-lg border ${
                              theme === "dark"
                                ? "bg-gray-700 border-gray-600 text-white"
                                : "bg-white border-gray-300"
                            }`}
                            placeholder="0.00"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div
                className={`shrink-0 flex justify-end gap-3 p-6 pt-4 border-t ${
                  theme === "dark" ? "border-gray-700" : "border-gray-200"
                }`}
              >
                <button
                  onClick={() => setBudgetDialogOpen(false)}
                  disabled={savingBudget}
                  className={`px-4 py-2 rounded-lg border font-medium transition-colors ${
                    theme === "dark"
                      ? "border-gray-600 text-gray-300 hover:bg-gray-700"
                      : "border-gray-300 hover:bg-gray-50"
                  }`}
                >
                  {t("cancel")}
                </button>
                <button
                  onClick={handleSaveBudgetGoals}
                  disabled={savingBudget}
                  className={`px-4 py-2 rounded-lg bg-purple-600 text-white font-semibold hover:bg-purple-700 transition-colors ${
                    savingBudget ? "opacity-50 cursor-not-allowed" : ""
                  }`}
                >
                  {savingBudget ? t("saving") : t("save")}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quota Limit Dialog */}
        {quotaLimitDialogOpen && (
          <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center px-4">
            <div
              className="w-full max-w-md rounded-2xl shadow-xl p-6"
              style={{
                backgroundColor: theme === "dark" ? "#1f2937" : "var(--bg-card)",
                color: theme === "dark" ? "#ffffff" : "var(--text-main)",
                border: theme === "dark" ? "1px solid #374151" : "1px solid var(--border-color)",
              }}
            >
              <h3 className="text-lg font-semibold mb-2">
                {t("quota_limit_title") || "Upload Limit Reached"}
              </h3>
              <p
                className="text-sm mb-4"
                style={{ color: theme === "dark" ? "#9ca3af" : "var(--text-muted)" }}
              >
                {t("quota_limit_message") || "You have reached your quota limit for this month. Upgrade your plan to upload more receipts."}
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setQuotaLimitDialogOpen(false)}
                  className="px-4 py-2 rounded-lg border hover:opacity-80"
                  style={{
                    borderColor: theme === "dark" ? "#4b5563" : "var(--border-color)",
                    color: theme === "dark" ? "#d1d5db" : "var(--text-main)",
                    backgroundColor: theme === "dark" ? "#374151" : "var(--bg-secondary)",
                  }}
                >
                  {t("cancel") || "Cancel"}
                </button>
                <button
                  onClick={() => {
                    setQuotaLimitDialogOpen(false);
                    navigate("/pricing");
                  }}
                  className="px-4 py-2 rounded-lg bg-purple-600 text-white hover:bg-purple-700"
                >
                  {t("quota_limit_subscribe") || "Subscribe"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
