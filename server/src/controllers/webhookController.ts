import { Request, Response } from 'express';
import * as stripeService from '../services/stripeService';
import logger from '../utils/logger';

/**
 * Contrôleur Webhooks - Gestion des webhooks Stripe
 */

/**
 * Gère les webhooks Stripe
 * POST /api/webhooks/stripe
 */
export const handleStripeWebhook = async (req: Request, res: Response) => {
  try {
    const signature = req.headers['stripe-signature'];

    if (!signature || typeof signature !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Missing Stripe signature',
      });
    }

    // Construire l'événement à partir du payload et de la signature
    const event = stripeService.constructWebhookEvent(
      req.body,
      signature,
    );

    logger.info(`Received Stripe webhook: ${event.type}`);

    // Traiter l'événement
    await stripeService.handleWebhookEvent(event);

    // Répondre immédiatement à Stripe
    res.status(200).json({ received: true });
  } catch (error) {
    logger.error('Webhook processing failed:', error);

    res.status(400).json({
      success: false,
      error: 'Webhook processing failed',
    });
  }
};

export default {
  handleStripeWebhook,
};
