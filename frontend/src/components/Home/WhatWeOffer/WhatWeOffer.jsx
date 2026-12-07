import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import CardSpotlight from "../../AI/CardSpotlight";

export default function WhatWeOffer() {
  // Tab data (100% original content preserved)
  const tabs = [
    {
      title: "Real-Time NSE Market Insights",
      text: "Access live, low-latency data to track price movements and market trends with millisecond precision.",
      image: "/assets/images/What-we-offer-01.jpg",
    },
    {
      title: "Advanced Monitoring & Support",
      text: "Transform raw stock data and complex spreadsheets into intuitive heatmaps and charts for instant clarity.",
      image: "/assets/images/What-we-offer-02.jpg",
    },
    {
      title: "Powerful Trading Platforms & Tools",
      text: "Use precision SIP, CAGR, and retirement calculators to align your investments with long-term milestones.",
      image: "/assets/images/What-we-offer-03.jpg",
    },
    {
      title: "Investor Education & Professional Training",
      text: "Monitor asset allocation and diversification through clear, automated visual breakdowns.",
      image: "/assets/images/What-we-offer-04.jpg",
    },
  ];

  // Default active tab
  const [activeTab, setActiveTab] = useState(tabs[0].title);

  // Fallback safety
  const activeContent =
    tabs.find((tab) => tab.title === activeTab) || tabs[0];

  return (
    <section className="offer-section sec-pad-custom" style={{ position: "relative" }}>
      <div className="auto-container">
        {/* Section Title */}
        <motion.div
          className="sec-title-custom centred"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h6>What we Offer</h6>
          <h2>Provide all your needs</h2>
        </motion.div>

        <div className="tabs-box">
          <div className="row clearfix">
            {/* Left Column - Tabs */}
            <div className="col-lg-3 col-md-12 col-sm-12 left-column">
              <div className="left-content">
                <div className="tab-btn-box">
                  <ul className="tab-btns tab-buttons clearfix">
                    {tabs.map((tab) => {
                      const isActive = activeTab === tab.title;
                      return (
                        <li
                          key={tab.title}
                          className={`tab-btn ${isActive ? "active-btn" : ""}`}
                          onClick={() => setActiveTab(tab.title)}
                          style={{
                            position: "relative",
                            cursor: "pointer",
                            transition: "all 0.3s ease",
                          }}
                        >
                          {tab.title}
                          {isActive && (
                            <motion.span
                              layoutId="activeTabBadge"
                              style={{
                                position: "absolute",
                                left: 0,
                                top: "50%",
                                transform: "translateY(-50%)",
                                width: "4px",
                                height: "60%",
                                background: "#34d399",
                                borderRadius: "0 4px 4px 0",
                                boxShadow: "0 0 10px #34d399",
                              }}
                              transition={{ type: "spring", stiffness: 350, damping: 30 }}
                            />
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </div>

            {/* Middle Column - Tab Content with Framer Motion Animation */}
            <div className="col-lg-5 col-md-12 col-sm-12 content-column">
              <div className="tabs-content">
                <div className="tab active-tab">
                  <CardSpotlight className="content-box glowing-border-card" style={{ borderRadius: "18px" }}>
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeContent.title}
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -15 }}
                        transition={{ duration: 0.35, ease: "easeOut" }}
                      >
                        <div className="text-box">
                          <h3>{activeContent.title}</h3>
                          <p>{activeContent.text}</p>
                        </div>
                        <figure className="image-box" style={{ overflow: "hidden", borderRadius: "12px" }}>
                          <motion.img
                            src={activeContent.image}
                            alt={activeContent.title}
                            initial={{ scale: 1.05 }}
                            animate={{ scale: 1 }}
                            transition={{ duration: 0.5, ease: "easeOut" }}
                            style={{ width: "100%", height: "auto", display: "block" }}
                          />
                        </figure>
                      </motion.div>
                    </AnimatePresence>
                  </CardSpotlight>
                </div>
              </div>
            </div>

            {/* Right Column */}
            <div className="col-lg-4 col-md-12 col-sm-12 right-column">
              <CardSpotlight className="right-content glowing-border-card" style={{ borderRadius: "18px" }}>
                <div className="text-box">
                  <h5>Payout Details 2026</h5>
                  <p>Blame belongs those who fail foresee.</p>
                </div>
                <figure className="image-box" style={{ overflow: "hidden", borderRadius: "12px" }}>
                  <img
                    src="/assets/images/resource/dashboard-2.jpg"
                    alt="Payout dashboard"
                    style={{ transition: "transform 0.5s ease" }}
                  />
                </figure>
              </CardSpotlight>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
