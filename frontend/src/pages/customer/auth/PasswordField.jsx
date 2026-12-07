import React, { useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";

/**
 * Password input with an accessible visibility toggle button.
 */
const PasswordField = ({
  wrapperClassName = "h-password-wrapper",
  buttonClassName = "h-eye-icon",
  ...inputProps
}) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className={wrapperClassName}>
      <input
        {...inputProps}
        type={showPassword ? "text" : "password"}
      />
      <button
        type="button"
        className={buttonClassName}
        onClick={() => setShowPassword((prev) => !prev)}
        aria-label={showPassword ? "Hide password" : "Show password"}
        aria-pressed={showPassword}
      >
        {showPassword ? <FiEyeOff /> : <FiEye />}
      </button>
    </div>
  );
};

export default PasswordField;
