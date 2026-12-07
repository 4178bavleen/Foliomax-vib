import React from 'react';
import { motion } from 'framer-motion';
import AiParticleCanvas from '../../AI/AiParticleCanvas';
import AiPromptConsole from '../../AI/AiPromptConsole';
import AnimatedCounter from '../../AI/AnimatedCounter';

function Banner() {
  return (
    <>
      <section className="banner-style-four banner-minimal-hero" style={{ position: 'relative', overflow: 'hidden' }}>
        {/* Minimal Neural Particle Backdrop */}
        <AiParticleCanvas particleCount={25} maxDistance={90} speed={0.2} opacity={0.3} />

        {/* Soft Ambient Radial Light */}
        <div
          style={{
            position: 'absolute',
            top: '5%',
            left: '50%',
            transform: 'translateX(-50%)',
            width: '750px',
            height: '320px',
            background: 'radial-gradient(ellipse at center, rgba(16, 185, 129, 0.12) 0%, rgba(50, 78, 49, 0.05) 50%, transparent 75%)',
            filter: 'blur(80px)',
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />

        <div className="auto-container" style={{ position: 'relative', zIndex: 3 }}>
          <motion.div
            className="hero-minimal-content centred"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Live Indicator Pill */}
            <div className="hero-status-pill">
              <span className="ai-live-dot" />
              <span>Real-Time NSE Market Intelligence</span>
            </div>

            {/* Headline (100% Original Content) */}
            <h1 className="hero-minimal-title">
              Market Data Made Visual.<br />
              <span className="highlight-text">Investment Decisions Made Simple.</span>
            </h1>

            {/* Paragraph (100% Original Content) */}
            <p className="hero-minimal-desc">
              Foliomax is a premier financial insights platform that bridges the gap between complex data and confident decisions.<br />
              By transforming real-time NSE market information into intuitive visuals, we help you track trends and analyze stocks with total clarity.
              From projecting wealth via smart calculators to managing long-term goals, we provide the data-driven edge you need to succeed.
            </p>

            {/* Minimalist AI Prompt Console */}
            <AiPromptConsole />

            {/* Highlights & Proof Metrics Bar (Preserves Original Bullets, Winning Ratio & Trustpilot) */}
            <div className="hero-proof-bar">
              <div className="hero-proof-item">
                <span className="hero-proof-check">✓</span>
                <span>Portfolio Performance Tracking</span>
              </div>

              <div className="hero-proof-item">
                <span className="hero-proof-check">✓</span>
                <span>Risk & Volatility Assessment</span>
              </div>

              <div className="hero-proof-item">
                <span className="hero-proof-star">★</span>
                <span>Trustpilot <strong>4.9/5</strong> Best Rated (1.5M+ Traders)</span>
              </div>

              <div className="hero-proof-item">
                <span className="hero-proof-stat">
                  <AnimatedCounter end={84.65} decimals={2} suffix="%" duration={1800} />
                </span>
                <span>Winning Ratio (+6.39%)</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </>
  );
}

export default Banner;
