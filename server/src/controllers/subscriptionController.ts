import { Response } from 'express';
import { AuthRequest } from '../types';
import * as stripeService from '../services/stripeService';
import * as authService from '../services/authService';
import config from '../config';
import logger from '../utils/logger';

/**
 * Contrôleur Subscriptions - Gestion des abonnements via Stripe
 */

/**
 * Crée une session de checkout Stripe
 * POST /api/subscriptions/create-checkout
 */
export const createCheckout = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const { priceId } = req.body;

    if (!priceId) {
      return res.status(400).json({
        success: false,
        error: 'Price ID is required',
      });
    }

    // Valider que le price ID est valide
    const validPriceIds = [
      config.stripe.priceIdBasic,
      config.stripe.priceIdPro,
    ];

    if (!validPriceIds.includes(priceId)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid price ID',
      });
    }

    const user = await authService.getUserById(req.user.uid);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    const successUrl = `${config.frontendUrl}/dashboard?checkout=success`;
    const cancelUrl = `${config.frontendUrl}/dashboard?checkout=cancel`;

    const session = await stripeService.createCheckoutSession(
      req.user.uid,
      user.email,
      priceId,
      successUrl,
      cancelUrl,
    );

    res.status(200).json({
      success: true,
      data: {
        sessionId: session.id,
        url: session.url,
      },
    });
  } catch (error) {
    logger.error('Failed to create checkout session:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to create checkout session',
    });
  }
};

/**
 * Crée un portail client Stripe
 * POST /api/subscriptions/create-portal
 */
export const createPortal = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const user = await authService.getUserById(req.user.uid);

    if (!user || !user.stripeCustomerId) {
      return res.status(404).json({
        success: false,
        error: 'No active subscription found',
      });
    }

    const returnUrl = `${config.frontendUrl}/dashboard`;

    const session = await stripeService.createCustomerPortal(
      user.stripeCustomerId,
      returnUrl,
    );

    res.status(200).json({
      success: true,
      data: {
        url: session.url,
      },
    });
  } catch (error) {
    logger.error('Failed to create portal session:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to create customer portal',
    });
  }
};

/**
 * Récupère les informations d'abonnement
 * GET /api/subscriptions/current
 */
export const getCurrentSubscription = async (
  req: AuthRequest,
  res: Response,
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const user = await authService.getUserById(req.user.uid);

    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    let subscription = null;

    if (user.stripeSubscriptionId) {
      subscription = await stripeService.getSubscription(
        user.stripeSubscriptionId,
      );
    }

    res.status(200).json({
      success: true,
      data: {
        tier: user.subscriptionTier,
        status: user.subscriptionStatus,
        subscription: subscription || null,
      },
    });
  } catch (error) {
    logger.error('Failed to get subscription:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve subscription',
    });
  }
};

/**
 * Annule un abonnement
 * POST /api/subscriptions/cancel
 */
export const cancelSubscription = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const user = await authService.getUserById(req.user.uid);

    if (!user || !user.stripeSubscriptionId) {
      return res.status(404).json({
        success: false,
        error: 'No active subscription found',
      });
    }

    const { immediately } = req.body;

    await stripeService.cancelSubscription(
      user.stripeSubscriptionId,
      immediately || false,
    );

    res.status(200).json({
      success: true,
      message: immediately
        ? 'Subscription cancelled immediately'
        : 'Subscription will be cancelled at the end of the billing period',
    });
  } catch (error) {
    logger.error('Failed to cancel subscription:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to cancel subscription',
    });
  }
};

/**
 * Met à jour un abonnement (changement de plan)
 * POST /api/subscriptions/update
 */
export const updateSubscription = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const { priceId } = req.body;

    if (!priceId) {
      return res.status(400).json({
        success: false,
        error: 'Price ID is required',
      });
    }

    const user = await authService.getUserById(req.user.uid);

    if (!user || !user.stripeSubscriptionId) {
      return res.status(404).json({
        success: false,
        error: 'No active subscription found',
      });
    }

    await stripeService.updateSubscription(user.stripeSubscriptionId, priceId);

    res.status(200).json({
      success: true,
      message: 'Subscription updated successfully',
    });
  } catch (error) {
    logger.error('Failed to update subscription:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to update subscription',
    });
  }
};

/**
 * Récupère les plans disponibles
 * GET /api/subscriptions/plans
 */
export const getPlans = async (req: AuthRequest, res: Response) => {
  try {
    const plans = [
      {
        id: 'free',
        name: 'Free',
        price: 0,
        currency: 'USD',
        features: [
          '1 boutique',
          'Rapports hebdomadaires',
          'Insights IA basiques',
          'Support communautaire',
        ],
        priceId: null,
      },
      {
        id: 'basic',
        name: 'Basic',
        price: 29,
        currency: 'USD',
        interval: 'month',
        features: [
          '3 boutiques',
          'Rapports quotidiens',
          'Insights IA avancés',
          'Prévisions de ventes',
          'Support email',
        ],
        priceId: config.stripe.priceIdBasic,
      },
      {
        id: 'pro',
        name: 'Pro',
        price: 99,
        currency: 'USD',
        interval: 'month',
        features: [
          'Boutiques illimitées',
          'Rapports en temps réel',
          'Insights IA premium',
          'Prévisions avancées',
          'Analyse de tendances',
          'Support prioritaire',
          'API access',
        ],
        priceId: config.stripe.priceIdPro,
      },
    ];

    res.status(200).json({
      success: true,
      data: plans,
    });
  } catch (error) {
    logger.error('Failed to get plans:', error);

    res.status(500).json({
      success: false,
      error: 'Failed to retrieve plans',
    });
  }
};

export default {
  createCheckout,
  createPortal,
  getCurrentSubscription,
  cancelSubscription,
  updateSubscription,
  getPlans,
};
