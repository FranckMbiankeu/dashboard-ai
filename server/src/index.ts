import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import OpenAI from 'openai';
import fetch from 'node-fetch';

// Load environment variables from .env file
dotenv.config();

const app = express();
const port = 3001;

// Initialize OpenAI client
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

app.use(cors());
app.use(express.json());

async function getShopifyStats() {
  const shopName = process.env.SHOPIFY_SHOP_NAME;
  const accessToken = process.env.SHOPIFY_ACCESS_TOKEN;

  if (!shopName || !accessToken) {
    throw new Error('Shopify credentials are not configured in .env file');
  }

  const apiUrl = `https://${shopName}/admin/api/2024-04/orders.json?status=any`;
  
  const response = await fetch(apiUrl, {
    method: 'GET',
    headers: {
      'X-Shopify-Access-Token': accessToken,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Failed to fetch from Shopify: ${response.statusText} - ${errorBody}`);
  }

  const data = (await response.json()) as { orders: any[] };
  const orders = data.orders;

  const totalSales = orders.reduce((acc, order) => acc + parseFloat(order.total_price), 0);
  const orderCount = orders.length;

  // Mocked data for metrics not easily available via Admin API
  const uniqueVisitors = 1234; // Placeholder
  const conversionRate = orderCount > 0 ? (orderCount / uniqueVisitors) * 100 : 0;

  return {
    totalSales: {
      amount: Math.round(totalSales),
      currency: orders.length > 0 ? orders[0].currency : 'USD',
    },
    uniqueVisitors,
    orders: orderCount,
    conversionRate: parseFloat(conversionRate.toFixed(2)),
  };
}

// API Endpoints
app.get('/api/stats', async (req, res) => {
  try {
    const stats = await getShopifyStats();
    res.json(stats);
  } catch (error: any) {
    console.error('Error fetching stats from Shopify:', error);
    res.status(500).json({ error: 'Failed to fetch stats from Shopify', details: error.message });
  }
});

app.get('/api/insights', async (req, res) => {
  try {
    const stats = await getShopifyStats();
    const statsString = JSON.stringify(stats, null, 2);
    const systemPrompt = `You are an expert e-commerce analyst. Your goal is to provide three brief, actionable insights based on the provided data. Format your response as a simple JSON object with a single key "insights" which is an array of strings. For example: { "insights": ["Insight 1", "Insight 2", "Insight 3"] }.`;
    const userPrompt = `Here are the latest e-commerce statistics for my shop:\n\n${statsString}\n\nPlease provide three actionable insights based on this data.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-3.5-turbo',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: "json_object" },
    });

    const content = completion.choices[0].message.content;
    if (!content) {
      throw new Error('No content received from OpenAI');
    }

    const insightsObject = JSON.parse(content);
    const insightsArray = insightsObject.insights || Object.values(insightsObject)[0] || [];

    res.json(insightsArray);
  } catch (error: any) {
    console.error('Error in insights generation:', error);
    res.status(500).json({ error: 'Failed to generate insights', details: error.message });
  }
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
