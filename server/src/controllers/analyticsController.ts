import { Response } from 'express';
import { AuthRequest } from '../types';
import * as shopifyService from '../services/shopifyService';
import * as aiService from '../services/aiService';
import * as authService from '../services/authService';
import logger from '../utils/logger';

/**
 * Contrôleur Analytics - Statistiques et insights IA
 */

/**
 * Récupère les statistiques globales
 * GET /api/analytics/stats
 */
export const getStats = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    // Récupérer les credentials Shopify
    const credentials = await authService.getShopifyCredentials(req.user.uid);

    if (!credentials) {
      // Retourner des données mock si Shopify n'est pas connecté
      return res.status(200).json({
        success: true,
        data: {
          totalSales: { amount: 45230, currency: 'USD' },
          uniqueVisitors: 1234,
          orders: 89,
          conversionRate: 7.21,
        },
        mock: true,
      });
    }

    const stats = await shopifyService.calculateStats(
      credentials.shopDomain,
      credentials.accessToken,
    );

    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    logger.error('Failed to get stats:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve statistics',
    });
  }
};

/**
 * Génère des insights IA
 * GET /api/analytics/insights
 */
export const getInsights = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    // Récupérer les credentials Shopify
    const credentials = await authService.getShopifyCredentials(req.user.uid);

    let stats;

    if (!credentials) {
      // Utiliser des données mock
      stats = {
        totalSales: { amount: 45230, currency: 'USD' },
        uniqueVisitors: 1234,
        orders: 89,
        conversionRate: 7.21,
      };
    } else {
      stats = await shopifyService.calculateStats(
        credentials.shopDomain,
        credentials.accessToken,
      );
    }

    // Générer des insights IA
    const insights = await aiService.generateInsights(stats, {
      timeframe: (req.query.timeframe as string) || '30d',
    });

    res.status(200).json({
      success: true,
      data: insights.insights,
    });
  } catch (error) {
    logger.error('Failed to generate insights:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to generate AI insights',
    });
  }
};

/**
 * Récupère les tendances de ventes
 * GET /api/analytics/sales-trend
 */
export const getSalesTrend = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    // TODO: Implémenter la récupération des données historiques depuis Shopify
    // Pour l'instant, retourner des données mock

    const mockData = Array.from({ length: 30 }, (_, i) => ({
      date: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0],
      sales: Math.floor(Math.random() * 5000) + 1000,
      orders: Math.floor(Math.random() * 50) + 10,
    }));

    res.status(200).json({
      success: true,
      data: mockData,
    });
  } catch (error) {
    logger.error('Failed to get sales trend:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve sales trend',
    });
  }
};

/**
 * Récupère les prévisions de ventes IA
 * GET /api/analytics/forecast
 */
export const getSalesForecast = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const days = parseInt(req.query.days as string) || 7;

    // Générer des données historiques mock
    const historicalData = Array.from({ length: 30 }, (_, i) => ({
      date: new Date(Date.now() - (29 - i) * 24 * 60 * 60 * 1000)
        .toISOString()
        .split('T')[0],
      sales: Math.floor(Math.random() * 5000) + 1000,
    }));

    // Générer des prévisions avec l'IA
    const forecast = await aiService.generateSalesForecast(
      historicalData,
      days,
    );

    res.status(200).json({
      success: true,
      data: forecast,
    });
  } catch (error) {
    logger.error('Failed to generate forecast:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to generate sales forecast',
    });
  }
};

/**
 * Analyse des tendances produits avec IA
 * GET /api/analytics/product-trends
 */
export const getProductTrends = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const credentials = await authService.getShopifyCredentials(req.user.uid);

    let products;

    if (!credentials) {
      // Données mock
      products = [
        { name: 'Product A', sales: 15000, quantity: 120 },
        { name: 'Product B', sales: 12000, quantity: 95 },
        { name: 'Product C', sales: 8500, quantity: 78 },
      ];
    } else {
      products = await shopifyService.getTopProducts(
        credentials.shopDomain,
        credentials.accessToken,
        20,
      );
    }

    // Analyser les tendances avec l'IA
    const analysis = await aiService.analyzeProductTrends(
      products.map((p: any) => ({
        name: p.name,
        sales: p.revenue || p.sales,
        quantity: p.quantity,
      })),
    );

    res.status(200).json({
      success: true,
      data: analysis,
    });
  } catch (error) {
    logger.error('Failed to analyze product trends:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to analyze product trends',
    });
  }
};

/**
 * Dashboard complet avec toutes les données
 * GET /api/analytics/dashboard
 */
export const getDashboard = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const credentials = await authService.getShopifyCredentials(req.user.uid);

    let stats, topProducts;

    if (!credentials) {
      // Données mock
      stats = {
        totalSales: { amount: 45230, currency: 'USD' },
        uniqueVisitors: 1234,
        orders: 89,
        conversionRate: 7.21,
      };

      topProducts = [
        { name: 'Product A', revenue: 15000, quantity: 120 },
        { name: 'Product B', revenue: 12000, quantity: 95 },
        { name: 'Product C', revenue: 8500, quantity: 78 },
      ];
    } else {
      [stats, topProducts] = await Promise.all([
        shopifyService.calculateStats(
          credentials.shopDomain,
          credentials.accessToken,
        ),
        shopifyService.getTopProducts(
          credentials.shopDomain,
          credentials.accessToken,
          10,
        ),
      ]);
    }

    // Générer des insights IA
    const insights = await aiService.generateInsights(stats);

    res.status(200).json({
      success: true,
      data: {
        stats,
        topProducts,
        insights: insights.insights,
        connectedToShopify: !!credentials,
      },
    });
  } catch (error) {
    logger.error('Failed to get dashboard data:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve dashboard data',
    });
  }
};

export default {
  getStats,
  getInsights,
  getSalesTrend,
  getSalesForecast,
  getProductTrends,
  getDashboard,
};
