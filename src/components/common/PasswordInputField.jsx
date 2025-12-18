import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

const PasswordInputField = ({
  label,
  name,
  value,
  onChange,
  placeholder,
  required = false,
}) => {
  const [showPassword, setShowPassword] = useState(false);

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className="space-y-2">
      <label
        htmlFor={name}
        className="text-sm font-medium block"
        style={{
          color: "var(--text-main)",
          fontFamily: "var(--font-primary)",
          fontWeight: 700,
        }}
      >
        {label}
      </label>

      <div className="relative">
        <input
          id={name}
          name={name}
          type={showPassword ? "text" : "password"}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          className="w-full pr-12 pl-3 py-3 border rounded-xl
                     focus:ring-2 focus:ring-[var(--secondary)] focus:border-[var(--secondary)] transition duration-150 shadow-sm"
          style={{
            backgroundColor: "var(--bg-card)",
            color: "var(--text-main)",
            border: "var(--border-color)",
          }}
        />
        
        <button
          type="button"
          onClick={togglePasswordVisibility}
          className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          {showPassword ? (
            <EyeOff size={20} className="text-gray-500 hover:text-gray-700" />
          ) : (
            <Eye size={20} className="text-gray-500 hover:text-gray-700" />
          )}
        </button>
      </div>
    </div>
  );
};

export default PasswordInputField;
