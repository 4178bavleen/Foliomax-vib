import React, { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  useSubscriptionStatus,
  formatShortDate,
} from "../../utils/useSubscriptionStatus";

/**
 * Slim website-wide subscription highlight strip rendered on MainLayout
 * so logged-in customers always see remaining days and a direct renew CTA.
 */
const WebsiteSubscriptionBar = () => {
  const { subscription } = useSubscriptionStatus();
  const [dismissed, setDismissed] = useState(
    () => sessionStorage.getItem("fm_sub_bar_dismissed") === "1"
  );
  const navigate = useNavigate();
  const location = useLocation();

  // Subscriptions page already renders the full detailed banner + progress bar
  if (location.pathname === "/subscription") return null;
  if (
    !subscription ||
    (!subscription.active &&
      !subscription.lastExpired &&
      !subscription.pendingPayment)
  ) {
    return null;
  }
  if (
    dismissed &&
    subscription.active &&
    !subscription.isExpiringSoon &&
    !subscription.pendingPayment
  ) {
    return null;
  }

  const isActive = subscription.active;
  const hasPending = Boolean(subscription.pendingPayment);
  const isExpiring = Boolean(isActive && subscription.isExpiringSoon);

  const bg = !isActive && hasPending
    ? "linear-gradient(90deg, #92400e, #b45309)"
    : !isActive
    ? "linear-gradient(90deg, #991b1b, #b91c1c)"
    : isExpiring
    ? "linear-gradient(90deg, #b45309, #d97706)"
    : "linear-gradient(90deg, #1f3a1e, #324e31)";

  const planLabel =
    subscription.planName ||
    (subscription.planDuration
      ? `${subscription.planDuration} Month${subscription.planDuration === 1 ? "" : "s"}`
      : subscription.pendingPayment?.planName ||
        subscription.lastExpired?.planName ||
        "Subscription");

  const handleDismiss = () => {
    sessionStorage.setItem("fm_sub_bar_dismissed", "1");
    setDismissed(true);
  };

  return (
    <div
      style={{
        background: bg,
        color: "#ffffff",
        padding: "10px 16px",
        fontSize: "14px",
        borderBottom: "1px solid rgba(255,255,255,0.15)",
      }}
    >
      <div
        className="auto-container"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
          flexWrap: "wrap",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            flexWrap: "wrap",
          }}
        >
          <span
            style={{
              background: "rgba(255,255,255,0.18)",
              padding: "3px 10px",
              borderRadius: "999px",
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "0.03em",
            }}
          >
            {!isActive && hasPending
              ? "PENDING VERIFICATION"
              : !isActive
              ? "SUBSCRIPTION EXPIRED"
              : isExpiring
              ? "EXPIRING SOON"
              : planLabel.toUpperCase()}
          </span>

          {isActive ? (
            <span>
              <strong>
                {subscription.daysLeft}{" "}
                {subscription.daysLeft === 1 ? "Day" : "Days"} Left
              </strong>{" "}
              on your {planLabel} plan (valid until{" "}
              {formatShortDate(subscription.expiry)})
            </span>
          ) : hasPending ? (
            <span>
              Payment submitted for {planLabel} (UTR:{" "}
              <strong>{subscription.pendingPayment.utrNumber}</strong>) — awaiting admin verification.
            </span>
          ) : (
            <span>
              Your {planLabel} plan expired on{" "}
              <strong>{formatShortDate(subscription.lastExpired?.expiry)}</strong>
              . Renew to restore access.
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button
            type="button"
            onClick={() => navigate("/subscription?renew=true")}
            style={{
              background: "#ffffff",
              color: "#0f172a",
              border: "none",
              padding: "6px 14px",
              borderRadius: "999px",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {isActive ? "Renew / Extend" : "Renew Now"}
          </button>

          {isActive && !isExpiring && (
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss subscription banner"
              style={{
                background: "transparent",
                border: "none",
                color: "rgba(255,255,255,0.8)",
                fontSize: "16px",
                cursor: "pointer",
                padding: "2px 6px",
              }}
            >
              ✕
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default WebsiteSubscriptionBar;
