import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthRequest, ITokenPayload } from '../types';
import config from '../config';
import logger from '../utils/logger';

/**
 * Génère un token JWT d'accès
 */
export const generateAccessToken = (payload: Omit<ITokenPayload, 'type'>): string => {
  return jwt.sign(
    { ...payload, type: 'access' },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn } as jwt.SignOptions,
  );
};

/**
 * Génère un token JWT de refresh
 */
export const generateRefreshToken = (payload: Omit<ITokenPayload, 'type'>): string => {
  return jwt.sign(
    { ...payload, type: 'refresh' },
    config.jwtRefreshSecret,
    { expiresIn: config.jwtRefreshExpiresIn } as jwt.SignOptions,
  );
};

/**
 * Génère une paire de tokens (access + refresh)
 */
export const generateTokenPair = (uid: string, email: string) => {
  return {
    accessToken: generateAccessToken({ uid, email }),
    refreshToken: generateRefreshToken({ uid, email }),
  };
};

/**
 * Vérifie et décode un token JWT d'accès
 */
export const verifyAccessToken = (token: string): ITokenPayload => {
  try {
    const decoded = jwt.verify(token, config.jwtSecret) as ITokenPayload;

    if (decoded.type !== 'access') {
      throw new Error('Invalid token type');
    }

    return decoded;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Token expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new Error('Invalid token');
    }
    throw error;
  }
};

/**
 * Vérifie et décode un token JWT de refresh
 */
export const verifyRefreshToken = (token: string): ITokenPayload => {
  try {
    const decoded = jwt.verify(token, config.jwtRefreshSecret) as ITokenPayload;

    if (decoded.type !== 'refresh') {
      throw new Error('Invalid token type');
    }

    return decoded;
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new Error('Refresh token expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new Error('Invalid refresh token');
    }
    throw error;
  }
};

/**
 * Middleware pour protéger les routes avec authentification JWT
 */
export const authenticateToken = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    // Extraire le token du header Authorization
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer TOKEN"

    if (!token) {
      return res.status(401).json({
        success: false,
        error: 'Access token required',
      });
    }

    // Vérifier et décoder le token
    const decoded = verifyAccessToken(token);

    // Attacher les données de l'utilisateur à la requête
    req.user = decoded;

    next();
  } catch (error) {
    logger.warn(`Authentication failed: ${error instanceof Error ? error.message : 'Unknown error'}`);

    if (error instanceof Error && error.message === 'Token expired') {
      return res.status(401).json({
        success: false,
        error: 'Token expired',
        code: 'TOKEN_EXPIRED',
      });
    }

    return res.status(403).json({
      success: false,
      error: 'Invalid or expired token',
    });
  }
};

/**
 * Middleware optionnel pour attacher l'utilisateur si un token est présent
 */
export const optionalAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const decoded = verifyAccessToken(token);
      req.user = decoded;
    }
  } catch (error) {
    // Ignorer les erreurs en mode optionnel
    logger.debug('Optional auth failed, continuing without user');
  }

  next();
};

/**
 * Middleware pour vérifier les permissions utilisateur
 */
export const requireRole = (roles: string[]) => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    // TODO: Implémenter la vérification des rôles depuis la DB
    // Pour l'instant, tous les utilisateurs authentifiés passent
    next();
  };
};

/**
 * Middleware pour vérifier le tier d'abonnement
 */
export const requireSubscription = (minTier: 'free' | 'basic' | 'pro') => {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    // TODO: Vérifier le tier d'abonnement depuis la DB
    // Pour l'instant, tous les utilisateurs authentifiés passent
    next();
  };
};

export default {
  generateAccessToken,
  generateRefreshToken,
  generateTokenPair,
  verifyAccessToken,
  verifyRefreshToken,
  authenticateToken,
  optionalAuth,
  requireRole,
  requireSubscription,
};
