import { Router } from 'express';
import * as subscriptionController from '../controllers/subscriptionController';
import { authenticateToken } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  subscriptionCreateSchema,
  subscriptionUpdateSchema,
} from '../models/schemas';

const router = Router();

/**
 * Routes Subscriptions - Gestion des abonnements Stripe
 * Toutes les routes nécessitent une authentification
 */

// @route   GET /api/subscriptions/plans
// @desc    Récupère les plans disponibles
// @access  Public
router.get('/plans', subscriptionController.getPlans);

// @route   POST /api/subscriptions/create-checkout
// @desc    Crée une session de checkout Stripe
// @access  Private
router.post(
  '/create-checkout',
  authenticateToken,
  validateBody(subscriptionCreateSchema),
  subscriptionController.createCheckout,
);

// @route   POST /api/subscriptions/create-portal
// @desc    Crée un portail client Stripe
// @access  Private
router.post(
  '/create-portal',
  authenticateToken,
  subscriptionController.createPortal,
);

// @route   GET /api/subscriptions/current
// @desc    Récupère l'abonnement actuel
// @access  Private
router.get(
  '/current',
  authenticateToken,
  subscriptionController.getCurrentSubscription,
);

// @route   POST /api/subscriptions/cancel
// @desc    Annule un abonnement
// @access  Private
router.post(
  '/cancel',
  authenticateToken,
  subscriptionController.cancelSubscription,
);

// @route   POST /api/subscriptions/update
// @desc    Met à jour un abonnement (changement de plan)
// @access  Private
router.post(
  '/update',
  authenticateToken,
  validateBody(subscriptionUpdateSchema),
  subscriptionController.updateSubscription,
);

export default router;
