import { Router } from 'express';
import * as authController from '../controllers/authController';
import { authenticateToken } from '../middleware/auth';
import { authRateLimiter } from '../middleware/security';
import { validateBody } from '../middleware/validate';
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  updateUserSchema,
} from '../models/schemas';

const router = Router();

/**
 * Routes d'authentification
 * Toutes les routes sont protégées par rate limiting
 */

// @route   POST /api/auth/register
// @desc    Inscription d'un nouvel utilisateur
// @access  Public
router.post(
  '/register',
  authRateLimiter,
  validateBody(registerSchema),
  authController.register,
);

// @route   POST /api/auth/login
// @desc    Connexion d'un utilisateur
// @access  Public
router.post(
  '/login',
  authRateLimiter,
  validateBody(loginSchema),
  authController.login,
);

// @route   POST /api/auth/refresh
// @desc    Rafraîchissement du token d'accès
// @access  Public
router.post(
  '/refresh',
  validateBody(refreshTokenSchema),
  authController.refreshToken,
);

// @route   GET /api/auth/me
// @desc    Récupération du profil utilisateur
// @access  Private
router.get('/me', authenticateToken, authController.getProfile);

// @route   PATCH /api/auth/profile
// @desc    Mise à jour du profil utilisateur
// @access  Private
router.patch(
  '/profile',
  authenticateToken,
  validateBody(updateUserSchema),
  authController.updateProfile,
);

// @route   POST /api/auth/logout
// @desc    Déconnexion
// @access  Private
router.post('/logout', authenticateToken, authController.logout);

export default router;
