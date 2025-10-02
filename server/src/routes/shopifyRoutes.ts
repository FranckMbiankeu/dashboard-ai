import { Router } from 'express';
import * as shopifyController from '../controllers/shopifyController';
import { authenticateToken } from '../middleware/auth';
import { validateQuery } from '../middleware/validate';
import { shopifyOAuthSchema } from '../models/schemas';

const router = Router();

/**
 * Routes Shopify - Intégration OAuth et données
 * Toutes les routes nécessitent une authentification
 */

// @route   GET /api/shopify/auth
// @desc    Initie le flux OAuth Shopify
// @access  Private
router.get(
  '/auth',
  authenticateToken,
  validateQuery(shopifyOAuthSchema),
  shopifyController.initiateOAuth,
);

// @route   GET /api/shopify/callback
// @desc    Callback OAuth Shopify
// @access  Public (vérifié via HMAC)
router.get('/callback', shopifyController.handleOAuthCallback);

// @route   GET /api/shopify/stats
// @desc    Récupère les statistiques Shopify
// @access  Private
router.get('/stats', authenticateToken, shopifyController.getStats);

// @route   GET /api/shopify/top-products
// @desc    Récupère les produits les plus vendus
// @access  Private
router.get('/top-products', authenticateToken, shopifyController.getTopProducts);

// @route   DELETE /api/shopify/disconnect
// @desc    Déconnecte le compte Shopify
// @access  Private
router.delete(
  '/disconnect',
  authenticateToken,
  shopifyController.disconnectShopify,
);

export default router;
