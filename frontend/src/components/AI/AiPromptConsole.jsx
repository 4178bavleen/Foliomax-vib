import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, X, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const PRESET_PROMPTS = [
  {
    id: 'portfolio',
    title: 'Portfolio IQ',
    query: 'Analyze portfolio performance and diversification score across Indian equities.',
    response: {
      headline: 'Portfolio IQ Diagnostic',
      summary: 'Aggregating live NSE tick feeds against historical covariance matrix. Portfolio demonstrates superior risk-adjusted alpha (Sharpe: 1.84) with 22% lower drawdown risk compared to Nifty 50 benchmark.',
      metrics: [
        { label: 'Sharpe Ratio', val: '1.84' },
        { label: 'Alpha vs Nifty', val: '+4.2%' },
        { label: 'Beta Score', val: '0.86' },
      ]
    }
  },
  {
    id: 'risk',
    title: 'Risk & Volatility',
    query: 'Assess downside volatility and maximum drawdown risk for large-cap holdings.',
    response: {
      headline: 'Risk Engine Analysis',
      summary: 'Calculated 30-day implied volatility and VaR (Value at Risk). Key defensive parameters indicate robust liquidity buffers with downside protection active across 84.6% of modeled market scenarios.',
      metrics: [
        { label: 'Max Drawdown', val: '-5.4%' },
        { label: 'VaR (95%)', val: '1.8%' },
        { label: 'Defensive Score', val: '92/100' },
      ]
    }
  },
  {
    id: 'trends',
    title: 'NSE Live Trends',
    query: 'Identify active NSE sector rotation trends and institutional momentum.',
    response: {
      headline: 'NSE Market Momentum',
      summary: 'Low-latency tick engine highlights institutional accumulation in banking and capital goods sectors. Momentum index confirms sustained bullish breadth across 36 of 50 Nifty constituents.',
      metrics: [
        { label: 'Breadth', val: 'Bullish (72%)' },
        { label: 'Feed Latency', val: '< 15ms' },
        { label: 'Signal Accuracy', val: '84.65%' }
      ]
    }
  },
  {
    id: 'calc',
    title: 'Wealth Projections',
    query: 'Project 15-year compounding wealth using SIP, CAGR, and inflation adjustments.',
    response: {
      headline: 'Compound Wealth Feasibility',
      summary: 'Mathematical projection modeled over 180 monthly compounding cycles at 13.5% CAGR against 5.5% projected inflation. Target corpus feasibility scored at High Conviction.',
      metrics: [
        { label: 'Projected Value', val: '₹1.48 Cr' },
        { label: 'Net CAGR', val: '13.5%' },
        { label: 'Real Return', val: '8.0%' }
      ]
    }
  }
];

const ROTATING_PLACEHOLDERS = [
  'Ask anything: How does Foliomax analyze portfolio risk?',
  'Ask anything: Track real-time NSE market trends...',
  'Ask anything: Project wealth via precision SIP & CAGR models...',
  'Ask anything: Screen stocks with low volatility and high alpha...'
];

export default function AiPromptConsole() {
  const [query, setQuery] = useState('');
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [activeResult, setActiveResult] = useState(null);
  const [isTypingStream, setIsTypingStream] = useState(false);
  const [streamedText, setStreamedText] = useState('');
  const streamTimerRef = useRef(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setPlaceholderIndex((prev) => (prev + 1) % ROTATING_PLACEHOLDERS.length);
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  const triggerResponse = (responseObj, customQuery) => {
    setActiveResult({
      ...responseObj,
      queryAsked: customQuery || query
    });
    setStreamedText('');
    setIsTypingStream(true);

    if (streamTimerRef.current) clearInterval(streamTimerRef.current);

    const fullText = responseObj.summary;
    let charIdx = 0;

    streamTimerRef.current = setInterval(() => {
      charIdx += 4;
      if (charIdx >= fullText.length) {
        setStreamedText(fullText);
        setIsTypingStream(false);
        clearInterval(streamTimerRef.current);
      } else {
        setStreamedText(fullText.slice(0, charIdx));
      }
    }, 18);
  };

  const handleSelectPreset = (preset) => {
    setQuery(preset.query);
    triggerResponse(preset.response, preset.query);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!query.trim()) return;

    const matched = PRESET_PROMPTS.find(
      (p) => query.toLowerCase().includes(p.id) || query.toLowerCase().includes(p.title.toLowerCase().split(' ')[0])
    );

    if (matched) {
      triggerResponse(matched.response, query);
    } else {
      triggerResponse({
        headline: `Market Query Diagnostic`,
        summary: `Query processed through Foliomax analytical pipelines. Comparing real-time NSE market indicators, historical volatility matrices, and automated valuation models against disciplined risk management thresholds.`,
        metrics: [
          { label: 'Scanned Metrics', val: '50+' },
          { label: 'Verification', val: 'Live Verified' },
          { label: 'Engine', val: 'PortfolioIQ' }
        ]
      }, query);
    }
  };

  const handleClose = () => {
    if (streamTimerRef.current) clearInterval(streamTimerRef.current);
    setActiveResult(null);
  };

  return (
    <div className="ai-prompt-console-minimal">
      {/* Sleek Minimalist Prompt Box */}
      <form onSubmit={handleSubmit} className="ai-prompt-box">
        <div className="ai-prompt-box-inner">
          <Sparkles size={16} className="ai-prompt-sparkle" />

          <input
            type="text"
            className="ai-prompt-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={ROTATING_PLACEHOLDERS[placeholderIndex]}
          />

          <button type="submit" className="ai-prompt-btn-minimal" aria-label="Ask AI">
            <span>Analyze</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </form>

      {/* Minimal Suggestion Chips */}
      <div className="ai-prompt-chips-minimal">
        {PRESET_PROMPTS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className="ai-chip-minimal"
            onClick={() => handleSelectPreset(preset)}
          >
            {preset.title}
          </button>
        ))}
      </div>

      {/* Clean Minimalist Response Drawer */}
      <AnimatePresence>
        {activeResult && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="ai-output-minimal"
          >
            <div className="ai-output-header">
              <span className="ai-output-title-minimal">
                {activeResult.headline}
              </span>
              <button
                type="button"
                className="ai-output-close"
                onClick={handleClose}
                aria-label="Close insight"
              >
                <X size={14} />
              </button>
            </div>

            <p className="ai-output-text-minimal">
              {streamedText}
              {isTypingStream && (
                <span className="ai-cursor-blink" />
              )}
            </p>

            <div className="ai-output-metrics-minimal">
              {activeResult.metrics.map((m, idx) => (
                <div key={idx} className="ai-metric-tag-minimal">
                  <span className="ai-metric-label">{m.label}:</span>
                  <span className="ai-metric-val">{m.val}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
