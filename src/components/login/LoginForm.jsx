import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Mail, Lock } from "lucide-react";
import InputField from "../common/InputField.jsx";
import PasswordInputField from "../common/PasswordInputField.jsx";
import PrimaryButton from "../common/PrimaryButton.jsx";
import i18n from "../../i18n.js";
import useDarkMode from "../pricing/useDarkMode.js";
import { authService } from "../../services/auth.service.js";
import { useNavigate, Link } from "react-router-dom";

const LoginForm = () => {
  const { t } = useTranslation();
  const isDarkMode = useDarkMode();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    rememberMe: true,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const validate = () => {
    const tempErrors = {};
    if (!formData.email) tempErrors.email = t("email_required");
    else if (!/\S+@\S+\.\S+/.test(formData.email))
      tempErrors.email = t("email_invalid");

    if (!formData.password) tempErrors.password = t("password_required");

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    
    if (validate()) {
      setLoading(true);
      try {
        const response = await authService.login(formData.email, formData.password);
        console.log("Login successful:", response);
        // Redirect to home after successful login
        navigate("/");
      } catch (error) {
        const rawMsg = error.response?.data?.message || "Login failed. Please try again.";
        // Map common backend message to localized string
        const lower = String(rawMsg).toLowerCase();
        const localized =
          lower.includes("incorrect") || lower.includes("invalid")
            ? t("incorrect_credentials")
            : rawMsg;
        setApiError(localized);
        console.error("Login error:", error);
      } finally {
        setLoading(false);
      }
    }
  };

  const isArabic = i18n.language === "ar";

  return (
    <form
      className={`space-y-4 ${isArabic ? "text-right" : "text-left"}`}
      onSubmit={handleSubmit}
    >
      {apiError && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative">
          {apiError}
        </div>
      )}
      
      <InputField
        label={t("email")}
        type="email"
        name="email"
        value={formData.email}
        onChange={handleChange}
        placeholder={t("email_placeholder")}
        icon={Mail}
        className={isArabic ? "text-right" : "text-left pl-10"}
        disabled={loading}
      />
      {errors.email && <p className="text-red-500 text-sm">{errors.email}</p>}

      <PasswordInputField
        label={t("password")}
        name="password"
        value={formData.password}
        onChange={handleChange}
        placeholder={t("password_placeholder")}
        required
      />
      {errors.password && (
        <p className="text-red-500 text-sm">{errors.password}</p>
      )}

      <div className="flex items-center justify-between text-sm ">
        <label className="flex items-center font-400 cursor-pointer">
          <input
            type="checkbox"
            name="rememberMe"
            checked={formData.rememberMe}
            onChange={handleChange}
            className="w-4 h-4 border-gray-300 rounded-lg cursor-pointer"
          />
          <span className={`${isArabic ? "mr-2" : "ml-2"}`}>
            {t("remember_me")}
          </span>
        </label>
        <Link to="/forgot-password" className="transition duration-150 font-bold">
          {t("forgot_password")}
        </Link>
      </div>

      <PrimaryButton disabled={loading}>
        {loading ? t("logging in..") || "Logging in..." : t("login_button")}
      </PrimaryButton>

      <div
        style={{ color: isDarkMode ? "white" : "var(--text-main)" }}
        className="text-center mt-6 text-gray-600"
      >
        {t("signup_text")}
        <Link
          to="/register"
          className={`font-bold ${isArabic ? "mr-1" : "ml-1"}`}
        >
          {t("signup_button")}
        </Link>
      </div>
    </form>
  );
};

export default LoginForm;
