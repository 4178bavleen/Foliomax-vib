import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import toast from "react-hot-toast";
import api from "../../context/api";
import { useAuth } from "../../context/AuthContext";
import { EyeCloseIcon, EyeIcon, LockIcon } from "../../icons";
import Label from "../form/Label";
import Input from "../form/input/InputField";
import Button from "../ui/button/Button";

type PasswordFieldProps = {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  visible: boolean;
  onToggleVisibility: () => void;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  autoComplete: string;
  error?: boolean;
};

function PasswordField({
  id,
  label,
  placeholder,
  value,
  visible,
  onToggleVisibility,
  onChange,
  autoComplete,
  error = false,
}: PasswordFieldProps) {
  return (
    <div>
      <Label htmlFor={id}>
        {label} <span className="text-error-500">*</span>
      </Label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          className="pr-11"
          error={error}
          required
        />
        <button
          type="button"
          onClick={onToggleVisibility}
          aria-label={visible ? `Hide ${label}` : `Show ${label}`}
          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
        >
          {visible ? (
            <EyeIcon className="fill-current size-5" />
          ) : (
            <EyeCloseIcon className="fill-current size-5" />
          )}
        </button>
      </div>
    </div>
  );
}

const PASSWORD_RULES = [
  { label: "At least 8 characters", test: (v: string) => v.length >= 8 },
  { label: "One uppercase letter", test: (v: string) => /[A-Z]/.test(v) },
  { label: "One lowercase letter", test: (v: string) => /[a-z]/.test(v) },
  { label: "One number", test: (v: string) => /\d/.test(v) },
  { label: "One special character", test: (v: string) => /[\W_]/.test(v) },
];

export default function ResetPasswordCard() {
  const { user } = useAuth();

  const [accountEmail, setAccountEmail] = useState<string>(user?.email || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get("/foliomax/profile/me")
      .then((res) => {
        const email = res?.data?.user?.email;
        if (active && email) {
          setAccountEmail(email);
        }
      })
      .catch(() => {
        // Fallback to AuthContext email if profile fetch fails
      });
    return () => {
      active = false;
    };
  }, []);

  const isPasswordStrong = PASSWORD_RULES.every((rule) =>
    rule.test(newPassword)
  );
  const passwordsMismatch =
    confirmPassword.length > 0 && newPassword !== confirmPassword;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    setErrorMsg("");
    setSuccessMsg("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setErrorMsg("Please fill in all password fields.");
      return;
    }

    if (!isPasswordStrong) {
      setErrorMsg(
        "New password must be at least 8 characters and include uppercase, lowercase, number, and symbol."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("New password and confirm password do not match.");
      return;
    }

    if (newPassword === currentPassword) {
      setErrorMsg("New password must be different from your current password.");
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await api.put("/foliomax/profile/change-password", {
        currentPassword,
        newPassword,
        confirmPassword,
      });

      const msg = data?.message || "Admin password reset successfully.";
      setSuccessMsg(msg);
      toast.success(msg);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      let msg = "Failed to reset password. Please try again.";
      if (typeof err === "object" && err && "response" in err) {
        const axiosErr = err as {
          response?: { data?: { error?: string; message?: string } };
        };
        msg =
          axiosErr.response?.data?.error ||
          axiosErr.response?.data?.message ||
          msg;
      } else if (err instanceof Error) {
        msg = err.message;
      }
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-5 border border-gray-200 rounded-2xl dark:border-gray-800 lg:p-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15 dark:text-brand-400">
            <LockIcon className="fill-current size-5" />
          </div>
          <div>
            <h4 className="text-lg font-semibold text-gray-800 dark:text-white/90">
              Reset Admin Password
            </h4>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              Update the password for{" "}
              <span className="font-medium text-gray-700 dark:text-gray-300">
                {accountEmail || "your admin account"}
              </span>
              .
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 max-w-2xl">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="lg:col-span-2">
            <PasswordField
              id="current-password"
              label="Current Password"
              placeholder="Enter current password"
              value={currentPassword}
              visible={showCurrent}
              onToggleVisibility={() => setShowCurrent((v) => !v)}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>

          <PasswordField
            id="new-password"
            label="New Password"
            placeholder="Enter new password"
            value={newPassword}
            visible={showNew}
            onToggleVisibility={() => setShowNew((v) => !v)}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            error={newPassword.length > 0 && !isPasswordStrong}
          />

          <PasswordField
            id="confirm-password"
            label="Confirm New Password"
            placeholder="Re-enter new password"
            value={confirmPassword}
            visible={showConfirm}
            onToggleVisibility={() => setShowConfirm((v) => !v)}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            error={passwordsMismatch}
          />
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50 p-3.5 dark:border-gray-800 dark:bg-white/[0.02]">
          <p className="mb-2 text-xs font-medium text-gray-600 dark:text-gray-400">
            Password requirements:
          </p>
          <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {PASSWORD_RULES.map((rule) => {
              const passed = newPassword.length > 0 && rule.test(newPassword);
              return (
                <li
                  key={rule.label}
                  className={`flex items-center gap-2 text-xs ${
                    passed
                      ? "text-success-600 dark:text-success-400"
                      : "text-gray-500 dark:text-gray-400"
                  }`}
                >
                  <span
                    className={`inline-block h-1.5 w-1.5 rounded-full ${
                      passed
                        ? "bg-success-500"
                        : "bg-gray-300 dark:bg-gray-600"
                    }`}
                  />
                  {rule.label}
                </li>
              );
            })}
          </ul>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-700 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-400"
          >
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="rounded-lg border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-700 dark:border-success-500/30 dark:bg-success-500/10 dark:text-success-400"
          >
            {successMsg}
          </div>
        )}

        <div className="flex items-center gap-3">
          <Button type="submit" size="sm" disabled={submitting}>
            {submitting ? "Resetting Password..." : "Reset Password"}
          </Button>
        </div>
      </form>
    </div>
  );
}
