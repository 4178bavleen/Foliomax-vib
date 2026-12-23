import React, { useState, useEffect } from "react";
import { getToken } from "../../utils/auth";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:3010";

const UpiPaymentModal = ({
  isOpen,
  onClose,
  plans = [],
  selectedPlan,
  onSelectPlan,
  subscriptionInfo = null,
  onSubmitted,
}) => {
  const [step, setStep] = useState("select"); // "select" | "pay" | "submitted"
  const [upiSession, setUpiSession] = useState(null);
  const [utrNumber, setUtrNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [useStandardQr, setUseStandardQr] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    if (isOpen) {
      setStep("select");
      setUpiSession(null);
      setUtrNumber("");
      setError("");
      setSuccessMsg("");
      setCopied(false);
      setUseStandardQr(false);
    }

    // Pause strict focus-loss blackout while paying via external UPI app
    window.dispatchEvent(
      new CustomEvent("foliomax:blur-pause", { detail: { paused: isOpen } })
    );
    return () => {
      if (isOpen) {
        window.dispatchEvent(
          new CustomEvent("foliomax:blur-pause", { detail: { paused: false } })
        );
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleInitiateUpi = async () => {
    const token = getToken();
    if (!token) {
      setError("Please login first to continue.");
      return;
    }
    if (!selectedPlan) {
      setError("Please select a subscription plan.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_BASE}/foliomax/payment/upi/initiate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ planId: selectedPlan.id }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to generate UPI payment details.");
      }

      setUpiSession(data.payment);
      setStep("pay");
    } catch (err) {
      setError(err.message || "Unable to initiate UPI payment.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyUpi = async () => {
    if (!upiSession?.upiId) return;
    try {
      await navigator.clipboard.writeText(upiSession.upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmitUtr = async (e) => {
    e.preventDefault();
    const token = getToken();
    if (!token) {
      setError("Please login first.");
      return;
    }

    const trimmed = utrNumber.trim();
    if (!/^[A-Za-z0-9_-]{6,40}$/.test(trimmed)) {
      setError(
        "Enter a valid UTR / transaction reference (6-40 letters or numbers)."
      );
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${API_BASE}/foliomax/payment/upi/submit-utr`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          paymentId: upiSession.id,
          utrNumber: trimmed,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Failed to submit UTR.");
      }

      setSuccessMsg(
        data.message ||
          "Payment submitted! Pending admin verification."
      );
      setStep("submitted");
      window.dispatchEvent(new Event("subscription-updated"));
      if (onSubmitted) onSubmitted(data);
    } catch (err) {
      setError(err.message || "Failed to submit UTR.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.62)",
        backdropFilter: "blur(6px)",
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "#ffffff",
          borderRadius: "20px",
          width: "100%",
          maxWidth: step === "select" ? "760px" : "520px",
          maxHeight: "92vh",
          overflowY: "auto",
          padding: "30px",
          position: "relative",
          boxShadow: "0 24px 64px rgba(0,0,0,0.28)",
          color: "#0f172a",
        }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          style={{
            position: "absolute",
            top: "16px",
            right: "16px",
            border: "none",
            background: "#f1f5f9",
            width: "34px",
            height: "34px",
            borderRadius: "50%",
            cursor: "pointer",
            fontWeight: 700,
          }}
        >
          ✕
        </button>

        {step === "select" && (
          <>
            <h2 style={{ textAlign: "center", fontWeight: 700, marginBottom: "6px" }}>
              {subscriptionInfo?.active
                ? "Renew or Extend Your Plan"
                : "Choose Your Plan"}
            </h2>
            <p style={{ textAlign: "center", color: "#64748b", marginBottom: "20px", fontSize: "14px" }}>
              {subscriptionInfo?.active
                ? "Unused days roll over automatically after admin verification."
                : "Pay directly via UPI and submit your UTR reference for verification."}
            </p>

            {subscriptionInfo?.pendingPayment && (
              <div
                style={{
                  background: "#fffbeb",
                  border: "1px solid #fcd34d",
                  color: "#92400e",
                  padding: "10px 14px",
                  borderRadius: "10px",
                  fontSize: "13px",
                  marginBottom: "18px",
                }}
              >
                You currently have a payment pending verification (UTR:{" "}
                <strong>{subscriptionInfo.pendingPayment.utrNumber}</strong>).
              </div>
            )}

            {error && (
              <div
                style={{
                  background: "#fee2e2",
                  color: "#991b1b",
                  padding: "10px 14px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  marginBottom: "16px",
                }}
              >
                {error}
              </div>
            )}

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                gap: "16px",
              }}
            >
              {plans.map((plan, index) => {
                const isActive = selectedPlan?.id === plan.id;
                const isPopular = index === 1;
                return (
                  <div
                    key={plan.id}
                    onClick={() => onSelectPlan(plan)}
                    style={{
                      border: isActive
                        ? "2px solid #324e31"
                        : "1px solid #e2e8f0",
                      borderRadius: "14px",
                      padding: "22px 16px",
                      cursor: "pointer",
                      textAlign: "center",
                      position: "relative",
                      background: isActive ? "#f0fdf4" : "#ffffff",
                      transition: "all 0.2s ease",
                    }}
                  >
                    {isPopular && (
                      <div
                        style={{
                          position: "absolute",
                          top: "-10px",
                          left: "50%",
                          transform: "translateX(-50%)",
                          background: "#324e31",
                          color: "#fff",
                          padding: "3px 10px",
                          fontSize: "11px",
                          fontWeight: 700,
                          borderRadius: "20px",
                        }}
                      >
                        Most Popular
                      </div>
                    )}
                    <h4 style={{ marginBottom: "8px", fontSize: "17px", fontWeight: 700 }}>
                      {plan.name}
                    </h4>
                    <div style={{ fontSize: "28px", fontWeight: 800, color: "#324e31" }}>
                      ₹{plan.price}
                    </div>
                    <p style={{ color: "#64748b", margin: "4px 0 0", fontSize: "13px" }}>
                      {plan.duration} {plan.duration === 1 ? "month" : "months"}
                    </p>
                    {isActive && (
                      <div style={{ marginTop: "10px", color: "#324e31", fontWeight: 700, fontSize: "13px" }}>
                        ✔ Selected
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div style={{ textAlign: "center", marginTop: "24px" }}>
              <button
                type="button"
                disabled={loading || !selectedPlan}
                onClick={handleInitiateUpi}
                style={{
                  background: "#324e31",
                  color: "#ffffff",
                  border: "none",
                  padding: "12px 30px",
                  borderRadius: "10px",
                  fontSize: "15px",
                  fontWeight: 700,
                  cursor: loading || !selectedPlan ? "not-allowed" : "pointer",
                  opacity: loading || !selectedPlan ? 0.6 : 1,
                }}
              >
                {loading
                  ? "Generating UPI QR..."
                  : selectedPlan
                  ? `Pay ₹${selectedPlan.price} via UPI →`
                  : "Select a Plan"}
              </button>
            </div>
          </>
        )}

        {step === "pay" && upiSession && (
          <>
            <h3 style={{ fontWeight: 700, marginBottom: "4px", textAlign: "center" }}>
              Scan & Pay via UPI
            </h3>
            <p style={{ textAlign: "center", color: "#64748b", fontSize: "13px", marginBottom: "16px" }}>
              Plan: <strong>{upiSession.plan?.name}</strong> • Amount:{" "}
              <strong>₹{upiSession.amountInr}</strong>
            </p>

            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "14px",
                padding: "18px",
                textAlign: "center",
                marginBottom: "18px",
              }}
            >
              <img
                src={
                  useStandardQr && upiSession.standardQrDataUrl
                    ? upiSession.standardQrDataUrl
                    : upiSession.qrDataUrl
                }
                alt="UPI Payment QR Code"
                style={{
                  width: "210px",
                  height: "210px",
                  margin: "0 auto 12px",
                  display: "block",
                  borderRadius: "10px",
                  background: "#fff",
                  padding: "6px",
                  border: "1px solid #e2e8f0",
                }}
              />

              {useStandardQr && (
                <div
                  style={{
                    fontSize: "12px",
                    color: "#92400e",
                    background: "#fef3c7",
                    padding: "6px 10px",
                    borderRadius: "8px",
                    marginBottom: "10px",
                    fontWeight: 600,
                  }}
                >
                  Standard P2P QR: Enter ₹{upiSession.amountInr} manually in your UPI app.
                </div>
              )}

              <div style={{ fontSize: "13px", color: "#334155", marginBottom: "8px" }}>
                Payee: <strong>{upiSession.payeeName}</strong>
              </div>

              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  background: "#ffffff",
                  border: "1px solid #cbd5e1",
                  borderRadius: "8px",
                  padding: "6px 12px",
                  fontSize: "13px",
                  marginBottom: "12px",
                }}
              >
                <span>
                  UPI ID: <strong>{upiSession.upiId}</strong>
                </span>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  style={{
                    border: "none",
                    background: "#324e31",
                    color: "#fff",
                    borderRadius: "6px",
                    padding: "3px 8px",
                    fontSize: "11px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>

              <div>
                <a
                  href={
                    useStandardQr && upiSession.standardUpiLink
                      ? upiSession.standardUpiLink
                      : upiSession.upiLink
                  }
                  style={{
                    display: "inline-block",
                    background: "#0f172a",
                    color: "#ffffff",
                    textDecoration: "none",
                    padding: "9px 18px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: 600,
                  }}
                >
                  Open in UPI App (Pay ₹{upiSession.amountInr})
                </a>
              </div>

              {upiSession.standardQrDataUrl && (
                <div style={{ marginTop: "10px" }}>
                  <button
                    type="button"
                    onClick={() => setUseStandardQr((prev) => !prev)}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "#2563eb",
                      fontSize: "12px",
                      fontWeight: 600,
                      textDecoration: "underline",
                      cursor: "pointer",
                    }}
                  >
                    {useStandardQr
                      ? "Switch back to prefilled-amount QR"
                      : "App blocked QR? Use Standard QR (enter amount manually)"}
                  </button>
                </div>
              )}

              <div style={{ marginTop: "8px", fontSize: "11px", color: "#64748b" }}>
                Ref ID: {upiSession.referenceId}
              </div>
            </div>

            {error && (
              <div
                style={{
                  background: "#fee2e2",
                  color: "#991b1b",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  fontSize: "13px",
                  marginBottom: "12px",
                }}
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmitUtr}>
              <label
                htmlFor="upi-utr-input"
                style={{
                  display: "block",
                  fontWeight: 600,
                  fontSize: "13px",
                  marginBottom: "6px",
                }}
              >
                Enter UTR / UPI Transaction Reference Number*
              </label>
              <input
                id="upi-utr-input"
                type="text"
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value)}
                placeholder="e.g. 412345678901"
                required
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  fontSize: "14px",
                  marginBottom: "14px",
                }}
              />

              <div style={{ display: "flex", gap: "10px", justifyContent: "space-between" }}>
                <button
                  type="button"
                  onClick={() => {
                    setError("");
                    setStep("select");
                  }}
                  style={{
                    padding: "10px 16px",
                    borderRadius: "8px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: "13px",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  ← Change Plan
                </button>

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    flex: 1,
                    padding: "10px 18px",
                    borderRadius: "8px",
                    border: "none",
                    background: "#324e31",
                    color: "#ffffff",
                    fontSize: "14px",
                    fontWeight: 700,
                    cursor: loading ? "not-allowed" : "pointer",
                  }}
                >
                  {loading ? "Submitting..." : "Submit UTR for Verification"}
                </button>
              </div>
            </form>
          </>
        )}

        {step === "submitted" && (
          <div style={{ textAlign: "center", padding: "12px 6px" }}>
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                background: "#fef3c7",
                color: "#b45309",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "24px",
                margin: "0 auto 14px",
                fontWeight: 700,
              }}
            >
              ⏳
            </div>
            <h3 style={{ fontWeight: 700, marginBottom: "8px" }}>
              Pending Verification
            </h3>
            <p style={{ color: "#475569", fontSize: "14px", marginBottom: "16px" }}>
              {successMsg}
            </p>
            <div
              style={{
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                padding: "12px",
                fontSize: "13px",
                marginBottom: "20px",
              }}
            >
              <div>
                <strong>UTR / Reference:</strong> {utrNumber.trim()}
              </div>
              <div style={{ marginTop: "4px" }}>
                <strong>Status:</strong> Pending Admin Verification
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: "#324e31",
                color: "#ffffff",
                border: "none",
                padding: "10px 26px",
                borderRadius: "8px",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default UpiPaymentModal;
