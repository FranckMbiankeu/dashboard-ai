import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import * as Sentry from '@sentry/node';
import config from './config';
import { initializeFirebase } from './config/firebase';
import logger, { httpLogger } from './utils/logger';

// Middleware de sécurité
import {
  helmetConfig,
  globalRateLimiter,
  sanitizeData,
  preventParameterPollution,
  logSuspiciousActivity,
  validateOrigin,
  addSecurityHeaders,
} from './middleware/security';

// Routes
import authRoutes from './routes/authRoutes';
import shopifyRoutes from './routes/shopifyRoutes';
import analyticsRoutes from './routes/analyticsRoutes';
import subscriptionRoutes from './routes/subscriptionRoutes';
import webhookRoutes from './routes/webhookRoutes';

/**
 * Serveur Express principal avec sécurité maximale
 */

// Initialiser Sentry en production
if (config.sentry?.dsn && config.nodeEnv === 'production') {
  Sentry.init({
    dsn: config.sentry.dsn,
    environment: config.nodeEnv,
    tracesSampleRate: 1.0,
  });
  logger.info('Sentry initialized');
}

// Créer l'application Express
const app = express();

// ==================== Middleware de base ====================

// Sentry request handler (doit être le premier middleware)
if (config.nodeEnv === 'production' && config.sentry?.dsn) {
  app.use(Sentry.Handlers.requestHandler());
  app.use(Sentry.Handlers.tracingHandler());
}

// Compression des réponses
app.use(compression());

// Parsing des cookies
app.use(cookieParser());

// CORS configuré de manière sécurisée
app.use(
  cors({
    origin: (origin, callback) => {
      // Autoriser les requêtes sans origin (mobile apps, curl, etc.)
      if (!origin) return callback(null, true);

      if (config.cors.origins.includes('*') || config.cors.origins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);

// Helmet pour sécuriser les headers HTTP
app.use(helmetConfig);

// Headers de sécurité personnalisés
app.use(addSecurityHeaders);

// Webhook routes (AVANT body parser pour Stripe raw body)
app.use('/api/webhooks', webhookRoutes);

// Body parser pour JSON
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ==================== Middleware de sécurité ====================

// Rate limiting global
app.use(globalRateLimiter);

// Sanitization des données
app.use(sanitizeData);

// Protection contre la pollution des paramètres
app.use(preventParameterPollution);

// Logger les activités suspectes
app.use(logSuspiciousActivity);

// Valider l'origine
app.use(validateOrigin);

// Logger les requêtes HTTP
app.use((req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();

  res.on('finish', () => {
    const duration = Date.now() - start;
    httpLogger(req, res, duration);
  });

  next();
});

// ==================== Initialisation ====================

// Initialiser Firebase
try {
  initializeFirebase();
  logger.info('Firebase initialized successfully');
} catch (error) {
  logger.error('Failed to initialize Firebase:', error);
  if (config.nodeEnv === 'production') {
    process.exit(1);
  }
}

// ==================== Routes API ====================

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: config.nodeEnv,
    version: '1.0.0',
  });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/shopify', shopifyRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/subscriptions', subscriptionRoutes);

// Route de test pour vérifier que le serveur fonctionne
app.get('/api/test', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'API is working correctly',
    timestamp: new Date().toISOString(),
  });
});

// ==================== Gestion des erreurs ====================

// 404 - Route non trouvée
app.use((req: Request, res: Response) => {
  logger.warn(`404 - Route not found: ${req.method} ${req.url}`);

  res.status(404).json({
    success: false,
    error: 'Route not found',
    path: req.url,
  });
});

// Sentry error handler (avant le error handler global)
if (config.nodeEnv === 'production' && config.sentry?.dsn) {
  app.use(Sentry.Handlers.errorHandler());
}

// Global error handler
app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  logger.error('Unhandled error:', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
  });

  // Ne pas exposer les détails des erreurs en production
  const message =
    config.nodeEnv === 'production'
      ? 'An error occurred'
      : error.message;

  res.status(500).json({
    success: false,
    error: message,
  });
});

// ==================== Démarrage du serveur ====================

const PORT = config.port;

const server = app.listen(PORT, () => {
  logger.info(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🚀 AI E-commerce Analytics Dashboard API               ║
║                                                           ║
║   Environment: ${config.nodeEnv.padEnd(42)} ║
║   Port:        ${PORT.toString().padEnd(42)} ║
║   URL:         http://localhost:${PORT.toString().padEnd(33)} ║
║                                                           ║
║   📊 Endpoints:                                           ║
║   - Health:        GET  /health                           ║
║   - Auth:          POST /api/auth/*                       ║
║   - Shopify:       GET  /api/shopify/*                    ║
║   - Analytics:     GET  /api/analytics/*                  ║
║   - Subscriptions: POST /api/subscriptions/*              ║
║   - Webhooks:      POST /api/webhooks/*                   ║
║                                                           ║
║   🔒 Security:     ✅ Helmet, CORS, Rate Limiting         ║
║   🔐 Auth:         ✅ JWT + Refresh Tokens                ║
║   💳 Payments:     ✅ Stripe Integration                  ║
║   🛍️  E-commerce:   ✅ Shopify OAuth 2.0                  ║
║   🤖 AI:           ✅ OpenAI Integration                  ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
  `);
});

// Gestion gracieuse de l'arrêt
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing HTTP server');

  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received: closing HTTP server');

  server.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });
});

// Gestion des erreurs non capturées
process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

process.on('unhandledRejection', (reason: any) => {
  logger.error('Unhandled Rejection:', reason);
  process.exit(1);
});

export default app;
