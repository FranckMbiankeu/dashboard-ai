import crypto from 'crypto';
import axios from 'axios';
import config from '../config';
import { IShopifyStats, IShopifyOrder } from '../types';
import { verifyHmacSignature } from '../utils/encryption';
import logger from '../utils/logger';

/**
 * Service Shopify avec OAuth 2.0 sécurisé et intégration API
 */

/**
 * Génère l'URL d'autorisation Shopify OAuth
 */
export const getAuthorizationUrl = (shop: string, state: string): string => {
  const { apiKey, scopes, redirectUri } = config.shopify;

  if (!apiKey || !scopes || !redirectUri) {
    throw new Error('Shopify OAuth configuration is incomplete');
  }

  const params = new URLSearchParams({
    client_id: apiKey,
    scope: scopes,
    redirect_uri: redirectUri,
    state,
    grant_options: ['per-user'],
  });

  return `https://${shop}/admin/oauth/authorize?${params.toString()}`;
};

/**
 * Vérifie la signature HMAC de Shopify
 */
export const verifyShopifyHmac = (query: Record<string, string>): boolean => {
  const { hmac, ...params } = query;

  if (!hmac) {
    throw new Error('HMAC signature is missing');
  }

  // Trier les paramètres et créer la chaîne de requête
  const sortedParams = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');

  // Créer la signature HMAC avec le secret Shopify
  const calculatedHmac = crypto
    .createHmac('sha256', config.shopify.apiSecret)
    .update(sortedParams)
    .digest('hex');

  // Comparer les signatures de manière sécurisée
  return crypto.timingSafeEqual(
    Buffer.from(hmac, 'hex'),
    Buffer.from(calculatedHmac, 'hex'),
  );
};

/**
 * Échange le code d'autorisation contre un access token
 */
export const exchangeCodeForToken = async (
  shop: string,
  code: string,
): Promise<string> => {
  try {
    const response = await axios.post(
      `https://${shop}/admin/oauth/access_token`,
      {
        client_id: config.shopify.apiKey,
        client_secret: config.shopify.apiSecret,
        code,
      },
    );

    if (!response.data.access_token) {
      throw new Error('No access token received from Shopify');
    }

    logger.info(`Access token obtained for shop: ${shop}`);

    return response.data.access_token;
  } catch (error) {
    logger.error('Failed to exchange code for token:', error);
    throw new Error('Failed to obtain Shopify access token');
  }
};

/**
 * Récupère les commandes depuis Shopify
 */
export const getOrders = async (
  shop: string,
  accessToken: string,
  options: { status?: string; limit?: number } = {},
): Promise<IShopifyOrder[]> => {
  try {
    const { status = 'any', limit = 250 } = options;

    const response = await axios.get(
      `https://${shop}/admin/api/2024-04/orders.json`,
      {
        headers: {
          'X-Shopify-Access-Token': accessToken,
          'Content-Type': 'application/json',
        },
        params: {
          status,
          limit,
        },
      },
    );

    return response.data.orders || [];
  } catch (error) {
    logger.error('Failed to fetch orders from Shopify:', error);
    throw new Error('Failed to fetch orders from Shopify');
  }
};

/**
 * Calcule les statistiques depuis les données Shopify
 */
export const calculateStats = async (
  shop: string,
  accessToken: string,
): Promise<IShopifyStats> => {
  try {
    const orders = await getOrders(shop, accessToken);

    if (orders.length === 0) {
      return {
        totalSales: { amount: 0, currency: 'USD' },
        uniqueVisitors: 0,
        orders: 0,
        conversionRate: 0,
      };
    }

    // Calculer le total des ventes
    const totalSales = orders.reduce(
      (acc, order) => acc + parseFloat(order.total_price || '0'),
      0,
    );

    // Compter les clients uniques
    const uniqueCustomers = new Set(
      orders.filter((o) => o.customer?.id).map((o) => o.customer!.id),
    ).size;

    // Calculer les métriques
    const currency = orders[0]?.currency || 'USD';
    const orderCount = orders.length;

    // Note: Les visiteurs uniques ne sont pas disponibles via l'API Orders
    // Utiliser l'API Analytics pour des données plus précises
    const uniqueVisitors = Math.max(uniqueCustomers * 10, 1000); // Estimation

    const conversionRate =
      uniqueVisitors > 0 ? (orderCount / uniqueVisitors) * 100 : 0;

    return {
      totalSales: {
        amount: Math.round(totalSales),
        currency,
      },
      uniqueVisitors,
      orders: orderCount,
      conversionRate: parseFloat(conversionRate.toFixed(2)),
    };
  } catch (error) {
    logger.error('Failed to calculate stats:', error);
    throw error;
  }
};

/**
 * Récupère les produits les plus vendus
 */
export const getTopProducts = async (
  shop: string,
  accessToken: string,
  limit: number = 10,
): Promise<any[]> => {
  try {
    const orders = await getOrders(shop, accessToken, { limit: 250 });

    // Agréger les produits vendus
    const productSales: Record<
      string,
      { name: string; quantity: number; revenue: number }
    > = {};

    orders.forEach((order) => {
      if (order.line_items) {
        order.line_items.forEach((item: any) => {
          const productId = item.product_id || item.name;

          if (!productSales[productId]) {
            productSales[productId] = {
              name: item.name || 'Unknown Product',
              quantity: 0,
              revenue: 0,
            };
          }

          productSales[productId].quantity += item.quantity || 0;
          productSales[productId].revenue +=
            parseFloat(item.price || '0') * (item.quantity || 0);
        });
      }
    });

    // Trier par revenue et limiter
    return Object.entries(productSales)
      .map(([id, data]) => ({
        id,
        ...data,
      }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, limit);
  } catch (error) {
    logger.error('Failed to get top products:', error);
    throw error;
  }
};

/**
 * Vérifie si un shop domain est valide
 */
export const validateShopDomain = (shop: string): boolean => {
  const shopRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]*\.myshopify\.com$/;
  return shopRegex.test(shop);
};

/**
 * Génère un state token sécurisé pour OAuth
 */
export const generateStateToken = (): string => {
  return crypto.randomBytes(32).toString('hex');
};

export default {
  getAuthorizationUrl,
  verifyShopifyHmac,
  exchangeCodeForToken,
  getOrders,
  calculateStats,
  getTopProducts,
  validateShopDomain,
  generateStateToken,
};
