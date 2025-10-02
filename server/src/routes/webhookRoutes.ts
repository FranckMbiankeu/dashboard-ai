import { Router } from 'express';
import express from 'express';
import * as webhookController from '../controllers/webhookController';

const router = Router();

/**
 * Routes Webhooks
 * Note: Les webhooks Stripe nécessitent le raw body pour la vérification de signature
 */

// @route   POST /api/webhooks/stripe
// @desc    Gère les webhooks Stripe
// @access  Public (vérifié via signature)
router.post(
  '/stripe',
  express.raw({ type: 'application/json' }),
  webhookController.handleStripeWebhook,
);

export default router;
