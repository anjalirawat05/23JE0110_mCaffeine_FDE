import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import User from '../models/User.js';
import {
  AUTH_COOKIE_NAME,
  getCookieOptions,
  verifyAccessToken,
} from '../config/jwt.js';

export function verifyOrigin(req, res, next) {
  const allowedOrigin =
    process.env.FRONTEND_URL || 'http://localhost:5173';

  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    req.get('origin') !== allowedOrigin
  ) {
    return res.status(403).json({
      message: 'Request origin is not allowed.',
    });
  }

  next();
}

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Too many login attempts. Please try again later.',
  },
});

export async function requireAuth(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  let payload;

  try {
    if (!token) throw new Error('Missing token');
    payload = verifyAccessToken(token);
    if (
      typeof payload !== 'object' ||
      !mongoose.isObjectIdOrHexString(payload.sub) ||
      !Number.isSafeInteger(payload.tokenVersion) ||
      !Number.isInteger(payload.exp)
    ) {
      throw new Error('Invalid token payload');
    }
  } catch {
    res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions());
    return res.status(401).json({ message: 'Please log in.' });
  }

  // Database failures reach the error handler rather than becoming 401s.
  const user = await User.findById(payload.sub);
  if (!user || user.tokenVersion !== payload.tokenVersion) {
    res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions());
    return res.status(401).json({ message: 'Please log in.' });
  }

  req.user = user;
  next();
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Please log in.' });
    }
    if (!req.user.roles.includes(role)) {
      return res.status(403).json({ message: 'Permission denied.' });
    }
    next();
  };
}
