'use strict';

const express = require('express');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');

const router = express.Router();

const telemetryLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many telemetry events' },
});

router.post('/capture-attempt', telemetryLimiter, (req, res) => {
  const { type, detail, route, timestamp } = req.body || {};

  if (!type || typeof type !== 'string') {
    return res.status(400).json({ ok: false, error: 'Invalid event type' });
  }

  let userInfo = null;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ') && process.env.JWT_SECRET) {
    try {
      const decoded = jwt.verify(authHeader.slice(7), process.env.JWT_SECRET);
      userInfo = { id: decoded.id, email: decoded.email || null };
    } catch {
      // Guest or expired token — still log IP/route
    }
  }

  console.warn('[SECURITY_CAPTURE_ATTEMPT]', {
    type: type.slice(0, 32),
    route: typeof route === 'string' ? route.slice(0, 120) : '',
    detail: typeof detail === 'string' ? detail.slice(0, 200) : '',
    user: userInfo,
    ip: req.ip,
    ua: (req.headers['user-agent'] || '').slice(0, 160),
    at: Number.isFinite(Number(timestamp)) ? new Date(Number(timestamp)).toISOString() : new Date().toISOString(),
  });

  return res.status(200).json({ ok: true });
});

module.exports = router;
