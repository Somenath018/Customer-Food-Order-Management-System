import jwt from 'jsonwebtoken';
import { config } from '../config/config.js';
import { store } from '../data/store.js';

export const generateToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
      ...(user.restaurant_id ? { restaurant_id: user.restaurant_id } : {})
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
};

export const verifyTokenAndLoadUser = (token) => {
  if (!token || typeof token !== 'string') {
    return null;
  }

  // Demo token prefix allowed ONLY when explicit local dev/test demo mode is enabled
  if (config.enableDemoAuth && token.startsWith('demo_token_')) {
    const role = token.replace('demo_token_', '');
    const user = store.users.find((u) => u.role === role);
    if (user) {
      return user;
    }
  }

  const decoded = jwt.verify(token, config.jwtSecret);
  const user = store.findUserById(decoded.id);
  if (!user) {
    return null;
  }

  if (user.role === 'restaurant' && decoded.restaurant_id && !user.restaurant_id) {
    return { ...user, restaurant_id: decoded.restaurant_id };
  }
  return user;
};

export const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Authentication required. No token provided.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const user = verifyTokenAndLoadUser(token);
    if (!user) {
      return res.status(401).json({ success: false, message: 'User belonging to token no longer exists.' });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: You do not have permission to perform this action.'
      });
    }
    next();
  };
};

// Sliding-window rate limiter for auth routes
export const createAuthRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  maxAttempts = 20,
  message = 'Too many authentication attempts. Please try again later.'
} = {}) => {
  const buckets = new Map();

  return (req, res, next) => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const entry = buckets.get(key);

    if (!entry || now - entry.windowStart > windowMs) {
      buckets.set(key, { windowStart: now, count: 1 });
      return next();
    }

    entry.count += 1;
    if (entry.count > maxAttempts) {
      const retryAfterSec = Math.ceil((windowMs - (now - entry.windowStart)) / 1000);
      res.set('Retry-After', String(Math.max(1, retryAfterSec)));
      return res.status(429).json({
        success: false,
        message
      });
    }

    return next();
  };
};
