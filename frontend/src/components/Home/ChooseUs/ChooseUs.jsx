import React from "react";
import { motion } from "framer-motion";
import CardSpotlight from "../../AI/CardSpotlight";

export default function ChooseUs() {
  return (
    <section className="chooseus-style-two bg-color-3" style={{ position: "relative" }}>
      {/* Background Pattern */}
      <div
        className="pattern-layer"
        style={{ backgroundImage: "url(/assets/images/shape/shape-12.png)" }}
      ></div>

      <div className="auto-container" style={{ position: "relative", zIndex: 2 }}>
        {/* Section Title */}
        <motion.div
          className="sec-title centred light"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h6>Key Highlights</h6>
          <h2>Why Choose Foliomax</h2>
        </motion.div>

        <div className="row clearfix align-items-center">
          {/* Left Column */}
          <div className="col-lg-4 col-md-12 col-sm-12 left-column">
            <div className="left-content">
              {/* Block 1 */}
              <motion.div
                className="chooseus-block-two"
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                <CardSpotlight className="inner-box glowing-border-card" style={{ borderRadius: "16px" }}>
                  <div className="icon-box">
                    <img
                      src="/assets/images/icons/icon-75.png"
                      alt="Market Precision"
                    />
                  </div>
                  <div className="text-content">
                    <h3>Real-Time Market Precision</h3>
                  </div>
                </CardSpotlight>
              </motion.div>

              {/* Block 2 */}
              <motion.div
                className="chooseus-block-two"
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                <CardSpotlight className="inner-box glowing-border-card" style={{ borderRadius: "16px" }}>
                  <div className="icon-box">
                    <img
                      src="/assets/images/icons/icon-76.png"
                      alt="Decision Tools"
                    />
                  </div>
                  <div className="text-content">
                    <h3>Data-Driven Decision Tools</h3>
                  </div>
                </CardSpotlight>
              </motion.div>
            </div>
          </div>

          {/* Center Logo Column with AI Orbit Ring */}
          <div className="col-lg-4 col-md-12 col-sm-12 center-logo-column">
            <div className="logo-box">
              <figure className="logo chooseus-center-orbit">
                <img
                  src="/assets/images/icons/logo-1.png"
                  alt="Company Logo"
                  style={{
                    filter: "drop-shadow(0 0 35px rgba(52, 211, 153, 0.3))",
                    position: "relative",
                    zIndex: 2,
                  }}
                />
              </figure>
            </div>
          </div>

          {/* Right Column */}
          <div className="col-lg-4 col-md-12 col-sm-12 right-column">
            <div className="right-content">
              {/* Block 3 */}
              <motion.div
                className="chooseus-block-two"
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                <CardSpotlight className="inner-box glowing-border-card" style={{ borderRadius: "16px" }}>
                  <div className="icon-box">
                    <img
                      src="/assets/images/icons/icon-77.png"
                      alt="Comprehensive Monitoring"
                    />
                  </div>
                  <div className="text-content">
                    <h3>Comprehensive Monitoring</h3>
                  </div>
                </CardSpotlight>
              </motion.div>

              {/* Block 4 */}
              <motion.div
                className="chooseus-block-two"
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.2 }}
              >
                <CardSpotlight className="inner-box glowing-border-card" style={{ borderRadius: "16px" }}>
                  <div className="icon-box">
                    <img
                      src="/assets/images/icons/icon-78.png"
                      alt="All-in-One Ecosystem"
                    />
                  </div>
                  <div className="text-content">
                    <h3>All-in-One Ecosystem</h3>
                  </div>
                </CardSpotlight>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
