import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import CardSpotlight from "../../AI/CardSpotlight";

const DEFAULT_FAQS = [
  {
    question: "What is Foliomax and how does it help investors?",
    answer:
      "Foliomax is a comprehensive financial intelligence and portfolio analytics platform. We empower investors with data-driven stock insights, curated portfolios, risk assessment tools, and financial calculators to make confident, long-term wealth building decisions.",
  },
  {
    question: "How do I get started with Foliomax?",
    answer:
      "Getting started is quick and simple. Create a free account to explore market overviews, basic stock lists, and calculators. When you're ready for deeper analysis, upgrade to our premium tiers to access curated stock recommendations and full portfolio insights.",
  },
  {
    question: "Is Foliomax suitable for beginner investors?",
    answer:
      "Yes! Foliomax is designed for all experience levels. Beginners can utilize our educational tutorials, intuitive calculators, and simplified stock summaries, while experienced investors benefit from comprehensive valuation models and risk metrics.",
  },
  {
    question: "What tools and calculators are available on Foliomax?",
    answer:
      "We provide a suite of investor tools including CAGR calculators, Retirement planning models, Stock Valuation estimators (DCF, P/E, Gordon Growth), Mutual Fund / ETF analysis, and our proprietary PortfolioIQ analytics engine.",
  },
  {
    question: "How secure and private is my financial data?",
    answer:
      "We prioritize your security and confidentiality. Foliomax uses bank-grade 256-bit encryption for all data transmissions, adheres to strict industry compliance standards, and never shares or sells your personal information.",
  },
  {
    question: "How often are stock recommendations and insights updated?",
    answer:
      "Our market insights and portfolio scores are updated continuously during market trading hours and reconciled daily with official market feeds to ensure you always have timely, actionable data.",
  },
];

