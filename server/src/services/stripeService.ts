import Stripe from 'stripe';
import config from '../config';
import { IUser } from '../types';
import logger from '../utils/logger';
import { getFirestore } from '../config/firebase';

/**
 * Service Stripe pour la gestion sécurisée des paiements et abonnements
 */

let stripeClient: Stripe | null = null;
const db = getFirestore();

/**
 * Initialise le client Stripe
 */
const getStripeClient = (): Stripe => {
  if (!stripeClient) {
    if (!config.stripe.secretKey) {
      throw new Error('Stripe secret key is not configured');
    }

    stripeClient = new Stripe(config.stripe.secretKey, {
      apiVersion: '2024-12-18.acacia',
      typescript: true,
    });
  }

  return stripeClient;
};

/**
 * Crée ou récupère un client Stripe
 */
export const getOrCreateCustomer = async (
  userId: string,
  email: string,
): Promise<Stripe.Customer> => {
  try {
    const stripe = getStripeClient();

    // Vérifier si l'utilisateur a déjà un customer Stripe
    const userDoc = await db.collection('users').doc(userId).get();
    const userData = userDoc.data() as IUser;

    if (userData.stripeCustomerId) {
      // Récupérer le customer existant
      const customer = await stripe.customers.retrieve(
        userData.stripeCustomerId,
      );

      if (!customer.deleted) {
        return customer as Stripe.Customer;
      }
    }

    // Créer un nouveau customer
    const customer = await stripe.customers.create({
      email,
      metadata: {
        userId,
      },
    });

    // Sauvegarder le customer ID dans Firestore
    await db.collection('users').doc(userId).update({
      stripeCustomerId: customer.id,
      updatedAt: new Date(),
    });

    logger.info(`Created Stripe customer for user: ${userId}`);

    return customer;
  } catch (error) {
    logger.error('Failed to get or create Stripe customer:', error);
    throw error;
  }
};

/**
 * Crée une session de checkout Stripe
 */
export const createCheckoutSession = async (
  userId: string,
  email: string,
  priceId: string,
  successUrl: string,
  cancelUrl: string,
): Promise<Stripe.Checkout.Session> => {
  try {
    const stripe = getStripeClient();
    const customer = await getOrCreateCustomer(userId, email);

    const session = await stripe.checkout.sessions.create({
      customer: customer.id,
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      mode: 'subscription',
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        userId,
      },
      subscription_data: {
        metadata: {
          userId,
        },
      },
    });

    logger.info(`Created checkout session for user: ${userId}`);

    return session;
  } catch (error) {
    logger.error('Failed to create checkout session:', error);
    throw error;
  }
};

/**
 * Crée un portail client pour gérer l'abonnement
 */
export const createCustomerPortal = async (
  customerId: string,
  returnUrl: string,
): Promise<Stripe.BillingPortal.Session> => {
  try {
    const stripe = getStripeClient();

    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });

    return session;
  } catch (error) {
    logger.error('Failed to create customer portal:', error);
    throw error;
  }
};

/**
 * Récupère les informations d'abonnement d'un utilisateur
 */
export const getSubscription = async (
  subscriptionId: string,
): Promise<Stripe.Subscription | null> => {
  try {
    const stripe = getStripeClient();
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    return subscription;
  } catch (error) {
    logger.error('Failed to retrieve subscription:', error);
    return null;
  }
};

/**
 * Annule un abonnement
 */
export const cancelSubscription = async (
  subscriptionId: string,
  immediately: boolean = false,
): Promise<Stripe.Subscription> => {
  try {
    const stripe = getStripeClient();

    const subscription = immediately
      ? await stripe.subscriptions.cancel(subscriptionId)
      : await stripe.subscriptions.update(subscriptionId, {
          cancel_at_period_end: true,
        });

    logger.info(`Subscription ${subscriptionId} cancelled`);

    return subscription;
  } catch (error) {
    logger.error('Failed to cancel subscription:', error);
    throw error;
  }
};

/**
 * Met à jour un abonnement (changement de plan)
 */
export const updateSubscription = async (
  subscriptionId: string,
  newPriceId: string,
): Promise<Stripe.Subscription> => {
  try {
    const stripe = getStripeClient();

    // Récupérer l'abonnement actuel
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);

    // Mettre à jour avec le nouveau prix
    const updatedSubscription = await stripe.subscriptions.update(
      subscriptionId,
      {
        items: [
          {
            id: subscription.items.data[0].id,
            price: newPriceId,
          },
        ],
        proration_behavior: 'always_invoice',
      },
    );

    logger.info(`Subscription ${subscriptionId} updated to ${newPriceId}`);

    return updatedSubscription;
  } catch (error) {
    logger.error('Failed to update subscription:', error);
    throw error;
  }
};

