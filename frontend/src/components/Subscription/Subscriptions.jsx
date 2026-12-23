import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useNavigate, useLocation } from "react-router-dom";
import "./Subscription.css";
import UpiPaymentModal from "./UpiPaymentModal";
import ProtectedPdfCanvasViewer from "../ProtectedPdfCanvasViewer";
import { getToken as getAuthToken } from "../../utils/auth";

const API_BASE = import.meta.env.VITE_API_BASE || "https://api.foliomax.in";

function Subscriptions() {
  const [pdfs, setPdfs] = useState([]);
  const [excels, setExcels] = useState([]); // ✅ ADDED
  const [courses, setCourses] = useState([]);
  const [ppts, setPpts] = useState([]);

  const [plans, setPlans] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [showPlans, setShowPlans] = useState(false);

  const [loading, setLoading] = useState(true);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscriptionInfo, setSubscriptionInfo] = useState(null);
  const [activePdf, setActivePdf] = useState(null);

  const navigate = useNavigate();
  const location = useLocation();

  const getToken = getAuthToken;

  useEffect(() => {
    fetchSubscriptions();
    fetchExcels(); // ✅ ADDED
    fetchCourses();
    fetchPpts();
    fetchSubscriptionStatus();
    fetchPlans();
  }, []);

  /* ===============================
     AUTO OPEN MODAL AFTER LOGIN OR ?renew=true
  =============================== */
  useEffect(() => {
    const token = getToken();
    const redirectPath = localStorage.getItem("redirectAfterLogin");
    const params = new URLSearchParams(location.search);

    if (token && (redirectPath === "/subscription" || params.get("renew") === "true")) {
      setShowPlans(true);
    }
  }, [location]);

  /* ===============================
     FETCH PLANS
  =============================== */
  const fetchPlans = async () => {
    try {
      const res = await fetch(`${API_BASE}/foliomax/subscription/all`);
      const data = await res.json();

      if (data.ok) {
        setPlans(data.data);
        setSelectedPlan(data.data[0]);
      }
    } catch {
      toast.error("Failed to load plans");
    }
  };

  /* ===============================
     FETCH SUB STATUS
  =============================== */
  const fetchSubscriptionStatus = async () => {
    try {
      const token = getToken();
      if (!token) return;

      const res = await fetch(
        `${API_BASE}/foliomax/payment/subscription-status`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await res.json();
      if (data.ok) {
        setIsSubscribed(data.active);
        setSubscriptionInfo(data);
      }
    } catch {
      // status check is best-effort
    }
  };

  /* ===============================
     FETCH PDFs
  =============================== */
  const fetchSubscriptions = async () => {
    try {
      const res = await fetch(
        `${API_BASE}/foliomax/public/pdf/public?tags=Subscription`
      );
      const data = await res.json();
      if (data?.data) setPdfs(data.data);
    } catch {
      toast.error("Failed to load PDFs");
    } finally {
      setLoading(false);
    }
  };

  /* ===============================
     FETCH EXCELS (NEW)
  =============================== */
  const fetchExcels = async () => {
  try {
    const res = await fetch(
      `${API_BASE}/foliomax/api/files`
    );

    const data = await res.json();

    if (Array.isArray(data)) {
      setExcels(data.filter((e) => e.isPremium));
    }
  } catch {
    toast.error("Failed to load Excels");
  }
};

/* ===============================
     FETCH COURSES
   =============================== */
  const fetchCourses = async () => {
    try {
      const res = await fetch(`${API_BASE}/foliomax/courses/active`);
      const data = await res.json();
      if (data.ok) setCourses(data.data || []);
    } catch {
      toast.error("Failed to load courses");
    }
  };

  /* ===============================
     VIEW COURSE → dedicated player page
   =============================== */
  const handleViewCourse = (course) => {
    navigate(`/course/${course.id}`);
  };

  /* ===============================
     FETCH PPTs
  =============================== */
  const fetchPpts = async () => {
    try {
      const res = await fetch(`${API_BASE}/foliomax/public/ppt?pageName=subscription`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : data?.data || [];
      setPpts(list);
    } catch {
      toast.error("Failed to load presentations");
    }
  };

  /* ===============================
     VIEW PPT
  =============================== */
  const handleViewPpt = async (ppt) => {
    const token = sessionStorage.getItem("foliomax_accessToken");

    if (!token) {
      toast.error("Please login first");
      localStorage.setItem("redirectAfterLogin", "/subscription");
      navigate("/login");
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE}/foliomax/public/ppt/protected/${ppt.id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await res.json();

      if (!data.ok) {
        toast.error(data.message || "Subscription required");
        return;
      }

      if (!data.url) {
        toast.error("Presentation URL not available");
        return;
      }

      // ✅ Open presentation directly on the website (no downloading)
      navigate(`/presentation/${ppt.id}`);
    } catch {
      if (ppt.id) {
        navigate(`/presentation/${ppt.id}`);
      } else {
        toast.error("Something went wrong");
      }
    }
  };

  /* ===============================
     VIEW EXCEL
   =============================== */  const handleViewExcel = async (excel) => {
    const token = sessionStorage.getItem("foliomax_accessToken");

    // 🔒 Not logged in
    if (!token) {
      toast.error("Please login first");
      navigate("/login");
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE}/foliomax/api/files/${excel.id}/protected`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await res.json();

      // ❌ API error
      if (!res.ok || !data.ok) {
        toast.error(data?.message || "Subscription required");
        return;
      }

      // ❌ Safety check
      if (!data.url) {
        toast.error("File URL not available");
        return;
      }

      // ✅ Navigate to Excel Viewer page
      navigate(`/excel/${excel.id}`);

    } catch (err) {
      console.error("Excel view error:", err);
      toast.error("Something went wrong while opening file");
    }
  };

  /* ===============================
     SUBSCRIBE CLICK
  =============================== */
  const handleSubscribeClick = () => {
    const token = getToken();

    if (!token) {
      toast.error("Please login first");
      localStorage.setItem("redirectAfterLogin", "/subscription");
      navigate("/login");
      return;
    }

    if (subscriptionInfo?.planId && plans.length > 0) {
      const current = plans.find((p) => p.id === subscriptionInfo.planId);
      if (current) setSelectedPlan(current);
    }
    setShowPlans(true);
  };

  /* ===============================
     VIEW PDF
  =============================== */
  const handleView = async (pdf) => {
    const token = sessionStorage.getItem("foliomax_accessToken");

    if (!token) {
      navigate("/login");
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE}/foliomax/public/pdf/protected/${pdf.id}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await res.json();

      if (!data.ok) {
        toast.error(data.message || "Subscription required");
        return;
      }

      if (!data.url) {
        toast.error("PDF URL missing");
        return;
      }

      setActivePdf({
        title: pdf.title || "PDF Document",
        url: data.url,
      });

    } catch {
      toast.error("Something went wrong");
    }
  };

  return (
    <section className="service-section">
      <div className="auto-container">
        {subscriptionInfo && (
          <div
            style={{
              marginBottom: "28px",
              padding: "18px 24px",
              borderRadius: "14px",
              border: subscriptionInfo.active
                ? subscriptionInfo.isExpiringSoon
                  ? "2px solid #f59e0b"
                  : "2px solid #324e31"
                : "2px solid #ef4444",
              background: subscriptionInfo.active
                ? subscriptionInfo.isExpiringSoon
                  ? "#fffbeb"
                  : "#f0fdf4"
                : "#fef2f2",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "16px",
              flexWrap: "wrap",
            }}
          >
            <div style={{ flex: 1, minWidth: "240px" }}>
              <strong style={{ fontSize: "17px", color: "#0f172a" }}>
                {subscriptionInfo.active
                  ? `${subscriptionInfo.planName || "Active Subscription"} • ${subscriptionInfo.daysLeft} ${
                      subscriptionInfo.daysLeft === 1 ? "Day" : "Days"
                    } Left`
                  : subscriptionInfo.lastExpired
                  ? `${subscriptionInfo.lastExpired.planName || "Subscription"} Expired`
                  : "No Active Subscription"}
              </strong>
              <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#475569" }}>
                {subscriptionInfo.active
                  ? `Valid until ${new Date(subscriptionInfo.expiry).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}. Renew early to extend your validity without losing remaining days.`
                  : subscriptionInfo.pendingPayment
                  ? `Payment submitted (UTR: ${subscriptionInfo.pendingPayment.utrNumber}) — awaiting admin verification.`
                  : subscriptionInfo.latestRejected
                  ? `Previous payment (UTR: ${subscriptionInfo.latestRejected.utrNumber}) was rejected: ${subscriptionInfo.latestRejected.rejectionReason || "Verification failed"}.`
                  : "Pay via UPI and submit your UTR to unlock all premium content."}
              </p>
              {subscriptionInfo.active && subscriptionInfo.pendingPayment && (
                <p style={{ margin: "6px 0 0", fontSize: "13px", color: "#b45309", fontWeight: 600 }}>
                  Renewal payment pending verification (UTR: {subscriptionInfo.pendingPayment.utrNumber}).
                </p>
              )}
              {subscriptionInfo.active && (
                <div
                  style={{
                    height: "8px",
                    background: "#e2e8f0",
                    borderRadius: "999px",
                    overflow: "hidden",
                    marginTop: "10px",
                    maxWidth: "360px",
                  }}
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${Math.min(
                        100,
                        Math.max(
                          2,
                          Math.round(
                            (subscriptionInfo.daysLeft /
                              Math.max(
                                1,
                                subscriptionInfo.totalDays ||
                                  (subscriptionInfo.planDuration || 3) * 30
                              )) *
                              100
                          )
                        )
                      )}%`,
                      background: subscriptionInfo.isExpiringSoon ? "#f59e0b" : "#324e31",
                      borderRadius: "999px",
                    }}
                  />
                </div>
              )}
            </div>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button
                type="button"
                className="premium-btn cta"
                onClick={handleSubscribeClick}
              >
                {subscriptionInfo.active ? "Renew / Extend Plan" : "Renew Subscription"}
              </button>
              <button
                type="button"
                className="premium-btn"
                onClick={() => navigate("/customer")}
              >
                My Portal
              </button>
            </div>
          </div>
        )}

        <div className="row align-items-center">

          {loading && <p>Loading...</p>}

          {/* ================= PDF ================= */}
          {!loading &&
            pdfs.map((pdf) => (
              <div key={pdf.id} className="col-lg-4 col-md-6 col-sm-12 service-block">
                <div className="service-block-one">
                  <div className="inner-box fm-card">

                    <h6>
                      <span style={{
                        background: "#ff4d4f",
                        color: "#fff",
                        padding: "3px 8px",
                        borderRadius: "4px",
                        fontSize: "12px"
                      }}>
                        PDF
                      </span>

                      <span className="fm-badge">Premium</span>
                    </h6>

                    <h3>{pdf.title}</h3>

                    <p className="fm-subtext">
                      Premium insights designed for serious learners.
                    </p>

                    <p style={{ color: "#555", fontSize: "14px" }}>
                      Unlock this premium PDF and gain expert-level insights instantly.
                    </p>

                    <ul className="fm-points">
                      <li>✔ Expert curated content</li>
                      <li>✔ Lifetime learning value</li>
                      <li>✔ Instant access after purchase</li>
                    </ul>

                    <div className="btn-box mt-3">
                      {isSubscribed ? (
                        <button className="premium-btn" onClick={() => handleView(pdf)}>
                          View PDF
                        </button>
                      ) : (
                        <button className="premium-btn cta" onClick={handleSubscribeClick}>
                          🔒 Unlock Now
                        </button>
                      )}
                    </div>

                  </div>
                </div>
              </div>
            ))}

          {/* ================= EXCEL ================= */}
          {!loading &&
            excels.map((excel) => {
              const isPremium = excel.isPremium;

              return (
                <div key={excel.id} className="col-lg-4 col-md-6 col-sm-12 service-block">
                  <div className="service-block-one">
                    <div className="inner-box fm-card">

                      <h6>
                        <span style={{
                          background: "#1890ff",
                          color: "#fff",
                          padding: "3px 8px",
                          borderRadius: "4px",
                          fontSize: "12px"
                        }}>
                          EXCEL
                        </span>

                        <span className="fm-badge">
                          {isPremium ? "Premium" : "Free"}
                        </span>
                      </h6>

                      <h3>{excel.name}</h3>

                       <p style={{ color: "#555", fontSize: "14px" }}>
                      Unlock this premium PDF and gain expert-level insights instantly.
                    </p>

                    <ul className="fm-points">
                      <li>✔ Expert curated content</li>
                      <li>✔ Lifetime learning value</li>
                      <li>✔ Instant access after purchase</li>
                    </ul>

                      <p className="fm-subtext">
                        {isPremium
                          ? "Premium Excel insights for advanced users."
                          : "Free Excel sheet available instantly."}
                      </p>

                      <div className="btn-box mt-3">
                        {!isPremium && (
                          <button
                            className="premium-btn"
                            onClick={() => navigate(`/excel/${excel.id}`)}
                          >
                            View Excel
                          </button>
                        )}

                        {isPremium && (
                          isSubscribed ? (
                            <button
                              className="premium-btn"
                              onClick={() => handleViewExcel(excel)}
                            >
                              View Excel
                            </button>
                          ) : (
                            <button
                              className="premium-btn cta"
                              onClick={handleSubscribeClick}
                            >
                              🔒 Unlock Now
                            </button>
                          )
                        )}
                      </div>

                    </div>
                  </div>
                </div>
              );
            })}

          {/* ================= COURSES ================= */}
          {!loading &&
            courses.map((c) => (
              <div key={c.id} className="col-lg-4 col-md-6 col-sm-12 service-block">
                <div className="service-block-one">
                  <div className="inner-box fm-card">

                    <h6>
                      <span style={{
                        background: "#722ed1",
                        color: "#fff",
                        padding: "3px 8px",
                        borderRadius: "4px",
                        fontSize: "12px"
                      }}>
                        COURSE
                      </span>

                      <span className="fm-badge">
                        {c.plan ? c.plan.name : "Free"}
                      </span>
                    </h6>

                    {c.thumbnailUrl && (
                      <img
                        src={c.thumbnailUrl}
                        alt={c.title}
                        style={{
                          width: "100%",
                          height: "170px",
                          objectFit: "cover",
                          borderRadius: "8px",
                          marginBottom: "14px",
                        }}
                      />
                    )}

                    <h3>{c.title}</h3>

                    <p className="fm-subtext">
                      {[c.category, c.duration ? `${c.duration} mins` : null]
                        .filter(Boolean)
                        .join(" · ") || "Course material"}
                    </p>

                    {c.description && (
                      <p style={{ color: "#555", fontSize: "14px" }}>
                        {c.description}
                      </p>
                    )}

                    <ul className="fm-points">
                      {c.category && <li>✔ {c.category}</li>}
                      {c.duration && <li>✔ {c.duration} mins of learning</li>}
                      <li>✔ Instant access after unlock</li>
                    </ul>

                    <div className="btn-box mt-3">
                      <button
                        className={c.plan && !isSubscribed ? "premium-btn cta" : "premium-btn"}
                        onClick={() => handleViewCourse(c)}
                      >
                        {c.plan && !isSubscribed ? "🔒 Preview Course" : "View Course"}
                      </button>
                    </div>

                  </div>
                </div>
              </div>
            ))}

          {/* ================= PPT / PRESENTATION ================= */}
          {!loading &&
            ppts.map((ppt) => (
              <div key={ppt.id} className="col-lg-4 col-md-6 col-sm-12 service-block">
                <div className="service-block-one">
                  <div className="inner-box fm-card">
                    <h6>
                      <span
                        style={{
                          background: "#d4380d",
                          color: "#fff",
                          padding: "3px 8px",
                          borderRadius: "4px",
                          fontSize: "12px",
                          fontWeight: "600",
                        }}
                      >
                        PPT
                      </span>

                      <span className="fm-badge">Premium</span>
                    </h6>

                    <h3>{ppt.name}</h3>

                    <p className="fm-subtext">
                      Premium presentation slides for deep insights.
                    </p>

                    <p style={{ color: "#555", fontSize: "14px" }}>
                      Unlock this curated presentation deck and boost your market understanding.
                    </p>

                    <ul className="fm-points">
                      <li>✔ Professional slide deck</li>
                      <li>✔ Structured market analysis</li>
                      <li>✔ Instant access after unlock</li>
                    </ul>

                    <div className="btn-box mt-3">
                      {isSubscribed ? (
                        <button
                          className="premium-btn"
                          onClick={() => handleViewPpt(ppt)}
                        >
                          View Presentation
                        </button>
                      ) : (
                        <button
                          className="premium-btn cta"
                          onClick={handleSubscribeClick}
                        >
                          🔒 Unlock Now
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

        </div>
      </div>

      <UpiPaymentModal
        isOpen={showPlans}
        onClose={() => setShowPlans(false)}
        plans={plans}
        selectedPlan={selectedPlan}
        onSelectPlan={setSelectedPlan}
        subscriptionInfo={subscriptionInfo}
        onSubmitted={() => {
          toast.success("UTR submitted! Pending admin verification.");
          fetchSubscriptionStatus();
        }}
      />

      {activePdf && (
        <div
          onContextMenu={(e) => e.preventDefault()}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(15, 23, 42, 0.75)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "1100px",
              height: "88vh",
              background: "#ffffff",
              borderRadius: "14px",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 20px 50px rgba(0, 0, 0, 0.35)",
            }}
          >
            <div
              style={{
                padding: "14px 18px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "17px", color: "#0f172a" }}>
                {activePdf.title}
              </h3>
              <button
                type="button"
                onClick={() => setActivePdf(null)}
                aria-label="Close PDF viewer"
                style={{
                  width: "34px",
                  height: "34px",
                  borderRadius: "999px",
                  border: "1px solid #e2e8f0",
                  background: "#ffffff",
                  fontSize: "18px",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                ×
              </button>
            </div>
            <div style={{ flex: 1, minHeight: 0 }}>
              <ProtectedPdfCanvasViewer
                url={activePdf.url}
                title={activePdf.title}
                mode="scroll"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default Subscriptions;