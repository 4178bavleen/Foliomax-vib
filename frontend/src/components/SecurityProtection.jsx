import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { protectWebsite } from "@yourorg/protected-content";
import { getToken } from "../utils/auth";

const API_BASE = import.meta.env.VITE_API_BASE || "https://api.foliomax.in";

const STRICT_ROUTE_PREFIXES = [
  "/subscription",
  "/excel/",
  "/course/",
  "/presentation/",
  "/ppt/",
  "/customer",
];

function isStrictPath(pathname) {
  return STRICT_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix)
  );
}

const SecurityProtection = () => {
  const location = useLocation();
  const pathnameRef = useRef(location.pathname);
  pathnameRef.current = location.pathname;

  const isStrict = isStrictPath(location.pathname);
  const [blurPaused, setBlurPaused] = useState(false);

  useEffect(() => {
    const handleBlurPause = (e) => {
      setBlurPaused(Boolean(e?.detail?.paused));
    };
    window.addEventListener("foliomax:blur-pause", handleBlurPause);
    return () => {
      window.removeEventListener("foliomax:blur-pause", handleBlurPause);
    };
  }, []);

  useEffect(() => {
    let lastToastAt = 0;
    const lastSentByType = new Map();

    const reportAttempt = (event) => {
      const now = Date.now();
      const alertTypes = new Set(["printscreen", "print", "devtools", "tamper"]);

      if (alertTypes.has(event.type) && now - lastToastAt > 4000) {
        lastToastAt = now;
        toast.error("Screen capture & printing are restricted on FolioMax.", {
          id: "foliomax-capture-warning",
        });
      }

      // Skip noisy passive events from network telemetry
      if (event.type === "blur" || event.type === "visibility" || event.type === "fullscreen") {
        if (!isStrict) return;
      }

      const prevSent = lastSentByType.get(event.type) || 0;
      if (now - prevSent < 3000) return;
      lastSentByType.set(event.type, now);

      const token = getToken();
      const headers = { "Content-Type": "application/json" };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      fetch(`${API_BASE}/foliomax/security/capture-attempt`, {
        method: "POST",
        headers,
        keepalive: true,
        body: JSON.stringify({
          type: event.type,
          detail:
            typeof event.detail === "string"
              ? event.detail
              : JSON.stringify(event.detail || {}),
          route: pathnameRef.current,
          timestamp: event.timestamp || now,
        }),
      }).catch(() => {
        // Telemetry is best-effort and must never break UI
      });
    };

    const controller = protectWebsite({
      screenshotProtection: true,
      printProtection: true,
      tamperDetection: true,
      copyPasteProtection: true,
      devtoolsProtection: true,
      blurProtection: isStrict && !blurPaused,
      blurMode: isStrict ? "persistent" : "timed",
      blackoutDuration: 900,
      watermark: false,
      onCaptureAttempt: reportAttempt,
    });

    return () => {
      controller.unprotect();
    };
  }, [isStrict, blurPaused]);

  return null;
};

export default SecurityProtection;