export default function FAQ() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [faqs, setFaqs] = useState(DEFAULT_FAQS);

  useEffect(() => {
    let isMounted = true;
    const fetchFaqs = async () => {
      try {
        const apiBase = import.meta.env.VITE_API_BASE;
        if (!apiBase) return;

        const res = await fetch(
          `${apiBase}/foliomax/public/faq-categories/general`
        );
        if (!res.ok) return;

        const json = await res.json();
        const generalFaqs = json?.data?.faqs;

        if (isMounted && Array.isArray(generalFaqs) && generalFaqs.length > 0) {
          setFaqs(
            generalFaqs.map((faq) => ({
              question: faq.question,
              answer: faq.answer,
            }))
          );
        }
      } catch (err) {
        console.warn("FAQ API offline or unreachable, using default FAQs:", err);
      }
    };

    fetchFaqs();
    return () => {
      isMounted = false;
    };
  }, []);

  const toggleFAQ = (index) => {
    setActiveIndex((current) => (current === index ? null : index));
  };

  return (
    <>
      <style>{`
        /* LEFT IMAGE SECTION */
        .fm-faq-left {
          position: relative;
          padding: 16px 0 18px 16px;
          margin-left: 28px;
          min-width: 0;
        }

        .fm-faq-left::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          width: 120px;
          height: 120px;
          border-top: 2px solid #5b9b70;
          border-left: 2px solid #5b9b70;
          pointer-events: none;
        }

        .fm-faq-left::after {
          content: "";
          position: absolute;
          right: -18px;
          bottom: -18px;
          width: 75%;
          height: 75%;
          background: rgba(50, 78, 49, 0.25);
          border: 1px solid rgba(80, 160, 110, 0.2);
          border-radius: 8px;
          z-index: 0;
        }

        .fm-faq-left .fm-faq-image-frame {
          position: relative;
          z-index: 1;
          width: 100%;
          height: 570px;
          overflow: hidden;
          border-radius: 12px;
          border: 1px solid rgba(80, 160, 110, 0.25);
          background: #0f1712;
        }

        .fm-faq-left .fm-faq-image {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center;
          transition: transform 0.5s ease;
        }

        .fm-faq-left .fm-faq-image-frame:hover .fm-faq-image {
          transform: scale(1.025);
        }

        .fm-faq-left .fm-support-card {
          position: absolute;
          z-index: 3;
          left: 0;
          bottom: -18px;
          width: auto;
          min-width: 185px;
          padding: 13px 19px;
          border-radius: 7px;
          background: #174a35;
          box-shadow: 0 10px 25px rgba(18, 53, 37, 0.17);
          display: flex;
          align-items: center;
        }

        .fm-faq-left .fm-support-heading {
          display: flex;
          align-items: center;
          gap: 10px;
          margin: 0;
        }

        .fm-faq-left .fm-support-check {
          width: 27px;
          height: 27px;
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(255,255,255,0.55);
          border-radius: 50%;
          color: #fff;
        }

        .fm-faq-left .fm-support-heading h6 {
          margin: 0;
          color: #fff;
          font-size: 15px;
          font-weight: 700;
        }

        .faq-accordion .accordion-box {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .faq-accordion .accordion-box .block {
          background: rgba(18, 26, 20, 0.85);
          border: 1px solid rgba(80, 160, 110, 0.22);
          border-radius: 14px;
          overflow: hidden;
          transition: all 0.3s ease;
        }

        .faq-accordion .accordion-box .block.active-faq-block {
          border-color: rgba(52, 211, 153, 0.5);
          box-shadow: 0 8px 30px rgba(0, 0, 0, 0.4), 0 0 20px rgba(16, 185, 129, 0.15);
        }

        .faq-accordion .acc-btn {
          padding: 18px 22px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          cursor: pointer;
          user-select: none;
        }

        .faq-accordion .acc-btn h5 {
          margin: 0;
          font-size: 16px;
          font-weight: 600;
          color: #f8fafc;
          transition: color 0.25s ease;
        }

        .faq-accordion .block.active-faq-block .acc-btn h5 {
          color: #34d399;
        }

        .faq-accordion .acc-content {
          padding: 0 22px 20px 22px;
          color: #94a3b8;
          font-size: 14px;
          line-height: 1.7;
        }
      `}</style>

      <section className="faq-style-two sec-pad" style={{ position: "relative" }}>
        <div className="auto-container">
          <div className="row clearfix align-items-center">

            {/* Left Image Column */}
            <motion.div
              className="col-lg-5 col-md-12 col-sm-12 image-column"
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div className="fm-faq-left">
                <div className="fm-faq-image-frame">
                  <img
                    className="fm-faq-image"
                    src="/assets/images/resource/faq-1.jpg"
                    alt="Foliomax customer support"
                  />
                </div>
                <div className="fm-support-card" style={{ boxShadow: "0 10px 25px rgba(0, 0, 0, 0.5), 0 0 15px rgba(52, 211, 153, 0.3)" }}>
                  <div className="fm-support-heading">
                    <span className="fm-support-check">✓</span>
                    <h6>24/7 Dedicated Support</h6>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Right Accordion Column with Smooth Framer Motion */}
            <motion.div
              className="col-lg-7 col-md-12 col-sm-12 content-column"
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              <div className="content-box" style={{ paddingLeft: "15px" }}>
                <div className="sec-title">
                  <h6>General FAQ's</h6>
                  <h2>Frequently Asked Questions</h2>
                </div>

                <div className="faq-accordion">
                  <ul className="accordion-box clearfix">
                    {faqs.map((faq, index) => {
                      const isOpen = activeIndex === index;
                      return (
                        <li
                          key={index}
                          className={`block ${isOpen ? "active-faq-block" : ""}`}
                        >
                          <div
                            className="acc-btn"
                            onClick={() => toggleFAQ(index)}
                          >
                            <h5>{faq.question}</h5>
                            <span
                              style={{
                                width: "28px",
                                height: "28px",
                                borderRadius: "50%",
                                backgroundColor: isOpen
                                  ? "rgba(52, 211, 153, 0.2)"
                                  : "rgba(255, 255, 255, 0.05)",
                                color: isOpen ? "#34d399" : "#94a3b8",
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                transition: "all 0.3s ease",
                                transform: isOpen ? "rotate(180deg)" : "rotate(0deg)",
                                flexShrink: 0,
                              }}
                              aria-hidden="true"
                            >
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
                                <polyline points="6 9 12 15 18 9"></polyline>
                              </svg>
                            </span>
                          </div>

                          <AnimatePresence>
                            {isOpen && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.28, ease: "easeInOut" }}
                                style={{ overflow: "hidden" }}
                              >
                                <div className="acc-content">
                                  <div className="text">
                                    <p>{faq.answer}</p>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </div>
            </motion.div>

          </div>
        </div>
      </section>
    </>
  );
}
