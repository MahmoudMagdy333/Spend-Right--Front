import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import axios from "axios";
import HeaderLogo from "../../components/login/HeaderLogo.jsx";
import PasswordInputField from "../../components/common/PasswordInputField.jsx";
import PrimaryButton from "../../components/common/PrimaryButton.jsx";

const ResetPasswordPage = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!password || !passwordConfirm) {
      setError(t("password_required") || "Password is required");
      return;
    }
    if (password !== passwordConfirm) {
      setError(t("passwords_not_match") || "Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const authBase = import.meta.env.VITE_AUTH_URL || 'https://spend-right-backend.vercel.app/api/v9/auth';
    const response = await axios.patch(
        `${authBase}/reset-password/${token}`,
        { password, passwordConfirm }
      );

      if (response.data?.status === "success") {
        setSuccess(t("password_reset_success") || "Password reset successfully. You can log in now.");
        // Store token/user so the user is logged in immediately
        const newToken = response.data?.token;
        const user = response.data?.data?.user;
        if (newToken) localStorage.setItem("token", newToken);
        if (user) localStorage.setItem("user", JSON.stringify(user));
        setTimeout(() => navigate("/login"), 1200);
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Reset failed. The link may be invalid or expired.";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-(--bg-secondary)">
      <div className="max-w-md w-full bg-(--bg-card) text-(--text-main) rounded-2xl shadow-lg border border-(--border-color) p-8">
        <HeaderLogo />
        <h1 className="text-2xl font-bold mt-6 mb-2">{t("reset_password_title") || "Reset your password"}</h1>
        <p className="text-sm text-(--text-muted) mb-6">
          {t("reset_password_subtitle") || "Create a new password to access your account."}
        </p>

        {error && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 text-red-700 px-3 py-2 text-sm">
            {error}
          </div>
        )}
        {success && (
          <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 px-3 py-2 text-sm">
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <PasswordInputField
            label={t("new_password") || "New Password"}
            name="password"
            placeholder={t("password_placeholder") || "Enter new password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <PasswordInputField
            label={t("confirm_new_password") || "Confirm Password"}
            name="passwordConfirm"
            placeholder={t("confirm_password_placeholder") || "Confirm new password"}
            value={passwordConfirm}
            onChange={(e) => setPasswordConfirm(e.target.value)}
            required
          />
          <PrimaryButton type="submit" disabled={loading} fullWidth={true}>
            {loading ? t("resetting") || "Resetting..." : t("reset_password_button") || "Reset Password"}
          </PrimaryButton>
        </form>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
