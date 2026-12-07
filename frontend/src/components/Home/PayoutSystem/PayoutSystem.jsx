import React from "react";
import { motion } from "framer-motion";
import CardSpotlight from "../../AI/CardSpotlight";

export default function PayoutSystem() {
  return (
    <section className="payout-system" style={{ position: "relative" }}>
      <div className="auto-container">
        <div className="row align-items-center">

          {/* LEFT: ORIGINAL CONTENT PRESERVED */}
          <motion.div
            className="col-lg-6 col-md-12 col-sm-12 content-column"
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="content-box">

              <div className="sec-title">
                <h6>Payout System</h6>
                <h2>How Foliomax Subscriptions Helps You Win</h2>
              </div>

              <p>
                Our subscription removes guesswork by delivering
              </p>

              <br />

              <div className="links-column" style={{ width: "100%", maxWidth: "480px" }}>
                <ul className="fm-payout-list">
                  {[
                    "Expert-curated stock lists",
                    "Clear, concise analysis",
                    "Timely, actionable updates",
                    "Portfolio approach for real investors",
                    "Risk Management",
                  ].map((item, idx) => (
                    <motion.li
                      key={idx}
                      className="fm-payout-item"
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.4, delay: idx * 0.1 }}
                    >
                      <span className="fm-payout-icon" style={{ boxShadow: "0 0 10px rgba(52, 211, 153, 0.4)" }}>
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </span>
                      <span>{item}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>

            </div>
          </motion.div>

          {/* RIGHT: MODERN FINANCIAL STORYTELLING WITH SPOTLIGHT */}
          <motion.div
            className="col-lg-6 col-md-12 col-sm-12 image-column"
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="fm-story">

              <CardSpotlight className="fm-story-main glowing-border-card" style={{ borderRadius: "14px" }}>

                {/* Image */}
                <div className="fm-story-photo">
                  <img
                    src="/assets/images/payout-investor.png"
                    alt="Professional investor studying financial markets"
                  />

                  <div className="fm-story-photo-overlay" />

                  <div className="fm-story-photo-text">
                    <span>FOLIOMAX / INVESTMENT RESEARCH</span>
                    <h3>
                      Think
                      <br />
                      Beyond
                      <br />
                      <em>Markets.</em>
                    </h3>
                  </div>
                </div>

                {/* Green information section */}
                <div className="fm-story-info">

                  <div className="fm-story-top">
                    <span>OUR APPROACH</span>
                    <span className="fm-story-index">01 — 03</span>
                  </div>

                  <h3>
                    Investing with
                    <br />
                    <span>greater clarity.</span>
                  </h3>

                  <div className="fm-story-items">

                    <div className="fm-story-item">
                      <span className="fm-story-num">01</span>
                      <div>
                        <h4>Expert Research</h4>
                        <p>Curated stock ideas backed by analysis.</p>
                      </div>
                    </div>

                    <div className="fm-story-item">
                      <span className="fm-story-num">02</span>
                      <div>
                        <h4>Actionable Insights</h4>
                        <p>Clear information to support decisions.</p>
                      </div>
                    </div>

                    <div className="fm-story-item">
                      <span className="fm-story-num">03</span>
                      <div>
                        <h4>Risk Awareness</h4>
                        <p>A disciplined approach to investing.</p>
                      </div>
                    </div>

                  </div>

                  <div className="fm-story-bottom">
                    <span>INVEST WITH INTENTION</span>
                    <span className="fm-story-bottom-line" />
                  </div>

                </div>

              </CardSpotlight>

              {/* Outside decorative text */}
              <div className="fm-story-decoration">
                FINANCIAL INTELLIGENCE
              </div>

            </div>
          </motion.div>

        </div>
      </div>

      <style>{`
        .fm-story {
          position: relative;
          width: 100%;
          max-width: 560px;
          margin: 0 auto;
          padding: 15px 18px 15px 0;
        }

        .fm-story-main {
          display: grid;
          grid-template-columns: 1fr 1fr;
          min-height: 475px;
          overflow: hidden;
          border-radius: 12px;
          border: 1px solid rgba(80, 160, 110, .25);
          box-shadow: 0 25px 60px rgba(0, 0, 0, .6);
        }

        .fm-story-photo {
          position: relative;
          min-height: 475px;
          overflow: hidden;
          background: #0f1712;
        }

        .fm-story-photo img {
          width: 100%;
          height: 100%;
          position: absolute;
          inset: 0;
          object-fit: cover;
          object-position: center;
          transition: transform .8s ease;
        }

        .fm-story:hover .fm-story-photo img {
          transform: scale(1.035);
        }

        .fm-story-photo-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(
            180deg,
            rgba(10, 30, 19, .1) 10%,
            rgba(10, 30, 19, .7) 100%
          );
        }

        .fm-story-photo-text {
          position: absolute;
          bottom: 24px;
          left: 22px;
          right: 22px;
          z-index: 2;
        }

        .fm-story-photo-text span {
          display: block;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 2px;
          color: #34d399;
          margin-bottom: 6px;
        }

        .fm-story-photo-text h3 {
          font-size: 28px;
          line-height: 1.05;
          font-weight: 800;
          color: #ffffff;
          margin: 0;
          letter-spacing: -0.5px;
        }

        .fm-story-photo-text h3 em {
          font-style: italic;
          color: #34d399;
        }

        .fm-story-info {
          background: #0f1c13;
          padding: 28px 24px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          border-left: 1px solid rgba(80, 160, 110, .2);
        }

        .fm-story-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 1.5px;
          color: #94a3b8;
        }

        .fm-story-index {
          color: #34d399;
        }

        .fm-story-info h3 {
          font-size: 20px;
          line-height: 1.25;
          font-weight: 700;
          color: #f8fafc;
          margin: 16px 0 20px;
        }

        .fm-story-info h3 span {
          color: #34d399;
        }

        .fm-story-items {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .fm-story-item {
          display: flex;
          gap: 12px;
          align-items: flex-start;
        }

        .fm-story-num {
          font-size: 12px;
          font-weight: 700;
          color: #34d399;
          background: rgba(52, 211, 153, 0.12);
          border: 1px solid rgba(52, 211, 153, 0.25);
          border-radius: 6px;
          padding: 2px 6px;
          flex-shrink: 0;
        }

        .fm-story-item h4 {
          font-size: 14px;
          font-weight: 700;
          color: #f8fafc;
          margin: 0 0 2px;
        }

        .fm-story-item p {
          font-size: 12px;
          line-height: 1.5;
          color: #94a3b8;
          margin: 0;
        }

        .fm-story-bottom {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-top: 20px;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 2px;
          color: #64748b;
        }

        .fm-story-bottom-line {
          flex: 1;
          height: 1px;
          background: rgba(255, 255, 255, 0.1);
        }

        .fm-story-decoration {
          position: absolute;
          right: 0;
          bottom: 40px;
          transform: rotate(90deg) translate(0, 100%);
          transform-origin: right bottom;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 3px;
          color: rgba(52, 211, 153, 0.18);
          pointer-events: none;
        }

        @media (max-width: 768px) {
          .fm-story-main {
            grid-template-columns: 1fr;
          }
          .fm-story-photo {
            min-height: 260px;
          }
        }
      `}</style>
    </section>
  );
}
