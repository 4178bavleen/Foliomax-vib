import React from 'react';
import { motion } from 'framer-motion';
import AnimatedCounter from '../../AI/AnimatedCounter';
import CardSpotlight from '../../AI/CardSpotlight';

function About() {
  return (
    <>
      <section className="about-style-three" style={{ position: 'relative' }}>
        <div
          className="bg-layer"
          style={{ backgroundImage: 'url(assets/images/background/about-bg.jpg)' }}
        />
        <div className="auto-container" style={{ position: 'relative', zIndex: 2 }}>
          <div className="row align-items-center">
            {/* LEFT SIDE FUNFACTS WITH ANIMATED COUNTERS */}
            <div className="col-lg-6 col-md-12 col-sm-12 inner-column">
              <div className="inner-content">
                {/* Block 1 */}
                <motion.div
                  className="funfact-block-one"
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.1 }}
                >
                  <CardSpotlight className="inner-box glowing-border-card" style={{ borderRadius: '16px' }}>
                    <div className="icon-box">
                      <img src="assets/images/icons/icon-51.png" alt="" />
                    </div>
                    <h2>
                      <AnimatedCounter end={50} suffix="+" duration={1800} />
                    </h2>
                    <p>Analytical Indicators</p>
                  </CardSpotlight>
                </motion.div>

                {/* Block 2 */}
                <motion.div
                  className="funfact-block-one"
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                >
                  <CardSpotlight className="inner-box glowing-border-card" style={{ borderRadius: '16px' }}>
                    <div className="icon-box">
                      <img src="assets/images/icons/icon-52.png" alt="" />
                    </div>
                    <h2>
                      <AnimatedCounter end={10000} suffix="+" duration={2000} />
                    </h2>
                    <p>Market Scenarios</p>
                  </CardSpotlight>
                </motion.div>

                {/* Block 3 */}
                <motion.div
                  className="funfact-block-one"
                  initial={{ opacity: 0, x: -20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: 0.3 }}
                >
                  <CardSpotlight className="inner-box glowing-border-card" style={{ borderRadius: '16px' }}>
                    <div className="icon-box">
                      <img src="assets/images/icons/icon-53.png" alt="" />
                    </div>
                    <h2>24/7</h2>
                    <p>Goal Tracking</p>
                  </CardSpotlight>
                </motion.div>
              </div>
            </div>

            {/* RIGHT SIDE CONTENT */}
            <motion.div
              className="col-lg-6 col-md-12 col-sm-12 content-column"
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div className="content-box">
                <div className="sec-title light">
                  <h6>About Foliomax</h6>
                  <h2>Visualizing the Market. Simplifying Your Success.</h2>
                </div>

                <div className="text-box">
                  <p>
                    Foliomax is a premier financial insights platform dedicated to turning market complexity into investment confidence. We bridge the gap between dense data and smart decisions by replacing jargon-heavy spreadsheets with intuitive, real-time visuals and low-latency NSE market feeds. By combining high-fidelity analytics with precision goal-planning tools, we empower every investor to cut through the noise and take full control of their financial future.
                  </p>
                </div>

                {/* Mission */}
                <div className="inner-box">
                  <div className="single-item">
                    <div className="row clearfix">
                      <div className="col-lg-6 col-md-6 col-sm-12 title-column">
                        <div className="title-box">
                          <div className="icon-box">
                            <img src="assets/images/icons/icon-54.png" alt="" />
                          </div>
                          <h3>
                            Mission <br />
                            Statement
                          </h3>
                        </div>
                      </div>

                      <div className="col-lg-6 col-md-6 col-sm-12 text-column">
                        <div className="text">
                          <p>
                            We empower investors as well as traders with transparent research, practical tools,
                            and unbiased insights that support smarter investment choices.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Commitment */}
                  <div className="single-item">
                    <div className="row clearfix">
                      <div className="col-lg-6 col-md-6 col-sm-12 title-column">
                        <div className="title-box">
                          <div className="icon-box">
                            <img src="assets/images/icons/icon-55.png" alt="" />
                          </div>
                          <h3>
                            Our <br />
                            Commitment
                          </h3>
                        </div>
                      </div>

                      <div className="col-lg-6 col-md-6 col-sm-12 text-column">
                        <div className="text">
                          <p>
                            Every insight we deliver is researched, structured, and designed
                            to support real investors in real market conditions.
                          </p>

                          <ul className="list-item clearfix">
                            <li>Portfolio Optimization</li>
                            <li>Data-Backed Stock Screening</li>
                            <li>Market Trend Analysis</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </motion.div>

          </div>
        </div>
      </section>
    </>
  );
}

export default About;
