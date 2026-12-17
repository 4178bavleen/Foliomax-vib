import React, { useState, useEffect } from "react";
import "./Login.css";
import { useNavigate } from "react-router-dom";
import PasswordField from "./PasswordField";

const Login = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [keepLoggedIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [resending, setResending] = useState(false);

  const [isOtpMode, setIsOtpMode] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  /* ================= AUTO LOGIN ================= */
  useEffect(() => {
    const token =
      localStorage.getItem("foliomax_accessToken") ||
      sessionStorage.getItem("foliomax_accessToken");

    if (!token) return;

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));

      if (payload.exp * 1000 > Date.now()) {
        let redirectTo =
          localStorage.getItem("redirectAfterLogin") || "/";
        if (redirectTo === "/customer") redirectTo = "/";

        localStorage.removeItem("redirectAfterLogin");
        navigate(redirectTo, { replace: true });
      } else {
        localStorage.clear();
        sessionStorage.clear();
      }
    } catch {
      // ignore invalid token
    }
  }, [navigate]);

  /* ================= INPUT ================= */
  const handleChange = (e) => {
    const { id, value } = e.target;
    setForm((prev) => ({ ...prev, [id]: value }));
    if (id === "email" && otpSent) {
      setOtpSent(false);
      setOtp("");
    }
  };

  /* ================= PASSWORD LOGIN ================= */
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.email || !form.password) {
      return setMessage({ type: "error", text: "All fields are required" });
    }

    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_BASE}/foliomax/auth/login`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        }
      );

      const data = await res.json().catch(() => ({}));
      setLoading(false);

      if (!res.ok || !data.ok) {
        const needsVerification =
          res.status === 403 &&
          (data.code === "EMAIL_NOT_VERIFIED" || /verify (your )?email/i.test(data.error || ""));
        const needsSignup =
          res.status === 404 || data.code === "ACCOUNT_NOT_FOUND";

        return setMessage({
          type: "error",
          text: data.error || "Login failed. Please check your credentials.",
          action: needsVerification ? "resend" : needsSignup ? "signup" : undefined,
        });
      }

      const storage = keepLoggedIn ? localStorage : sessionStorage;
      storage.setItem("foliomax_accessToken", data.accessToken);
      storage.setItem("foliomax_refreshToken", data.refreshToken);

      let redirectTo =
        localStorage.getItem("redirectAfterLogin") || "/";
      if (redirectTo === "/customer") redirectTo = "/";

      localStorage.removeItem("redirectAfterLogin");

      navigate(redirectTo, { replace: true });
    } catch {
      setLoading(false);
      setMessage({
        type: "error",
        text: "Server error. Please try again.",
      });
    }
  };

  /* ================= RESEND VERIFICATION EMAIL ================= */
  const handleResendVerification = async () => {
    const email = form.email.trim().toLowerCase();

    if (!email) {
      return setMessage({ type: "error", text: "Enter your email first" });
    }

    setResending(true);
    setMessage(null);

    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_BASE}/foliomax/auth/resend-verification`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        }
      );

      const data = await res.json();

      if (!res.ok || !data.ok) {
        return setMessage({
          type: "error",
          text: data.error || "Failed to resend verification email",
        });
      }

      setMessage({ type: "success", text: data.message });
    } catch {
      setMessage({
        type: "error",
        text: "Network error. Try again.",
      });
    } finally {
      setResending(false);
    }
  };

  /* ================= SEND OTP ================= */
  const handleSendOtp = async () => {
    if (!form.email) {
      return setMessage({ type: "error", text: "Enter email first" });
    }

    setOtpLoading(true);
    setMessage(null);

    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_BASE}/foliomax/auth/send-otp`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: form.email }),
        }
      );

      const data = await res.json();
      setOtpLoading(false);

      if (!res.ok || !data.ok) {
        return setMessage({
          type: "error",
          text: data.error || "Failed to send OTP",
        });
      }

      setOtpSent(true);
      setMessage({
        type: "success",
        text: "OTP sent to your email",
      });
    } catch {
      setOtpLoading(false);
      setMessage({
        type: "error",
        text: "Network error. Try again.",
      });
    }
  };

  /* ================= VERIFY OTP ================= */
  const handleVerifyOtp = async (e) => {
    e.preventDefault();

    if (!otpSent) {
      return handleSendOtp();
    }

    if (!otp) {
      return setMessage({ type: "error", text: "Enter OTP" });
    }

    setLoading(true);
    setMessage(null);

    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_BASE}/foliomax/auth/verify-otp`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email: form.email,
            otp,
          }),
        }
      );

      const data = await res.json();
      setLoading(false);

      if (!res.ok || !data.ok) {
        return setMessage({
          type: "error",
          text: data.error || "Invalid OTP",
        });
      }

      const storage = keepLoggedIn ? localStorage : sessionStorage;
      storage.setItem("foliomax_accessToken", data.accessToken);
      storage.setItem("foliomax_refreshToken", data.refreshToken);

      let redirectTo =
        localStorage.getItem("redirectAfterLogin") || "/";
      if (redirectTo === "/customer") redirectTo = "/";

      localStorage.removeItem("redirectAfterLogin");

      navigate(redirectTo, { replace: true });
    } catch {
      setLoading(false);
      setMessage({
        type: "error",
        text: "Verification failed. Try again.",
      });
    }
  };

  return (
    <div className="h-login-root">
      <div className="h-login-left">
        <div className="h-login-left-inner">
          <div className="h-login-form-wrapper">

            <div className="h-logo-container">
              <img
                src="/assets/images/updated-logo.svg"
                alt="FolioMax Logo"
                className="h-logo-image"
              />
            </div>

            <h1 className="h-login-title">Sign In</h1>

            <p className="h-login-subtitle">
              {isOtpMode
                ? "Login using OTP"
                : "Enter your email and password"}
            </p>

            {/* TOGGLE */}
            <div className="h-login-toggle">
              <button
                type="button"
                className={!isOtpMode ? "h-toggle-btn active" : "h-toggle-btn"}
                onClick={() => {
                  setIsOtpMode(false);
                  setOtpSent(false);
                  setOtp("");
                  setMessage(null);
                }}
              >
                Password
              </button>

              <button
                type="button"
                className={isOtpMode ? "h-toggle-btn active" : "h-toggle-btn"}
                onClick={() => {
                  setIsOtpMode(true);
                  setOtpSent(false);
                  setOtp("");
                  setMessage(null);
                }}
              >
                OTP
              </button>
            </div>

            {message && (
              <div className={`h-msg ${message.type}`}>
                {message.text}
                {message.action === "resend" && (
                  <div>
                    <button
                      type="button"
                      className="h-resend-btn"
                      onClick={handleResendVerification}
                      disabled={resending}
                    >
                      {resending ? "Sending..." : "Resend verification email"}
                    </button>
                  </div>
                )}
                {message.action === "signup" && (
                  <div>
                    <button
                      type="button"
                      className="h-resend-btn"
                      onClick={() => navigate("/signup")}
                    >
                      Create an account
                    </button>
                  </div>
                )}
              </div>
            )}

            <form
              onSubmit={isOtpMode ? handleVerifyOtp : handleSubmit}
              className="h-login-form"
            >
              <div className="h-field">
                <label>Email*</label>
                <input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
              </div>

              {!isOtpMode && (
                <div className="h-field">
                  <label htmlFor="password">Password*</label>
                  <PasswordField
                    id="password"
                    value={form.password}
                    onChange={handleChange}
                    required
                  />
                  <div className="h-forgot-row">
                    <button
                      type="button"
                      className="h-text-link"
                      onClick={() => navigate("/forgot-password")}
                    >
                      Forgot password?
                    </button>
                  </div>
                </div>
              )}

              {isOtpMode && !otpSent && (
                <button
                  type="button"
                  className="h-primary-btn"
                  onClick={handleSendOtp}
                  disabled={otpLoading}
                >
                  {otpLoading ? "Sending OTP..." : "Send OTP"}
                </button>
              )}

              {isOtpMode && otpSent && (
                <>
                  <div className="h-field">
                    <label htmlFor="otp">OTP*</label>
                    <input
                      id="otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="Enter 6-digit OTP"
                      required
                    />
                  </div>

                  <button type="submit" className="h-primary-btn" disabled={loading}>
                    {loading ? "Verifying..." : "Verify OTP & Sign In"}
                  </button>

                  <button
                    type="button"
                    className="h-text-link h-resend-otp-btn"
                    onClick={handleSendOtp}
                    disabled={otpLoading}
                  >
                    {otpLoading ? "Sending..." : "Resend OTP"}
                  </button>
                </>
              )}

              {!isOtpMode && (
                <button type="submit" className="h-primary-btn">
                  {loading ? "Signing In..." : "Sign In"}
                </button>
              )}
            </form>

            <p className="h-register-text">
              Don't have an account?{" "}
              <button
                type="button"
                className="h-text-link"
                onClick={() => navigate("/signup")}
              >
                Create an account
              </button>
            </p>

          </div>
          <p className="h-left-footer">©2026 Foliomax. All Rights Reserved.</p>
        </div>
      </div>

      <div className="h-login-right">
        <div className="h-right-gradient" />
      </div>
    </div>
  );
};

export default Login;