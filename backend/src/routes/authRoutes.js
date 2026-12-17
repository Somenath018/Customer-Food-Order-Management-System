import express from 'express';
import {
  register,
  registerRestaurant,
  registerDriver,
  login,
  getMe,
  updateMe,
  getDemoUsers,
  restaurantLogin
} from '../controllers/authController.js';
import { authenticate, createAuthRateLimiter } from '../middleware/authMiddleware.js';

const router = express.Router();

const authLimiter = createAuthRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxAttempts: 25,
  message: 'Too many authentication attempts. Please wait a few minutes and try again.'
});

router.post('/register', authLimiter, register);
router.post('/register-restaurant', authLimiter, registerRestaurant);
router.post('/register-driver', authLimiter, registerDriver);
router.post('/login', authLimiter, login);
router.post('/restaurant-login', authLimiter, restaurantLogin);
router.get('/me', authenticate, getMe);
router.put('/me', authenticate, updateMe);
router.patch('/me', authenticate, updateMe);
router.get('/demo-users', getDemoUsers);

export default router;
