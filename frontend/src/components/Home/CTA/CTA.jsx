import React from "react";

export default function CTA() {
  return (
    <section className="cta-section centred bg-color-3">
      {/* Background layer */}
      <div
        className="bg-layer"
        style={{ backgroundImage: "url(/assets/images/shape/shape-13.png)" }}
      ></div>

      <div className="auto-container">
        <div className="content-box">
          <h2>Join Foliomax &amp; Begin!</h2>

          <h3>One Ecosystem. Infinite Financial Possibilities.</h3>

          {/* <h3>
           Learn More About {" "}
            <a
              href="https://www.youtube.com/watch?v=nfP5N9Yc72A&t=28s"
              className="lightbox-image"
              data-caption=""
              target="_blank"
              rel="noopener noreferrer"
            >
              Our Features Designed
            </a> to Enhance Your Experience{" "}
           
          </h3> */}

          <div className="cta-action-group">
            {/* Start Trading Button */}
            <a href="/login" className="theme-btn btn-two">
              <span>Sign In</span>
            </a>

            {/* Connect With Us */}
            <a href="/contact-us" className="cta-connect-btn">
              <div className="cta-avatar-wrap">
                <img
                  src="/assets/images/resource/chat-1.png"
                  alt="Chat illustration"
                />
                <span className="cta-online-indicator" />
              </div>
              <div className="cta-connect-text">
                <span className="cta-connect-label">Have questions?</span>
                <span className="cta-connect-title">Connect With Us</span>
              </div>
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
