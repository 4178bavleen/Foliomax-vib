import React, { useEffect, useState } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import CardSpotlight from "../AI/CardSpotlight";
import "./nifty50FullChart.css";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

export default function Nifty50FullChart() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetchNifty();
    const interval = setInterval(fetchNifty, 60000);
    return () => clearInterval(interval);
  }, []);

  const fetchNifty = async () => {
    try {
      const res = await axios.get(
        `${API_BASE}/api/popular-stock/nifty50`
      );
      setData(res.data.data);
    } catch (err) {
      console.error("NIFTY fetch failed", err);
    }
  };

  if (!data || !data.history?.length) return null;

  const isPositive = data.change >= 0;
  const max = Math.max(...data.history);
  const min = Math.min(...data.history);

  const points = data.history
    .map((p, i) => {
      const x = (i / (data.history.length - 1)) * 100;
      const y = 100 - ((p - min) / (max - min)) * 100;
      return `${x},${y}`;
    })
    .join(" ");

  // Last data point coordinate for live beacon
  const lastVal = data.history[data.history.length - 1];
  const lastY = 100 - ((lastVal - min) / (max - min)) * 100;

  return (
    <section className="nifty-section" style={{ position: "relative" }}>
      <div className="auto-container">
        {/* Title */}
        <motion.div
          className="sec-title"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h6>Market Overview</h6>
          <h2>NIFTY 50</h2>
        </motion.div>

        {/* Card with Spotlight Sheen */}
        <CardSpotlight className="nifty-wrapper glowing-border-card" style={{ borderRadius: "20px" }}>
          {/* Header */}
          <div className="nifty-header">
            <div className="nifty-main-price" style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <span>₹{data.price.toLocaleString()}</span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "#94a3b8", fontWeight: 500 }}>
                <span className="ai-live-dot" />
                Live Feed
              </span>
            </div>

            <div className="nifty-meta">
              <span className={isPositive ? "up" : "down"}>
                {isPositive ? "▲" : "▼"} {data.change} ({data.changePercent}%)
              </span>
              <span className="duration">1D</span>
            </div>
          </div>

          {/* Chart with Glowing Gradient & Beacon */}
          <div className="nifty-chart-wrapper" style={{ position: "relative" }}>
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="nifty-chart"
            >
              <defs>
                <linearGradient id="niftyGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={isPositive ? "#00b386" : "#ef4444"}
                    stopOpacity="0.4"
                  />
                  <stop
                    offset="100%"
                    stopColor={isPositive ? "#00b386" : "#ef4444"}
                    stopOpacity="0"
                  />
                </linearGradient>
              </defs>

              {/* Animated Line */}
              <polyline
                fill="none"
                stroke={isPositive ? "#00b386" : "#ef4444"}
                strokeWidth="2.2"
                points={points}
              />

              {/* Soft fill */}
              <polyline
                fill="url(#niftyGradient)"
                stroke="none"
                points={`0,100 ${points} 100,100`}
              />

              {/* Pulsing Live Beacon on Current Price */}
              <circle
                cx="100"
                cy={lastY}
                r="3.5"
                fill={isPositive ? "#00b386" : "#ef4444"}
                style={{ filter: "drop-shadow(0 0 4px #00b386)" }}
              />
              <circle
                cx="100"
                cy={lastY}
                r="7"
                fill="none"
                stroke={isPositive ? "#00b386" : "#ef4444"}
                strokeWidth="0.8"
                opacity="0.75"
              />
            </svg>
          </div>
        </CardSpotlight>
      </div>
    </section>
  );
}
