import { useState } from "react";
import { X, Mail, Loader2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";
import { useAppContext } from "@/contexts/useAppContext";
import { adminService } from "@/services/admin.service";

export default function AddAdminModal({ isOpen, onClose, onSuccess }) {
  const { t, i18n } = useTranslation();
  const { theme } = useAppContext();
  const isDark = theme === "dark";
  const isRTL = i18n.language?.startsWith("ar");

  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim()) {
      setError(t("email_required") || "Email is required");
      return;
    }

    if (!/\S+@\S+\.\S+/.test(email)) {
      setError(t("email_invalid") || "Please enter a valid email");
      return;
    }

    setIsSubmitting(true);

    try {
      // Find user by email and update role via existing admin endpoint
      const all = await adminService.getAllUsers();
      const users = all?.users || all || [];
      const found = users.find((u) => (u.email || "").toLowerCase() === email.trim().toLowerCase());

      if (!found) {
        setError(t("addAdmin.error") || "User not found. Ensure the user exists before promoting.");
        setIsSubmitting(false);
        return;
      }

      await adminService.updateUser(found.id || found._id, { role: "admin" });

      if (onSuccess) {
        onSuccess(t("addAdmin.success") || "User has been promoted to admin successfully");
      }

      setEmail("");
      onClose();
    } catch (err) {
      console.error("Failed to add admin:", err);
      setError(err.response?.data?.message || t("addAdmin.error") || "Failed to add admin. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setEmail("");
    setError("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={handleClose}
      />
      
      {/* Modal */}
      <div 
        className={`relative w-full max-w-md mx-4 rounded-2xl shadow-2xl ${
          isDark ? "bg-gray-800 border border-gray-700" : "bg-white"
        }`}
        dir={isRTL ? "rtl" : "ltr"}
      >
        {/* Header */}
        <div className={`flex items-center justify-between p-6 border-b ${
          isDark ? "border-gray-700" : "border-gray-200"
        }`}>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-sky-100 dark:bg-sky-900">
              <UserPlus className="h-5 w-5 text-sky-600 dark:text-sky-400" />
            </div>
            <h2 className={`text-xl font-semibold ${isDark ? "text-white" : "text-gray-900"}`}>
              {t("addAdmin.modalTitle") || "Add New Administrator"}
            </h2>
          </div>
          <button
            onClick={handleClose}
            className={`p-2 rounded-lg transition-colors ${
              isDark 
                ? "hover:bg-gray-700 text-gray-400" 
                : "hover:bg-gray-100 text-gray-500"
            }`}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6">
          <div className="mb-4">
            <label 
              htmlFor="admin-email" 
              className={`block text-sm font-medium mb-2 ${
                isDark ? "text-gray-300" : "text-gray-700"
              }`}
            >
              {t("addAdmin.emailLabel") || "Admin Email Address"}
            </label>
            <div className="relative">
              <Mail className={`absolute ${isRTL ? "right-3" : "left-3"} top-1/2 -translate-y-1/2 h-5 w-5 ${
                isDark ? "text-gray-500" : "text-gray-400"
              }`} />
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t("addAdmin.emailPlaceholder") || "Enter email address"}
                disabled={isSubmitting}
                className={`w-full ${isRTL ? "pr-10 pl-4" : "pl-10 pr-4"} py-3 rounded-lg border ${
                  isDark
                    ? "bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:border-sky-500"
                    : "bg-white border-gray-300 text-gray-900 placeholder-gray-400 focus:border-sky-500"
                } focus:outline-none focus:ring-2 focus:ring-sky-500/20 transition-colors`}
              />
            </div>
            <p className={`mt-2 text-xs ${isDark ? "text-gray-400" : "text-gray-500"}`}>
              {t("addAdmin.emailHelp") || "Enter the email of the user to promote to admin"}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-100 dark:bg-red-900/30 border border-red-200 dark:border-red-800">
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className={`flex gap-3 ${isRTL ? "flex-row-reverse" : ""}`}>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={isSubmitting}
              className={`flex-1 ${
                isDark
                  ? "border-gray-600 text-gray-300 hover:bg-gray-700"
                  : "border-gray-300 text-gray-700 hover:bg-gray-50"
              }`}
            >
              {t("addAdmin.cancel") || "Cancel"}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || !email.trim()}
              className="flex-1 bg-sky-600 hover:bg-sky-700 text-white"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className={`h-4 w-4 animate-spin ${isRTL ? "ml-2" : "mr-2"}`} />
                  {t("addAdmin.submitting") || "Adding..."}
                </>
              ) : (
                <>
                  <UserPlus className={`h-4 w-4 ${isRTL ? "ml-2" : "mr-2"}`} />
                  {t("addAdmin.submit") || "Add Admin"}
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
