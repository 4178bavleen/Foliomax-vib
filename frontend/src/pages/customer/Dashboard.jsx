import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Dashboard.css";
import UpiPaymentModal from "../../components/Subscription/UpiPaymentModal";
import { getToken as getAuthToken } from "../../utils/auth";

const API = import.meta.env.VITE_API_BASE || "http://localhost:3010";

/* 🔥 FALLBACK PLAN MAPPING */
const PLAN_MAP = {
  1: "1 Month",
  2: "3 Months",
  3: "6 Months",
  4: "12 Months",
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [data, setData] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [plans, setPlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [showRenewModal, setShowRenewModal] = useState(false);
  const [bannerNotice, setBannerNotice] = useState(null);

  const [summary, setSummary] = useState({
    totalCount: 0,
    totalSpent: 0,
    totalPages: 1,
  });

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const token = getAuthToken();

  useEffect(() => {
    fetchProfile();
    fetchTransactions();
    fetchSubscription();
    fetchPlans();
  }, [page]);

  /* ================= PLANS ================= */
  const fetchPlans = async () => {
    try {
      const res = await fetch(`${API}/foliomax/subscription/all`);
      const result = await res.json();
      if (result.ok && Array.isArray(result.data)) {
        setPlans(result.data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  /* ================= PROFILE ================= */
  const fetchProfile = async () => {
    try {
      const res = await fetch(`${API}/foliomax/profile/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await res.json();
      if (result.ok) setUser(result.user);
    } catch (err) {
      console.error(err);
    }
  };

  /* ================= TRANSACTIONS ================= */
  const fetchTransactions = async () => {
    try {
      setLoading(true);

      const res = await fetch(
        `${API}/foliomax/user/transactions?page=${page}&limit=10`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const result = await res.json();

      if (result.ok) {
        setData(result.transactions);
        setSummary({
          totalCount: result.totalCount,
          totalSpent: result.totalSpent,
          totalPages: result.totalPages,
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  /* ================= SUBSCRIPTION ================= */
  const fetchSubscription = async () => {
    try {
      const res = await fetch(`${API}/foliomax/payment/subscription-status`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await res.json();
      if (data.ok) setSubscription(data);
    } catch (err) {
      console.error(err);
    }
  };

  /* ================= HELPERS ================= */
  const formatDate = (date) =>
    date
      ? new Date(date).toLocaleString("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        })
      : "-";

  const formatShortDate = (date) =>
    date
      ? new Date(date).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : "-";

  const getRemainingDays = () => {
    if (typeof subscription?.daysLeft === "number") return subscription.daysLeft;
    if (!subscription?.expiry) return 0;

    const diff =
      new Date(subscription.expiry).getTime() - new Date().getTime();

    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  const getTotalDays = () => {
    if (typeof subscription?.totalDays === "number" && subscription.totalDays > 0) {
      return subscription.totalDays;
    }
    if (subscription?.planDuration) return subscription.planDuration * 30;
    return 90;
  };

  const daysLeft = getRemainingDays();
  const totalDays = getTotalDays();
  const progressPct = subscription?.active
    ? Math.min(100, Math.max(2, Math.round((daysLeft / totalDays) * 100)))
    : 0;
  const isExpiringSoon = Boolean(subscription?.active && daysLeft <= 15);
  const activePlanLabel =
    subscription?.planName ||
    (subscription?.planDuration ? `${subscription.planDuration} Months` : null) ||
    PLAN_MAP[subscription?.planId] ||
    "N/A";

  const openRenewModal = () => {
    setBannerNotice(null);
    const preferredPlanId =
      subscription?.planId || subscription?.lastExpired?.planId;
    const match = plans.find((p) => p.id === preferredPlanId) || plans[0] || null;
    setSelectedPlan(match);
    setShowRenewModal(true);
  };

  const statusColor = (status) => {
    if (status === "SUCCESS") return "status success";
    if (status === "FAILED" || status === "REJECTED") return "status failed";
    return "status pending";
  };

  return (
    <div className="dash-container">

      {/* 🔥 GLOW BACKGROUND */}
      <div className="glow one" />
      <div className="glow two" />

      {/* ===== HEADER ===== */}
      <div className="dash-header">
        <h1>Welcome back, {user?.name || "Investor"}</h1>
        <p>Your premium financial dashboard</p>
      </div>

      {bannerNotice && (
        <div className={`dash-notice ${bannerNotice.type}`}>
          {bannerNotice.text}
        </div>
      )}

      {/* ===== HIGHLIGHTED SUBSCRIPTION & RENEWAL BANNER ===== */}
      {subscription && (
        <div
          className={`dash-sub-banner ${
            subscription.active
              ? isExpiringSoon
                ? "expiring"
                : "active"
              : "expired"
          }`}
        >
          <div className="dash-sub-banner-left">
            <div className="dash-sub-badge-row">
              <span className="dash-sub-badge">
                {subscription.active
                  ? isExpiringSoon
                    ? "Expiring Soon"
                    : "Active Subscription"
                  : subscription.lastExpired
                  ? "Subscription Expired"
                  : "No Active Subscription"}
              </span>
              {subscription.active && (
                <span className="dash-sub-plan-pill">{activePlanLabel}</span>
              )}
            </div>

            {subscription.active ? (
              <>
                <div className="dash-sub-days-row">
                  <h2>
                    {daysLeft} {daysLeft === 1 ? "Day" : "Days"} Left
                  </h2>
                  <span className="dash-sub-valid-until">
                    Valid until {formatShortDate(subscription.expiry)}
                  </span>
                </div>
                <p className="dash-sub-subtext">
                  {isExpiringSoon
                    ? "Your subscription is nearing expiry. Renew now to keep uninterrupted access—unused days roll over."
                    : "Automated renewal reminders are sent every 15 days. Renew early anytime to extend your expiry date."}
                </p>
                <div className="progress-bar">
                  <div
                    className={`progress-fill ${isExpiringSoon ? "warning" : ""}`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <div className="dash-sub-progress-meta">
                  <span>{daysLeft} days remaining</span>
                  <span>{totalDays} days total validity</span>
                </div>
              </>
            ) : (
              <>
                <h2>
                  {subscription.lastExpired
                    ? `${subscription.lastExpired.planName || "Subscription"} Expired`
                    : "Unlock FolioMax Premium"}
                </h2>
                <p className="dash-sub-subtext">
                  {subscription.lastExpired
                    ? `Your previous plan expired on ${formatShortDate(
                        subscription.lastExpired.expiry
                      )}. Renew now to regain access to reports, Excel models, and courses.`
                    : "Get access to premium PDFs, Excel trackers, presentations, and courses."}
                </p>
              </>
            )}
          </div>

          <div className="dash-sub-banner-actions">
            <button
              type="button"
              className="dash-renew-btn"
              onClick={openRenewModal}
            >
              {subscription.active ? "Renew / Extend Plan" : "Renew Subscription"}
            </button>
            <button
              type="button"
              className="dash-plans-link-btn"
              onClick={() => navigate("/subscription?renew=true")}
            >
              View All Plans
            </button>
          </div>
        </div>
      )}

      {/* ===== SUMMARY ===== */}
      <div className="dash-summary">

        <div className="dash-card">
          <p>Total Transactions</p>
          <h3>{summary.totalCount}</h3>
        </div>

        <div className="dash-card">
          <p>Total Spent</p>
          <h3>₹ {summary.totalSpent}</h3>
        </div>

        <div className="dash-card">
          <p>Subscription</p>
          <h3 style={{ color: subscription?.active ? "#4ade80" : "#f87171" }}>
            {subscription?.active ? `${daysLeft} Days Left` : "Inactive"}
          </h3>
        </div>

        <div className="dash-card">
          <p>Current Plan</p>
          <h3>{activePlanLabel}</h3>
        </div>

        <div className="dash-card">
          <p>Expiry</p>
          <h3>
            {subscription?.expiry
              ? formatDate(subscription.expiry)
              : subscription?.lastExpired?.expiry
              ? `Expired (${formatShortDate(subscription.lastExpired.expiry)})`
              : "N/A"}
          </h3>
        </div>

      </div>

      {/* ===== RENEW PLAN MODAL (UPI) ===== */}
      <UpiPaymentModal
        isOpen={showRenewModal}
        onClose={() => setShowRenewModal(false)}
        plans={plans}
        selectedPlan={selectedPlan}
        onSelectPlan={setSelectedPlan}
        subscriptionInfo={subscription}
        onSubmitted={(res) => {
          setBannerNotice({
            type: "success",
            text:
              res?.message ||
              "Payment submitted! Pending admin verification.",
          });
          fetchSubscription();
          fetchTransactions();
        }}
      />

      {/* ===== TABLE ===== */}
      <div className="dash-table-wrapper">
        {loading ? (
          <div className="dash-loader">Loading transactions...</div>
        ) : (
          <table className="dash-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Product / Plan</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Method</th>
                <th>UTR / Ref</th>
                <th>Date</th>
              </tr>
            </thead>

            <tbody>
              {data.map((tx) => (
                <tr key={tx.id}>
                  <td>{tx.id}</td>
                  <td>{tx.planName || tx.pdfTitle || "Premium Access"}</td>
                  <td>₹ {tx.amount}</td>

                  <td>
                    <span className={statusColor(tx.status)}>
                      {tx.status === "PENDING_VERIFICATION"
                        ? "PENDING VERIFICATION"
                        : tx.status}
                    </span>
                    {tx.status === "REJECTED" && tx.rejectionReason && (
                      <div style={{ fontSize: "11px", color: "#b91c1c", marginTop: "4px" }}>
                        {tx.rejectionReason}
                      </div>
                    )}
                  </td>

                  <td>{tx.method}</td>
                  <td>{tx.utrNumber || tx.referenceId || "-"}</td>
                  <td>{formatDate(tx.paidAt || tx.submittedAt || tx.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ===== PAGINATION ===== */}
      <div className="dash-pagination">
        <button disabled={page === 1} onClick={() => setPage(page - 1)}>
          Prev
        </button>

        <span>
          Page {page} / {summary.totalPages}
        </span>

        <button
          disabled={page === summary.totalPages}
          onClick={() => setPage(page + 1)}
        >
          Next
        </button>
      </div>

    </div>
  );
};

export default Dashboard;