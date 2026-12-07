import { useState, useEffect, useCallback } from "react";
import { getToken } from "./auth";

const API_BASE = import.meta.env.VITE_API_BASE || "https://api.foliomax.in";

export function formatShortDate(date) {
  if (!date) return "-";
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function useSubscriptionStatus() {
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setSubscription(null);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(
        `${API_BASE}/foliomax/payment/subscription-status`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (res.ok && data.ok) {
        setSubscription(data);
      }
    } catch {
      // Best-effort status fetch for public website header/banner
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const onUpdated = () => refresh();
    window.addEventListener("subscription-updated", onUpdated);
    return () => window.removeEventListener("subscription-updated", onUpdated);
  }, [refresh]);

  return { subscription, loading, refresh };
}
