import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import hpp from 'hpp';
import config from '../config';
import logger from '../utils/logger';

/**
 * Configure Helmet pour sécuriser les headers HTTP
 */
export const helmetConfig = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      connectSrc: ["'self'", ...config.cors.origins],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: true,
  crossOriginOpenerPolicy: true,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  dnsPrefetchControl: true,
  frameguard: { action: 'deny' },
  hidePoweredBy: true,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true,
  },
  ieNoOpen: true,
  noSniff: true,
  originAgentCluster: true,
  permittedCrossDomainPolicies: { permittedPolicies: 'none' },
  referrerPolicy: { policy: 'no-referrer' },
  xssFilter: true,
});

/**
 * Rate limiter global pour toutes les requêtes
 */
export const globalRateLimiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.maxRequests,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    logger.warn(`Rate limit exceeded for IP: ${req.ip} - ${req.path}`);
    res.status(429).json({
      success: false,
      error: 'Too many requests, please try again later.',
    });
  },
});

/**
 * Rate limiter strict pour les endpoints d'authentification
 */
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 tentatives max
  skipSuccessfulRequests: true,
  message: 'Too many authentication attempts, please try again later.',
  handler: (req: Request, res: Response) => {
    logger.warn(
      `Auth rate limit exceeded for IP: ${req.ip} - ${req.path}`,
    );
    res.status(429).json({
      success: false,
      error: 'Too many login attempts, please try again in 15 minutes.',
    });
  },
});

/**
 * Rate limiter pour les endpoints d'API IA (coûteux)
 */
export const aiRateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 heure
  max: 20, // 20 requêtes par heure
  message: 'AI request limit reached, please try again later.',
  handler: (req: Request, res: Response) => {
    logger.warn(`AI rate limit exceeded for IP: ${req.ip} - ${req.path}`);
    res.status(429).json({
      success: false,
      error: 'AI request limit reached, please upgrade your plan or try again later.',
    });
  },
});

/**
 * Sanitize les données pour prévenir les injections NoSQL
 */
export const sanitizeData = mongoSanitize({
  replaceWith: '_',
  onSanitize: ({ req, key }) => {
    logger.warn(`Sanitized request data - IP: ${req.ip}, Key: ${key}`);
  },
});

/**
 * Protection contre la pollution des paramètres HTTP
 */
export const preventParameterPollution = hpp();

/**
 * Middleware pour logger les requêtes suspectes
 */
export const logSuspiciousActivity = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  // Détecter les patterns suspects dans l'URL
  const suspiciousPatterns = [
    /(\.\.|%2e%2e)/i, // Path traversal
    /(union|select|insert|update|delete|drop|create|alter|exec|script)/i, // SQL injection
    /(<script|javascript:|onerror=|onload=)/i, // XSS
    /(\${|{{|}})/, // Template injection
  ];

  const isSuspicious = suspiciousPatterns.some((pattern) =>
    pattern.test(req.url + JSON.stringify(req.body)),
  );

  if (isSuspicious) {
    logger.warn(
      `Suspicious request detected - IP: ${req.ip}, URL: ${req.url}, Body: ${JSON.stringify(req.body)}`,
    );
  }

  next();
};

/**
 * Middleware pour valider l'origine des requêtes
 */
export const validateOrigin = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const origin = req.get('origin');

  if (!origin) {
    return next();
  }

  const isAllowedOrigin = config.cors.origins.some((allowedOrigin) => {
    if (allowedOrigin === '*') return true;
    return origin === allowedOrigin;
  });

  if (!isAllowedOrigin) {
    logger.warn(`Blocked request from unauthorized origin: ${origin}`);
    return res.status(403).json({
      success: false,
      error: 'Forbidden: Invalid origin',
    });
  }

  next();
};

/**
 * Middleware pour ajouter des headers de sécurité personnalisés
 */
export const addSecurityHeaders = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  // Empêcher le navigateur de deviner le MIME type
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // Forcer HTTPS en production
  if (config.nodeEnv === 'production') {
    res.setHeader(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload',
    );
  }

  // Empêcher le clic-jacking
  res.setHeader('X-Frame-Options', 'DENY');

  // Activer le filtre XSS du navigateur
  res.setHeader('X-XSS-Protection', '1; mode=block');

  // Contrôle de la politique de référent
  res.setHeader('Referrer-Policy', 'no-referrer');

  // Désactiver les features du navigateur non nécessaires
  res.setHeader(
    'Permissions-Policy',
    'geolocation=(), microphone=(), camera=()',
  );

  next();
};

export default {
  helmetConfig,
  globalRateLimiter,
  authRateLimiter,
  aiRateLimiter,
  sanitizeData,
  preventParameterPollution,
  logSuspiciousActivity,
  validateOrigin,
  addSecurityHeaders,
};
