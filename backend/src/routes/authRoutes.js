import { Router } from 'express';
import {
  login,
  getCurrentUser,
  logout,
} from '../controllers/authController.js';
import {
  loginLimiter,
} from '../middleware/authMiddleware.js';

const router = Router();

router.post('/login', loginLimiter, login);
router.get('/me', getCurrentUser);
router.post('/logout', logout);

export default router;