/**
 * Gère les webhooks Stripe de manière sécurisée
 */
export const constructWebhookEvent = (
  payload: string | Buffer,
  signature: string,
): Stripe.Event => {
  try {
    const stripe = getStripeClient();

    if (!config.stripe.webhookSecret) {
      throw new Error('Stripe webhook secret is not configured');
    }

    const event = stripe.webhooks.constructEvent(
      payload,
      signature,
      config.stripe.webhookSecret,
    );

    return event;
  } catch (error) {
    logger.error('Webhook signature verification failed:', error);
    throw error;
  }
};

/**
 * Traite les événements webhook Stripe
 */
export const handleWebhookEvent = async (
  event: Stripe.Event,
): Promise<void> => {
  try {
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutCompleted(
          event.data.object as Stripe.Checkout.Session,
        );
        break;

      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(
          event.data.object as Stripe.Subscription,
        );
        break;

      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(
          event.data.object as Stripe.Subscription,
        );
        break;

      case 'invoice.payment_failed':
        await handlePaymentFailed(event.data.object as Stripe.Invoice);
        break;

      case 'invoice.payment_succeeded':
        await handlePaymentSucceeded(event.data.object as Stripe.Invoice);
        break;

      default:
        logger.info(`Unhandled webhook event type: ${event.type}`);
    }
  } catch (error) {
    logger.error('Error handling webhook event:', error);
    throw error;
  }
};

/**
 * Gère la complétion d'un checkout
 */
const handleCheckoutCompleted = async (
  session: Stripe.Checkout.Session,
): Promise<void> => {
  const userId = session.metadata?.userId;

  if (!userId) {
    logger.warn('No userId in checkout session metadata');
    return;
  }

  await db.collection('users').doc(userId).update({
    stripeCustomerId: session.customer as string,
    stripeSubscriptionId: session.subscription as string,
    subscriptionStatus: 'active',
    updatedAt: new Date(),
  });

  logger.info(`Checkout completed for user: ${userId}`);
};

/**
 * Gère la mise à jour d'un abonnement
 */
const handleSubscriptionUpdated = async (
  subscription: Stripe.Subscription,
): Promise<void> => {
  const userId = subscription.metadata?.userId;

  if (!userId) {
    logger.warn('No userId in subscription metadata');
    return;
  }

  // Déterminer le tier basé sur le price ID
  let tier: 'free' | 'basic' | 'pro' = 'free';
  const priceId = subscription.items.data[0]?.price.id;

  if (priceId === config.stripe.priceIdBasic) {
    tier = 'basic';
  } else if (priceId === config.stripe.priceIdPro) {
    tier = 'pro';
  }

  await db.collection('users').doc(userId).update({
    subscriptionTier: tier,
    subscriptionStatus: subscription.status,
    stripeSubscriptionId: subscription.id,
    updatedAt: new Date(),
  });

  logger.info(`Subscription updated for user: ${userId} - Tier: ${tier}`);
};

/**
 * Gère la suppression d'un abonnement
 */
const handleSubscriptionDeleted = async (
  subscription: Stripe.Subscription,
): Promise<void> => {
  const userId = subscription.metadata?.userId;

  if (!userId) {
    logger.warn('No userId in subscription metadata');
    return;
  }

  await db.collection('users').doc(userId).update({
    subscriptionTier: 'free',
    subscriptionStatus: 'canceled',
    updatedAt: new Date(),
  });

  logger.info(`Subscription deleted for user: ${userId}`);
};

/**
 * Gère les échecs de paiement
 */
const handlePaymentFailed = async (invoice: Stripe.Invoice): Promise<void> => {
  const customerId = invoice.customer as string;

  // Récupérer l'utilisateur via le customer ID
  const usersSnapshot = await db
    .collection('users')
    .where('stripeCustomerId', '==', customerId)
    .limit(1)
    .get();

  if (usersSnapshot.empty) {
    logger.warn(`No user found for customer: ${customerId}`);
    return;
  }

  const userId = usersSnapshot.docs[0].id;

  await db.collection('users').doc(userId).update({
    subscriptionStatus: 'past_due',
    updatedAt: new Date(),
  });

  logger.warn(`Payment failed for user: ${userId}`);
};

/**
 * Gère les paiements réussis
 */
const handlePaymentSucceeded = async (
  invoice: Stripe.Invoice,
): Promise<void> => {
  logger.info(`Payment succeeded for invoice: ${invoice.id}`);
};

export default {
  getOrCreateCustomer,
  createCheckoutSession,
  createCustomerPortal,
  getSubscription,
  cancelSubscription,
  updateSubscription,
  constructWebhookEvent,
  handleWebhookEvent,
};
