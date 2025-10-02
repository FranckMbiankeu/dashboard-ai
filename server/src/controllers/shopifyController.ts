import { Response } from 'express';
import { AuthRequest } from '../types';
import * as shopifyService from '../services/shopifyService';
import * as authService from '../services/authService';
import logger from '../utils/logger';

/**
 * Contrôleur Shopify - Gère l'intégration OAuth et les données Shopify
 */

// Store temporaire pour les states OAuth (en production, utiliser Redis)
const oauthStates = new Map<string, { userId: string; timestamp: number }>();

// Nettoyage des states expirés toutes les heures
setInterval(() => {
  const now = Date.now();
  const oneHour = 60 * 60 * 1000;

  for (const [state, data] of oauthStates.entries()) {
    if (now - data.timestamp > oneHour) {
      oauthStates.delete(state);
    }
  }
}, 60 * 60 * 1000);

/**
 * Initie le flux OAuth Shopify
 * GET /api/shopify/auth
 */
export const initiateOAuth = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const { shop } = req.query;

    if (!shop || typeof shop !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Shop domain is required',
      });
    }

    // Valider le format du shop domain
    if (!shopifyService.validateShopDomain(shop)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid shop domain format',
      });
    }

    // Générer un state token unique
    const state = shopifyService.generateStateToken();

    // Stocker le state avec l'userId pour vérification ultérieure
    oauthStates.set(state, {
      userId: req.user.uid,
      timestamp: Date.now(),
    });

    // Générer l'URL d'autorisation
    const authUrl = shopifyService.getAuthorizationUrl(shop, state);

    res.status(200).json({
      success: true,
      data: {
        authUrl,
      },
    });
  } catch (error) {
    logger.error('Failed to initiate OAuth:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to initiate Shopify authorization',
    });
  }
};

/**
 * Callback OAuth Shopify
 * GET /api/shopify/callback
 */
export const handleOAuthCallback = async (req: AuthRequest, res: Response) => {
  try {
    const { code, hmac, shop, state, timestamp } = req.query as any;

    // Vérifier que tous les paramètres sont présents
    if (!code || !hmac || !shop || !state || !timestamp) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters',
      });
    }

    // Vérifier le state token
    const stateData = oauthStates.get(state);

    if (!stateData) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired state token',
      });
    }

    // Supprimer le state utilisé
    oauthStates.delete(state);

    // Vérifier la signature HMAC
    const isValid = shopifyService.verifyShopifyHmac({
      code,
      hmac,
      shop,
      state,
      timestamp,
    });

    if (!isValid) {
      return res.status(403).json({
        success: false,
        error: 'Invalid HMAC signature',
      });
    }

    // Échanger le code contre un access token
    const accessToken = await shopifyService.exchangeCodeForToken(shop, code);

    // Sauvegarder les credentials Shopify pour l'utilisateur
    await authService.updateShopifyCredentials(
      stateData.userId,
      shop,
      accessToken,
    );

    logger.info(`Shopify connected for user: ${stateData.userId}`);

    // Rediriger vers le frontend avec succès
    res.redirect(`${process.env.FRONTEND_URL}/dashboard?shopify=connected`);
  } catch (error) {
    logger.error('OAuth callback failed:', error);

    // Rediriger vers le frontend avec erreur
    res.redirect(`${process.env.FRONTEND_URL}/dashboard?shopify=error`);
  }
};

/**
 * Récupère les statistiques Shopify
 * GET /api/shopify/stats
 */
export const getStats = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    // Récupérer les credentials Shopify de l'utilisateur
    const credentials = await authService.getShopifyCredentials(req.user.uid);

    if (!credentials) {
      return res.status(404).json({
        success: false,
        error: 'Shopify not connected. Please connect your Shopify store first.',
      });
    }

    // Calculer les statistiques
    const stats = await shopifyService.calculateStats(
      credentials.shopDomain,
      credentials.accessToken,
    );

    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    logger.error('Failed to fetch Shopify stats:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to fetch Shopify statistics',
    });
  }
};

/**
 * Récupère les produits les plus vendus
 * GET /api/shopify/top-products
 */
export const getTopProducts = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const credentials = await authService.getShopifyCredentials(req.user.uid);

    if (!credentials) {
      return res.status(404).json({
        success: false,
        error: 'Shopify not connected',
      });
    }

    const limit = parseInt(req.query.limit as string) || 10;

    const topProducts = await shopifyService.getTopProducts(
      credentials.shopDomain,
      credentials.accessToken,
      limit,
    );

    res.status(200).json({
      success: true,
      data: topProducts,
    });
  } catch (error) {
    logger.error('Failed to fetch top products:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to fetch top products',
    });
  }
};

/**
 * Déconnecte le compte Shopify
 * DELETE /api/shopify/disconnect
 */
export const disconnectShopify = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    await authService.updateUser(req.user.uid, {
      shopifyShopDomain: undefined,
      shopifyAccessToken: undefined,
    } as any);

    res.status(200).json({
      success: true,
      message: 'Shopify disconnected successfully',
    });
  } catch (error) {
    logger.error('Failed to disconnect Shopify:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to disconnect Shopify',
    });
  }
};

export default {
  initiateOAuth,
  handleOAuthCallback,
  getStats,
  getTopProducts,
  disconnectShopify,
};
