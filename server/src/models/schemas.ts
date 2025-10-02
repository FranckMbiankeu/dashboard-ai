import { z } from 'zod';

/**
 * Schémas de validation Zod pour toutes les données entrantes
 * Fournit une validation stricte et type-safe
 */

// ==================== Auth Schemas ====================

export const registerSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
  displayName: z.string().min(2, 'Display name must be at least 2 characters').optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required'),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

// ==================== Shopify Schemas ====================

export const shopifyCallbackSchema = z.object({
  code: z.string(),
  hmac: z.string(),
  shop: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9-]*\.myshopify\.com$/, 'Invalid shop domain'),
  state: z.string(),
  timestamp: z.string(),
});

export const shopifyOAuthSchema = z.object({
  shop: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9-]*\.myshopify\.com$/, 'Invalid shop domain'),
});

// ==================== Analytics Schemas ====================

export const analyticsQuerySchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)').optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date format (YYYY-MM-DD)').optional(),
  metric: z.enum(['sales', 'orders', 'customers', 'products']).optional(),
});

export const insightsQuerySchema = z.object({
  timeframe: z.enum(['7d', '30d', '90d', '1y']).optional(),
  focus: z.enum(['sales', 'marketing', 'inventory', 'all']).optional(),
});

// ==================== Subscription Schemas ====================

export const subscriptionCreateSchema = z.object({
  priceId: z.string().min(1, 'Price ID is required'),
  paymentMethodId: z.string().optional(),
});

export const subscriptionUpdateSchema = z.object({
  priceId: z.string().optional(),
  cancel: z.boolean().optional(),
});

// ==================== User Update Schema ====================

export const updateUserSchema = z.object({
  displayName: z.string().min(2, 'Display name must be at least 2 characters').optional(),
  email: z.string().email('Invalid email format').optional(),
});

// ==================== Stripe Webhook Schema ====================

export const stripeWebhookSchema = z.object({
  id: z.string(),
  type: z.string(),
  data: z.object({
    object: z.any(),
  }),
});

// ==================== Common Schemas ====================

export const idParamSchema = z.object({
  id: z.string().uuid('Invalid ID format').or(z.string().min(1)),
});

export const paginationSchema = z.object({
  page: z.string().regex(/^\d+$/).transform(Number).optional(),
  limit: z.string().regex(/^\d+$/).transform(Number).optional(),
  sortBy: z.string().optional(),
  order: z.enum(['asc', 'desc']).optional(),
});

// ==================== Export Types ====================

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type ShopifyCallbackInput = z.infer<typeof shopifyCallbackSchema>;
export type ShopifyOAuthInput = z.infer<typeof shopifyOAuthSchema>;
export type AnalyticsQueryInput = z.infer<typeof analyticsQuerySchema>;
export type InsightsQueryInput = z.infer<typeof insightsQuerySchema>;
export type SubscriptionCreateInput = z.infer<typeof subscriptionCreateSchema>;
export type SubscriptionUpdateInput = z.infer<typeof subscriptionUpdateSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type IdParamInput = z.infer<typeof idParamSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;
