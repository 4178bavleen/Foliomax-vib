import React, { useState, useEffect, useRef } from "react";
import NseTicker from "../../NseTicker";
import {
  useSubscriptionStatus,
  formatShortDate,
} from "../../../utils/useSubscriptionStatus";

/* ========= SINGLE SOURCE OF TRUTH ========= */
const NAV_ITEMS = [
  { title: "Home", href: "/" },

  { title: "About Us", href: "/about-us" },

  {
    title: "Learn and Explore",
    href: "/",
    children: [
      { title: "Calculate Your Investment", href: "/calculators" },
      { title: "Financial Independence", href: "/retirement-calculator" },

    {
  title: "Learn With Us",
  href: "/learn-with-us",
}
    ],
  },

  { title: "FMAX-PortfolioIQ", href: "/subscription" },

  { title: "Contact Us", href: "/contact-us" },
];

const Header = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openSubmenus, setOpenSubmenus] = useState({});
  const [user, setUser] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const mobileMenuRef = useRef(null);
  const { subscription } = useSubscriptionStatus();

  /* ========= AUTH CHECK ========= */
  useEffect(() => {
    const token =
      localStorage.getItem("foliomax_accessToken") ||
      sessionStorage.getItem("foliomax_accessToken");

    if (!token) return;

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      if (payload.exp * 1000 > Date.now()) {
        setUser(payload);
      }
    } catch (err) {
      console.error("Invalid token");
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("foliomax_accessToken");
    localStorage.removeItem("foliomax_refreshToken");
    sessionStorage.removeItem("foliomax_accessToken");
    sessionStorage.removeItem("foliomax_refreshToken");
    window.location.href = "/login";
  };

  /* ========= CLOSE PROFILE DROPDOWN ON OUTSIDE CLICK ========= */
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".profile-dropdown")) {
        setProfileOpen(false);
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  /* ========= MOBILE ESC CLOSE ========= */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && mobileOpen) closeMobileMenu();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    document.body.classList.toggle("mobile-menu-visible", mobileOpen);
    return () => {
      document.body.style.overflow = "";
      document.body.classList.remove("mobile-menu-visible");
    };
  }, [mobileOpen]);

  /* ========= HANDLERS ========= */
  const toggleMobileMenu = () => setMobileOpen((v) => !v);
  const closeMobileMenu = () => {
    setMobileOpen(false);
    setOpenSubmenus({});
  };

  const toggleSubmenu = (idx) =>
    setOpenSubmenus((p) => ({ ...p, [idx]: !p[idx] }));

  const handleMobileLinkClick = (href, e) => {
    if (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
    }
    closeMobileMenu();
    setTimeout(() => (window.location.href = href), 100);
  };
  const renderMenuItems = (items) => (
  <ul>
    {items.map((item, idx) => (
      <li
        key={idx}
        className={item.children ? "dropdown" : ""}
      >
        <a href={item.href}>{item.title}</a>

        {item.children && renderMenuItems(item.children)}
      </li>
    ))}
  </ul>
);

