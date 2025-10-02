import { Response } from 'express';
import { AuthRequest } from '../types';
import * as authService from '../services/authService';
import { verifyRefreshToken, generateTokenPair } from '../middleware/auth';
import logger from '../utils/logger';

/**
 * Contrôleur d'authentification
 */

/**
 * Inscription d'un nouvel utilisateur
 * POST /api/auth/register
 */
export const register = async (req: AuthRequest, res: Response) => {
  try {
    const { email, password, displayName } = req.body;

    const tokens = await authService.registerUser({
      email,
      password,
      displayName,
    });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: tokens,
    });
  } catch (error) {
    logger.error('Registration failed:', error);

    const message =
      error instanceof Error ? error.message : 'Registration failed';

    res.status(400).json({
      success: false,
      error: message,
    });
  }
};

/**
 * Connexion d'un utilisateur
 * POST /api/auth/login
 */
export const login = async (req: AuthRequest, res: Response) => {
  try {
    const { email, password } = req.body;

    const tokens = await authService.loginUser({ email, password });

    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: tokens,
    });
  } catch (error) {
    logger.error('Login failed:', error);

    res.status(401).json({
      success: false,
      error: 'Invalid credentials',
    });
  }
};

/**
 * Rafraîchissement du token d'accès
 * POST /api/auth/refresh
 */
export const refreshToken = async (req: AuthRequest, res: Response) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        error: 'Refresh token is required',
      });
    }

    // Vérifier le refresh token
    const decoded = verifyRefreshToken(refreshToken);

    // Générer une nouvelle paire de tokens
    const tokens = generateTokenPair(decoded.uid, decoded.email);

    res.status(200).json({
      success: true,
      message: 'Tokens refreshed successfully',
      data: tokens,
    });
  } catch (error) {
    logger.error('Token refresh failed:', error);

    res.status(401).json({
      success: false,
      error: 'Invalid or expired refresh token',
    });
  }
};

/**
 * Récupération du profil utilisateur
 * GET /api/auth/me
 */
export const getProfile = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Not authenticated',
      });
    }

    const user = await authService.getUserById(req.user.uid);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    // Ne pas retourner les données sensibles
    const { shopifyAccessToken, ...safeUser } = user as any;

    res.status(200).json({
      success: true,
      data: safeUser,
    });
  } catch (error) {
    logger.error('Failed to get profile:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve profile',
    });
  }
};

/**
 * Mise à jour du profil utilisateur
 * PATCH /api/auth/profile
 */
export const updateProfile = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Not authenticated',
      });
    }

    const { displayName, email } = req.body;

    const updatedUser = await authService.updateUser(req.user.uid, {
      displayName,
      email,
    });

    const { shopifyAccessToken, ...safeUser } = updatedUser as any;

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: safeUser,
    });
  } catch (error) {
    logger.error('Failed to update profile:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to update profile',
    });
  }
};

/**
 * Déconnexion (côté client principalement)
 * POST /api/auth/logout
 */
export const logout = async (req: AuthRequest, res: Response) => {
  // La déconnexion est principalement gérée côté client en supprimant les tokens
  // Ici, on peut logger l'événement ou invalider les tokens si besoin

  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

export default {
  register,
  login,
  refreshToken,
  getProfile,
  updateProfile,
  logout,
};
