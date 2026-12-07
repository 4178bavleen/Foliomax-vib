import React, { useRef } from 'react';

/**
 * CardSpotlight
 * Minimal, delicate cursor-tracking sheen.
 * Subtle and realistic, avoiding harsh glows.
 */
export default function CardSpotlight({
  children,
  className = '',
  spotlightColor = 'rgba(52, 211, 153, 0.05)',
  borderColor = 'rgba(52, 211, 153, 0.18)',
  radius = 320,
  style = {},
  ...props
}) {
  const divRef = useRef(null);

  const handleMouseMove = (e) => {
    if (!divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    divRef.current.style.setProperty('--mouse-x', `${x}px`);
    divRef.current.style.setProperty('--mouse-y', `${y}px`);
  };

  return (
    <div
      ref={divRef}
      onMouseMove={handleMouseMove}
      className={`ai-card-spotlight ${className}`}
      style={{
        position: 'relative',
        '--spotlight-color': spotlightColor,
        '--border-spotlight-color': borderColor,
        '--spotlight-radius': `${radius}px`,
        ...style,
      }}
      {...props}
    >
      <div
        className="spotlight-overlay"
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 'inherit',
          pointerEvents: 'none',
          zIndex: 2,
          opacity: 0,
          transition: 'opacity 0.3s ease',
          background: `radial-gradient(var(--spotlight-radius) circle at var(--mouse-x, -500px) var(--mouse-y, -500px), var(--spotlight-color), transparent 75%)`,
        }}
      />
      {children}
    </div>
  );
}