const renderDesktopMenu = () => (
  <ul className="navigation clearfix">
    {NAV_ITEMS.map((item, idx) => (
      <li
        key={idx}
        className={item.children ? "dropdown" : ""}
      >
        <a href={item.href}>{item.title}</a>

        {item.children && renderMenuItems(item.children)}
      </li>
    ))}
  </ul>
);

  const renderSubscriptionPill = () => {
    if (!subscription) return null;

    if (subscription.active) {
      const expiring = subscription.isExpiringSoon;
      return (
        <a
          href="/subscription?renew=true"
          title={`Valid until ${formatShortDate(subscription.expiry)} — click to renew`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "5px 12px",
            borderRadius: "999px",
            fontSize: "12px",
            fontWeight: 700,
            textDecoration: "none",
            background: expiring ? "#fef3c7" : "#ecfdf5",
            color: expiring ? "#b45309" : "#047857",
            border: expiring ? "1px solid #fcd34d" : "1px solid #6ee7b7",
            whiteSpace: "nowrap",
          }}
        >
          <span>
            {subscription.daysLeft}d left
          </span>
          <span style={{ opacity: 0.7 }}>•</span>
          <span>Renew</span>
        </a>
      );
    }

    if (subscription.pendingPayment) {
      return (
        <a
          href="/subscription"
          title={`UTR ${subscription.pendingPayment.utrNumber} pending admin verification`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "5px 12px",
            borderRadius: "999px",
            fontSize: "12px",
            fontWeight: 700,
            textDecoration: "none",
            background: "#fef3c7",
            color: "#b45309",
            border: "1px solid #fcd34d",
            whiteSpace: "nowrap",
          }}
        >
          <span>Pending Verification</span>
        </a>
      );
    }

    if (subscription.lastExpired) {
      return (
        <a
          href="/subscription?renew=true"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            padding: "5px 12px",
            borderRadius: "999px",
            fontSize: "12px",
            fontWeight: 700,
            textDecoration: "none",
            background: "#fef2f2",
            color: "#b91c1c",
            border: "1px solid #fca5a5",
            whiteSpace: "nowrap",
          }}
        >
          <span>Expired • Renew</span>
        </a>
      );
    }

    return null;
  };

  const renderAuthSection = () => {
    if (!user) {
      return (
        <a href="/login" className="signin-btn">
          Sign In
        </a>
      );
    }

    return (
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        {renderSubscriptionPill()}

        <div
          className="profile-dropdown"
          style={{ position: "relative", cursor: "pointer" }}
        >
          <div
            onClick={() => setProfileOpen((prev) => !prev)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <img
              src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
                user.name || "User"
              )}`}
              alt="Profile"
              style={{
                width: "35px",
                height: "35px",
                borderRadius: "50%",
              }}
            />
            <span style={{ fontWeight: 500 }}>
              {user.name || "User"}
            </span>
          </div>

          {profileOpen && (
            <div
              style={{
                position: "absolute",
                top: "45px",
                right: 0,
                background: "#fff",
                boxShadow: "0 8px 24px rgba(0,0,0,0.14)",
                borderRadius: "10px",
                minWidth: "230px",
                padding: "8px 0",
                zIndex: 999,
                color: "#0f172a",
              }}
            >
              {subscription && (
                <div
                  style={{
                    padding: "10px 15px",
                    borderBottom: "1px solid #f1f5f9",
                    marginBottom: "4px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "11px",
                      textTransform: "uppercase",
                      letterSpacing: "0.04em",
                      color: "#64748b",
                      fontWeight: 700,
                    }}
                  >
                    Subscription
                  </div>
                  {subscription.active ? (
                    <>
                      <div style={{ fontWeight: 700, fontSize: "14px", marginTop: "2px", color: "#047857" }}>
                        {subscription.daysLeft}{" "}
                        {subscription.daysLeft === 1 ? "Day" : "Days"} Left
                      </div>
                      <div style={{ fontSize: "12px", color: "#475569" }}>
                        {subscription.planName || `${subscription.planDuration || ""} Months`} • Until{" "}
                        {formatShortDate(subscription.expiry)}
                      </div>
                    </>
                  ) : (
                    <div style={{ fontWeight: 600, fontSize: "13px", marginTop: "2px", color: "#b91c1c" }}>
                      {subscription.lastExpired
                        ? `Expired on ${formatShortDate(subscription.lastExpired.expiry)}`
                        : "No active plan"}
                    </div>
                  )}
                  <button
                    onClick={() => (window.location.href = "/subscription?renew=true")}
                    style={{
                      marginTop: "8px",
                      width: "100%",
                      background: "#324e31",
                      color: "#fff",
                      border: "none",
                      borderRadius: "6px",
                      padding: "6px 10px",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {subscription.active ? "Renew / Extend Plan" : "Subscribe / Renew"}
                  </button>
                </div>
              )}

              {/* DASHBOARD BUTTON */}
              <button
                onClick={() => (window.location.href = "/customer")}
                style={{
                  width: "100%",
                  background: "transparent",
                  border: "none",
                  padding: "10px 15px",
                  textAlign: "left",
                  cursor: "pointer",
                  fontWeight: 500,
                  color: "#0f172a",
                }}
              >
                Dashboard
              </button>

              {/* ✅ LOGOUT BUTTON */}
              <button
                onClick={handleLogout}
                style={{
                  width: "100%",
                  background: "transparent",
                  border: "none",
                  padding: "10px 15px",
                  textAlign: "left",
                  cursor: "pointer",
                  color: "#ff4d4f",
                  fontWeight: 500,
                }}
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <header className="main-header header-style-five">
        <div className="header-top-three">
          <NseTicker />
        </div>

        <div className="header-lower">
          <div className="outer-container">
            <div className="outer-box">
              <figure className="logo-box">
                <a href="/">
                  <img src="/assets/images/updated-logo.svg" alt="Logo" />
                </a>
              </figure>

              <div className="menu-area">
                <button
                  className="mobile-nav-toggler"
                  onClick={toggleMobileMenu}
                  type="button"
                >
                  <span className="icon-bar" />
                  <span className="icon-bar" />
                  <span className="icon-bar" />
                </button>

                <nav className="main-menu navbar-expand-md navbar-light">
                  <div className="collapse navbar-collapse show clearfix">
                    {renderDesktopMenu()}
                  </div>
                </nav>
              </div>

              <div className="menu-right-content">
                {renderAuthSection()}
              </div>
            </div>
          </div>
        </div>

        <div className="sticky-header">
          <div className="header-top-three">
            <NseTicker />
          </div>
          <div className="outer-container">
            <div className="outer-box">
              <figure className="logo-box">
                <a href="/">
                  <img src="/assets/images/updated-logo.svg" alt="Logo" />
                </a>
              </figure>

              <div className="menu-area clearfix">
                <nav className="main-menu navbar-expand-md navbar-light">
                  <div className="collapse navbar-collapse show clearfix">
                    {renderDesktopMenu()}
                  </div>
                </nav>
              </div>

              <div className="menu-right-content">
                {renderAuthSection()}
              </div>
            </div>
          </div>
        </div>
      </header>

      <div
        ref={mobileMenuRef}
        className={`mobile-menu ${mobileOpen ? "open" : ""}`}
      >
        <div className="menu-backdrop" onClick={closeMobileMenu} />
        <div className="close-btn" onClick={closeMobileMenu}>
          <i className="fas fa-times" />
        </div>

        <nav className="menu-box">
          <div className="nav-logo">
            <a href="/" onClick={(e) => handleMobileLinkClick("/", e)}>
              <img src="/assets/images/updated-logo.svg" alt="Logo" />
            </a>
          </div>

          <ul className="mobile-navigation clearfix">
            {NAV_ITEMS.map((item, idx) =>
              item.children ? (
                <li key={idx} className="has-children">
                  <button
                    className="mobile-parent-link"
                    onClick={() => toggleSubmenu(idx)}
                  >
                    {item.title}
                    <span
                      className={`submenu-toggle ${
                        openSubmenus[idx] ? "open" : ""
                      }`}
                    >
                      ▸
                    </span>
                  </button>
                  <ul className={`submenu ${openSubmenus[idx] ? "open" : ""}`}>
                    {item.children.map((child, cidx) => (
                      <li key={cidx}>
                        <a
                          href={child.href}
                          onClick={(e) =>
                            handleMobileLinkClick(child.href, e)
                          }
                        >
                          {child.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </li>
              ) : (
                <li key={idx}>
                  <a
                    href={item.href}
                    onClick={(e) => handleMobileLinkClick(item.href, e)}
                  >
                    {item.title}
                  </a>
                </li>
              )
            )}
          </ul>

          <div style={{ padding: "20px" }}>
  {!user ? (
    <a
      href="/login"
      onClick={(e) => handleMobileLinkClick("/login", e)}
      className="signin-btn"
      style={{
        display: "block",
        textAlign: "center",
      }}
    >
      Sign In
    </a>
  ) : (
    <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      {subscription && (
        <div
          style={{
            padding: "10px 12px",
            borderRadius: "8px",
            background: subscription.active ? "#ecfdf5" : "#fef2f2",
            border: subscription.active ? "1px solid #6ee7b7" : "1px solid #fca5a5",
            fontSize: "13px",
          }}
        >
          <div style={{ fontWeight: 700, color: subscription.active ? "#047857" : "#b91c1c" }}>
            {subscription.active
              ? `${subscription.daysLeft} ${subscription.daysLeft === 1 ? "Day" : "Days"} Left`
              : "Subscription Expired / Inactive"}
          </div>
          {subscription.active && (
            <div style={{ fontSize: "12px", color: "#475569", marginTop: "2px" }}>
              Valid until {formatShortDate(subscription.expiry)}
            </div>
          )}
          <button
            onClick={() => {
              closeMobileMenu();
              window.location.href = "/subscription?renew=true";
            }}
            style={{
              marginTop: "8px",
              width: "100%",
              padding: "7px 10px",
              border: "none",
              background: "#324e31",
              color: "#fff",
              borderRadius: "6px",
              cursor: "pointer",
              fontWeight: 600,
              fontSize: "12px",
            }}
          >
            {subscription.active ? "Renew / Extend Plan" : "Renew Subscription"}
          </button>
        </div>
      )}

      <button
        onClick={() => {
          closeMobileMenu();
          window.location.href = "/customer";
        }}
        style={{
          padding: "10px",
          border: "none",
          background: "#f5f5f5",
          borderRadius: "6px",
          cursor: "pointer",
          fontWeight: 500,
        }}
      >
        Dashboard
      </button>

      <button
        onClick={() => {
          closeMobileMenu();
          handleLogout();
        }}
        style={{
          padding: "10px",
          border: "none",
          background: "#fff1f0",
          color: "#ff4d4f",
          borderRadius: "6px",
          cursor: "pointer",
          fontWeight: 500,
        }}
      >
        Logout
      </button>
    </div>
  )}
</div>
        </nav>
      </div>
    </>
  );
};

export default Header;