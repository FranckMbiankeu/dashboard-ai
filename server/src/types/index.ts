import { Request } from 'express';

// ==================== User Types ====================
export interface IUser {
  uid: string;
  email: string;
  displayName?: string;
  shopifyShopDomain?: string;
  shopifyAccessToken?: string;
  subscriptionTier: 'free' | 'basic' | 'pro';
  subscriptionStatus: 'active' | 'canceled' | 'past_due';
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserCreate {
  email: string;
  password: string;
  displayName?: string;
}

export interface IUserLogin {
  email: string;
  password: string;
}

// ==================== Auth Types ====================
export interface ITokenPayload {
  uid: string;
  email: string;
  type: 'access' | 'refresh';
}

export interface IAuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthRequest extends Request {
  user?: ITokenPayload;
}

// ==================== Shopify Types ====================
export interface IShopifyOrder {
  id: string;
  total_price: string;
  currency: string;
  created_at: string;
  customer?: {
    id: string;
    email: string;
  };
}

export interface IShopifyStats {
  totalSales: {
    amount: number;
    currency: string;
  };
  uniqueVisitors: number;
  orders: number;
  conversionRate: number;
}

export interface IShopifyOAuthQuery {
  code: string;
  hmac: string;
  shop: string;
  state: string;
  timestamp: string;
}

// ==================== Analytics Types ====================
export interface ISalesData {
  date: string;
  sales: number;
  orders: number;
}

export interface IProductData {
  name: string;
  sales: number;
  quantity: number;
}

export interface IAnalytics {
  salesTrend: ISalesData[];
  topProducts: IProductData[];
  revenue: {
    total: number;
    growth: number;
  };
  customers: {
    total: number;
    new: number;
  };
}

// ==================== AI Types ====================
export interface IAIInsight {
  type: 'opportunity' | 'warning' | 'recommendation';
  title: string;
  description: string;
  confidence: number;
  actionable: boolean;
}

export interface IAIInsightsResponse {
  insights: string[];
  generatedAt: Date;
}

// ==================== Stripe Types ====================
export interface ISubscriptionCreate {
  priceId: string;
  userId: string;
}

export interface ISubscriptionUpdate {
  subscriptionId: string;
  priceId?: string;
  cancel?: boolean;
}

// ==================== API Response Types ====================
export interface IApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface IApiError {
  statusCode: number;
  message: string;
  errors?: any[];
}

// ==================== Validation Types ====================
export interface IValidationError {
  field: string;
  message: string;
}

// ==================== Configuration Types ====================
export interface IConfig {
  port: number;
  nodeEnv: string;
  frontendUrl: string;
  jwtSecret: string;
  jwtRefreshSecret: string;
  jwtExpiresIn: string;
  jwtRefreshExpiresIn: string;
  encryptionKey: string;
  firebase: {
    projectId: string;
    privateKey: string;
    clientEmail: string;
    databaseURL: string;
  };
  openai: {
    apiKey: string;
  };
  shopify: {
    apiKey: string;
    apiSecret: string;
    scopes: string;
    redirectUri: string;
  };
  stripe: {
    secretKey: string;
    webhookSecret: string;
    priceIdBasic: string;
    priceIdPro: string;
  };
  rateLimit: {
    windowMs: number;
    maxRequests: number;
  };
  cors: {
    origins: string[];
  };
  sentry?: {
    dsn: string;
  };
}
