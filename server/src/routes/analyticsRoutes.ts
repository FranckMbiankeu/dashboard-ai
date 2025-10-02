import { Router } from 'express';
import * as analyticsController from '../controllers/analyticsController';
import { authenticateToken } from '../middleware/auth';
import { aiRateLimiter } from '../middleware/security';
import { validateQuery } from '../middleware/validate';
import { analyticsQuerySchema, insightsQuerySchema } from '../models/schemas';

const router = Router();

/**
 * Routes Analytics - Statistiques et insights IA
 * Toutes les routes nécessitent une authentification
 */

// @route   GET /api/analytics/stats
// @desc    Récupère les statistiques globales
// @access  Private
router.get('/stats', authenticateToken, analyticsController.getStats);

// @route   GET /api/analytics/insights
// @desc    Génère des insights IA
// @access  Private (avec rate limiting AI)
router.get(
  '/insights',
  authenticateToken,
  aiRateLimiter,
  validateQuery(insightsQuerySchema),
  analyticsController.getInsights,
);

// @route   GET /api/analytics/sales-trend
// @desc    Récupère les tendances de ventes
// @access  Private
router.get(
  '/sales-trend',
  authenticateToken,
  validateQuery(analyticsQuerySchema),
  analyticsController.getSalesTrend,
);

// @route   GET /api/analytics/forecast
// @desc    Récupère les prévisions de ventes IA
// @access  Private (avec rate limiting AI)
router.get(
  '/forecast',
  authenticateToken,
  aiRateLimiter,
  analyticsController.getSalesForecast,
);

// @route   GET /api/analytics/product-trends
// @desc    Analyse des tendances produits avec IA
// @access  Private (avec rate limiting AI)
router.get(
  '/product-trends',
  authenticateToken,
  aiRateLimiter,
  analyticsController.getProductTrends,
);

// @route   GET /api/analytics/dashboard
// @desc    Dashboard complet avec toutes les données
// @access  Private
router.get('/dashboard', authenticateToken, analyticsController.getDashboard);

export default router;
