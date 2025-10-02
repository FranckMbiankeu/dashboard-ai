import OpenAI from 'openai';
import config from '../config';
import { IShopifyStats, IAIInsightsResponse } from '../types';
import logger from '../utils/logger';

/**
 * Service d'IA utilisant OpenAI pour générer des insights intelligents
 */

let openaiClient: OpenAI | null = null;

/**
 * Initialise le client OpenAI
 */
const getOpenAIClient = (): OpenAI => {
  if (!openaiClient) {
    if (!config.openai.apiKey) {
      throw new Error('OpenAI API key is not configured');
    }

    openaiClient = new OpenAI({
      apiKey: config.openai.apiKey,
    });
  }

  return openaiClient;
};

/**
 * Génère des insights intelligents basés sur les statistiques e-commerce
 */
export const generateInsights = async (
  stats: IShopifyStats,
  additionalContext?: {
    previousStats?: IShopifyStats;
    timeframe?: string;
  },
): Promise<IAIInsightsResponse> => {
  try {
    const client = getOpenAIClient();

    // Préparer le contexte pour l'IA
    const statsString = JSON.stringify(stats, null, 2);
    const previousStatsString = additionalContext?.previousStats
      ? JSON.stringify(additionalContext.previousStats, null, 2)
      : 'Non disponible';

    const systemPrompt = `Tu es un expert en e-commerce et analytics.
Ta mission est d'analyser les données de vente et de fournir des insights actionnables et pertinents.
Les insights doivent être:
1. Spécifiques et basés sur les données
2. Actionnables (donner des recommandations concrètes)
3. Concis (1-2 phrases maximum par insight)
4. Variés (couvrir différents aspects: ventes, marketing, opérations, clients)

Réponds UNIQUEMENT avec un objet JSON contenant une clé "insights" qui est un tableau de 3 à 5 strings.
Format exact attendu: { "insights": ["Insight 1", "Insight 2", "Insight 3"] }`;

    const userPrompt = `Voici les dernières statistiques e-commerce de ma boutique:

**Statistiques actuelles:**
${statsString}

${additionalContext?.previousStats ? `**Statistiques précédentes:**\n${previousStatsString}` : ''}

${additionalContext?.timeframe ? `**Période analysée:** ${additionalContext.timeframe}` : ''}

Analyse ces données et fournis 3 à 5 insights actionnables pour améliorer les performances de la boutique.`;

    // Appeler OpenAI avec le mode JSON
    const completion = await client.chat.completions.create({
      model: 'gpt-4o-mini', // Modèle plus économique et rapide
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
      max_tokens: 500,
    });

    const content = completion.choices[0].message.content;

    if (!content) {
      throw new Error('No content received from OpenAI');
    }

    // Parser la réponse JSON
    const insightsObject = JSON.parse(content);
    const insightsArray = insightsObject.insights || [];

    if (!Array.isArray(insightsArray) || insightsArray.length === 0) {
      throw new Error('Invalid insights format received from AI');
    }

    logger.info(`Generated ${insightsArray.length} AI insights`);

    return {
      insights: insightsArray,
      generatedAt: new Date(),
    };
  } catch (error) {
    logger.error('Failed to generate AI insights:', error);

    // Fallback vers des insights génériques en cas d'erreur
    return {
      insights: [
        `Vos ventes totales s'élèvent à ${stats.totalSales.currency}${stats.totalSales.amount.toLocaleString()}. Analysez vos pics de ventes pour optimiser votre stratégie.`,
        `Votre taux de conversion est de ${stats.conversionRate}%. La moyenne e-commerce est de 2-3%. ${stats.conversionRate < 2 ? 'Optimisez votre funnel de conversion.' : 'Bon travail!'}`,
        `Vous avez ${stats.orders} commandes. Mettez en place des campagnes de rétention pour augmenter la valeur vie client.`,
      ],
      generatedAt: new Date(),
    };
  }
};

/**
 * Génère des prédictions de ventes basées sur l'historique
 */
export const generateSalesForecast = async (
  historicalData: { date: string; sales: number }[],
  daysToForecast: number = 7,
): Promise<{ date: string; predictedSales: number; confidence: number }[]> => {
  try {
    const client = getOpenAIClient();

    const dataString = JSON.stringify(historicalData);

    const systemPrompt = `Tu es un expert en prévisions de ventes et analytics.
Analyse les données historiques et génère des prévisions réalistes.
Réponds UNIQUEMENT avec un objet JSON: { "forecast": [{"date": "YYYY-MM-DD", "predictedSales": number, "confidence": number}] }`;

    const userPrompt = `Voici l'historique des ventes des derniers jours:
${dataString}

Génère des prévisions de ventes pour les ${daysToForecast} prochains jours.
La confiance doit être un nombre entre 0 et 1.`;

    const completion = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.5,
      max_tokens: 800,
    });

    const content = completion.choices[0].message.content;

    if (!content) {
      throw new Error('No forecast received from OpenAI');
    }

    const forecastObject = JSON.parse(content);
    return forecastObject.forecast || [];
  } catch (error) {
    logger.error('Failed to generate sales forecast:', error);
    throw error;
  }
};

/**
 * Analyse les tendances de produits
 */
export const analyzeProductTrends = async (
  products: Array<{ name: string; sales: number; quantity: number }>,
): Promise<{
  trending: string[];
  declining: string[];
  recommendations: string[];
}> => {
  try {
    const client = getOpenAIClient();

    const productsString = JSON.stringify(products, null, 2);

    const systemPrompt = `Tu es un expert en merchandising e-commerce.
Analyse les données de vente des produits et identifie les tendances.
Réponds avec: { "trending": ["produit1"], "declining": ["produit2"], "recommendations": ["recommandation1"] }`;

    const userPrompt = `Voici les données de vente de mes produits:
${productsString}

Identifie:
1. Les produits en tendance (forte croissance)
2. Les produits en déclin
3. Des recommandations actionnables`;

    const completion = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.6,
    });

    const content = completion.choices[0].message.content;

    if (!content) {
      throw new Error('No analysis received from OpenAI');
    }

    return JSON.parse(content);
  } catch (error) {
    logger.error('Failed to analyze product trends:', error);
    throw error;
  }
};

/**
 * Génère une description marketing optimisée par IA
 */
export const generateProductDescription = async (
  productName: string,
  productDetails: string,
): Promise<string> => {
  try {
    const client = getOpenAIClient();

    const completion = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'Tu es un expert en copywriting e-commerce. Génère des descriptions de produits engageantes et optimisées SEO.',
        },
        {
          role: 'user',
          content: `Écris une description marketing convaincante pour ce produit:\n\nNom: ${productName}\nDétails: ${productDetails}`,
        },
      ],
      temperature: 0.8,
      max_tokens: 300,
    });

    return completion.choices[0].message.content || '';
  } catch (error) {
    logger.error('Failed to generate product description:', error);
    throw error;
  }
};

export default {
  generateInsights,
  generateSalesForecast,
  analyzeProductTrends,
  generateProductDescription,
};
