/**
 * AI Controller
 * Integrates Google Gemini AI for intelligent business insights.
 * Each endpoint gathers real data from the database, constructs a detailed prompt,
 * and calls the Gemini API for analysis.
 */
const Sale = require('../models/Sale');
const Product = require('../models/Product');
const Inventory = require('../models/Inventory');
const Customer = require('../models/Customer');
const Expense = require('../models/Expense');
const ErrorResponse = require('../utils/ErrorResponse');

/**
 * Lazily initialize the Gemini AI client.
 * Returns null if GEMINI_API_KEY is not set.
 */
let aiClient = null;
const getAIClient = () => {
  if (aiClient) return aiClient;
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key') {
    return null;
  }
  const { GoogleGenAI } = require('@google/genai');
  aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  return aiClient;
};

/**
 * Call Gemini AI with a prompt and return the text response.
 * Falls back to a mock response if API key is not configured.
 *
 * @param {string} prompt - The full prompt with data context
 * @returns {Promise<string>} AI response text
 */
const callGemini = async (prompt) => {
  const ai = getAIClient();

  if (!ai) {
    return 'AI analysis is not available. Please configure GEMINI_API_KEY in your environment variables to enable AI-powered insights.';
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.0-flash',
      contents: prompt,
    });
    return response.text || 'No response generated.';
  } catch (error) {
    console.error('Gemini AI Error:', error.message);
    return `AI analysis encountered an error: ${error.message}. Please try again later.`;
  }
};

/**
 * @desc    Analyze a custom business question using AI
 * @route   POST /api/ai/analyze
 * @access  Private
 */
const analyzeQuery = async (req, res, next) => {
  try {
    const { question } = req.body;

    if (!question) {
      return next(new ErrorResponse('Please provide a question', 400));
    }

    // Gather relevant data context from the database
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [recentSales, productStats, lowStockProducts, recentExpenses] =
      await Promise.all([
        // Recent sales summary
        Sale.aggregate([
          {
            $match: {
              createdAt: { $gte: thirtyDaysAgo },
              status: 'completed',
            },
          },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
              },
              sales: { $sum: 1 },
              revenue: { $sum: '$grandTotal' },
            },
          },
          { $sort: { _id: -1 } },
          { $limit: 30 },
        ]),

        // Product summary
        Product.aggregate([
          { $match: { isActive: true } },
          {
            $group: {
              _id: null,
              totalProducts: { $sum: 1 },
              totalStock: { $sum: '$stock' },
              avgPrice: { $avg: '$price' },
            },
          },
        ]),

        // Low stock products
        Product.find({
          isActive: true,
          $expr: { $lte: ['$stock', '$lowStockThreshold'] },
        })
          .select('name stock lowStockThreshold')
          .limit(10)
          .lean(),

        // Recent expenses
        Expense.aggregate([
          { $match: { date: { $gte: thirtyDaysAgo } } },
          {
            $group: {
              _id: '$category',
              total: { $sum: '$amount' },
            },
          },
        ]),
      ]);

    const prompt = `You are an AI business analyst for a retail POS (Point of Sale) system in India. 
Analyze the following data and answer the user's question thoughtfully and concisely.

USER QUESTION: ${question}

BUSINESS DATA CONTEXT (Last 30 days):

DAILY SALES DATA:
${JSON.stringify(recentSales, null, 2)}

PRODUCT STATISTICS:
${JSON.stringify(productStats[0] || {}, null, 2)}

LOW STOCK PRODUCTS:
${JSON.stringify(lowStockProducts, null, 2)}

EXPENSES BY CATEGORY:
${JSON.stringify(recentExpenses, null, 2)}

Please provide actionable insights based on the data. Format your response in a clear, readable way with bullet points where appropriate. All monetary values are in Indian Rupees (₹).`;

    const analysis = await callGemini(prompt);

    res.status(200).json({
      success: true,
      data: {
        question,
        analysis,
        dataContext: {
          periodDays: 30,
          salesDataPoints: recentSales.length,
          lowStockCount: lowStockProducts.length,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Analyze why sales might have decreased
 * @route   GET /api/ai/sales-analysis
 * @access  Private
 */
const analyzeSales = async (req, res, next) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const sixtyDaysAgo = new Date(now);
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

    // Get last 30 days vs previous 30 days for comparison
    const [currentPeriod, previousPeriod, topProducts, bottomProducts] =
      await Promise.all([
        Sale.aggregate([
          {
            $match: {
              createdAt: { $gte: thirtyDaysAgo },
              status: 'completed',
            },
          },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
              },
              sales: { $sum: 1 },
              revenue: { $sum: '$grandTotal' },
            },
          },
          { $sort: { _id: 1 } },
        ]),

        Sale.aggregate([
          {
            $match: {
              createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo },
              status: 'completed',
            },
          },
          {
            $group: {
              _id: null,
              totalSales: { $sum: 1 },
              totalRevenue: { $sum: '$grandTotal' },
              avgOrderValue: { $avg: '$grandTotal' },
            },
          },
        ]),

        // Top performing products
        Sale.aggregate([
          {
            $match: {
              createdAt: { $gte: thirtyDaysAgo },
              status: 'completed',
            },
          },
          { $unwind: '$items' },
          {
            $group: {
              _id: '$items.productName',
              totalQuantity: { $sum: '$items.quantity' },
              totalRevenue: { $sum: '$items.total' },
            },
          },
          { $sort: { totalRevenue: -1 } },
          { $limit: 5 },
        ]),

        // Lowest performing products
        Sale.aggregate([
          {
            $match: {
              createdAt: { $gte: thirtyDaysAgo },
              status: 'completed',
            },
          },
          { $unwind: '$items' },
          {
            $group: {
              _id: '$items.productName',
              totalQuantity: { $sum: '$items.quantity' },
              totalRevenue: { $sum: '$items.total' },
            },
          },
          { $sort: { totalRevenue: 1 } },
          { $limit: 5 },
        ]),
      ]);

    const currentTotals = currentPeriod.reduce(
      (acc, d) => ({
        sales: acc.sales + d.sales,
        revenue: acc.revenue + d.revenue,
      }),
      { sales: 0, revenue: 0 }
    );

    const prevTotals = previousPeriod[0] || {
      totalSales: 0,
      totalRevenue: 0,
      avgOrderValue: 0,
    };

    const prompt = `You are a retail business analyst for an Indian POS system. Analyze the sales performance data below and provide insights on sales trends, what might be causing any changes, and actionable recommendations.

CURRENT PERIOD (Last 30 days):
- Total Sales: ${currentTotals.sales} transactions
- Total Revenue: ₹${currentTotals.revenue.toFixed(2)}
- Daily data: ${JSON.stringify(currentPeriod, null, 2)}

PREVIOUS PERIOD (30-60 days ago):
- Total Sales: ${prevTotals.totalSales} transactions
- Total Revenue: ₹${prevTotals.totalRevenue.toFixed(2)}
- Average Order Value: ₹${(prevTotals.avgOrderValue || 0).toFixed(2)}

TOP 5 PRODUCTS (by revenue):
${JSON.stringify(topProducts, null, 2)}

BOTTOM 5 PRODUCTS (by revenue):
${JSON.stringify(bottomProducts, null, 2)}

Provide:
1. Sales trend analysis (increasing/decreasing/stable)
2. Key observations
3. Potential reasons for any changes
4. 3-5 actionable recommendations
Keep the response concise and actionable. All monetary values are in INR (₹).`;

    const analysis = await callGemini(prompt);

    res.status(200).json({
      success: true,
      data: {
        analysis,
        metrics: {
          currentPeriod: currentTotals,
          previousPeriod: prevTotals,
          revenueChange:
            prevTotals.totalRevenue > 0
              ? (
                  ((currentTotals.revenue - prevTotals.totalRevenue) /
                    prevTotals.totalRevenue) *
                  100
                ).toFixed(2)
              : 'N/A',
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get AI-powered restock recommendations
 * @route   GET /api/ai/restock
 * @access  Private
 */
const restockRecommendations = async (req, res, next) => {
  try {
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    // Get low stock products with sales velocity
    const [lowStockProducts, salesVelocity] = await Promise.all([
      Product.find({
        isActive: true,
      })
        .select('name sku stock lowStockThreshold price costPrice category')
        .populate('category', 'name')
        .sort({ stock: 1 })
        .limit(30)
        .lean(),

      // Sales velocity: how fast each product sells
      Sale.aggregate([
        {
          $match: {
            createdAt: { $gte: thirtyDaysAgo },
            status: 'completed',
          },
        },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.product',
            productName: { $first: '$items.productName' },
            totalSold: { $sum: '$items.quantity' },
            totalRevenue: { $sum: '$items.total' },
          },
        },
        { $sort: { totalSold: -1 } },
      ]),
    ]);

    // Create a sales velocity map for quick lookup
    const velocityMap = {};
    salesVelocity.forEach((v) => {
      velocityMap[v._id.toString()] = {
        totalSold: v.totalSold,
        dailyAvg: (v.totalSold / 30).toFixed(2),
        totalRevenue: v.totalRevenue,
      };
    });

    // Enrich products with sales velocity
    const enrichedProducts = lowStockProducts.map((p) => ({
      ...p,
      salesVelocity: velocityMap[p._id.toString()] || {
        totalSold: 0,
        dailyAvg: '0.00',
        totalRevenue: 0,
      },
      daysOfStockLeft:
        velocityMap[p._id.toString()] && parseFloat(velocityMap[p._id.toString()].dailyAvg) > 0
          ? Math.floor(p.stock / parseFloat(velocityMap[p._id.toString()].dailyAvg))
          : p.stock > 0
          ? 999
          : 0,
    }));

    const prompt = `You are an inventory management AI for an Indian retail POS system. Based on the data below, provide specific restock recommendations.

PRODUCT INVENTORY WITH SALES VELOCITY (Last 30 days):
${JSON.stringify(
  enrichedProducts.map((p) => ({
    name: p.name,
    sku: p.sku,
    currentStock: p.stock,
    lowStockThreshold: p.lowStockThreshold,
    category: p.category?.name,
    costPrice: p.costPrice,
    sellingPrice: p.price,
    soldLast30Days: p.salesVelocity.totalSold,
    dailyAvgSales: p.salesVelocity.dailyAvg,
    daysOfStockLeft: p.daysOfStockLeft,
    revenueLast30Days: p.salesVelocity.totalRevenue,
  })),
  null,
  2
)}

Provide:
1. Priority restock list (which products to order ASAP)
2. Recommended order quantities (based on 30-day sales velocity + buffer)
3. Products that may be overstocked (low sales velocity, high stock)
4. Estimated cost for recommended restocking
Keep recommendations specific with product names and quantities. All monetary values are in INR (₹).`;

    const analysis = await callGemini(prompt);

    res.status(200).json({
      success: true,
      data: {
        analysis,
        products: enrichedProducts.slice(0, 20),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Suggest complementary products based on cart items
 * @route   POST /api/ai/complementary
 * @access  Private
 */
const complementaryProducts = async (req, res, next) => {
  try {
    const { cartItems } = req.body;

    if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
      return next(
        new ErrorResponse('Please provide cart items for recommendations', 400)
      );
    }

    // Find sales that contained any of the cart products (co-occurrence analysis)
    const productIds = cartItems.map((item) => item.productId || item.product);

    const coOccurrence = await Sale.aggregate([
      {
        $match: {
          status: 'completed',
          'items.product': { $in: productIds.map((id) => {
            const mongoose = require('mongoose');
            return new mongoose.Types.ObjectId(id);
          })},
        },
      },
      { $unwind: '$items' },
      {
        $match: {
          'items.product': {
            $nin: productIds.map((id) => {
              const mongoose = require('mongoose');
              return new mongoose.Types.ObjectId(id);
            }),
          },
        },
      },
      {
        $group: {
          _id: '$items.product',
          productName: { $first: '$items.productName' },
          frequency: { $sum: 1 },
          avgPrice: { $avg: '$items.price' },
        },
      },
      { $sort: { frequency: -1 } },
      { $limit: 10 },
    ]);

    // Get cart product names for context
    const cartProductNames = [];
    for (const item of cartItems) {
      const product = await Product.findById(item.productId || item.product).select('name price category').lean();
      if (product) cartProductNames.push(product);
    }

    const prompt = `You are a retail AI assistant for an Indian POS system. Based on the customer's current cart and historical co-purchase data, suggest complementary products.

CURRENT CART:
${JSON.stringify(
  cartProductNames.map((p) => ({ name: p.name, price: p.price })),
  null,
  2
)}

PRODUCTS FREQUENTLY BOUGHT TOGETHER (from historical sales):
${JSON.stringify(coOccurrence, null, 2)}

Provide:
1. Top 3-5 complementary product suggestions with reasoning
2. Potential upsell opportunities
3. Bundle deal suggestions that could increase order value
Keep it concise and customer-friendly. Prices in INR (₹).`;

    const analysis = await callGemini(prompt);

    res.status(200).json({
      success: true,
      data: {
        analysis,
        coOccurrenceData: coOccurrence,
        cartItems: cartProductNames,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Predict next week's sales based on historical data
 * @route   GET /api/ai/predict-sales
 * @access  Private
 */
const predictSales = async (req, res, next) => {
  try {
    const now = new Date();
    const ninetyDaysAgo = new Date(now);
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);

    // Get daily sales for the last 90 days
    const historicalData = await Sale.aggregate([
      {
        $match: {
          createdAt: { $gte: ninetyDaysAgo },
          status: 'completed',
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          sales: { $sum: 1 },
          revenue: { $sum: '$grandTotal' },
          avgOrderValue: { $avg: '$grandTotal' },
          itemsSold: { $sum: { $size: '$items' } },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Get day-of-week patterns
    const dayOfWeekPattern = await Sale.aggregate([
      {
        $match: {
          createdAt: { $gte: ninetyDaysAgo },
          status: 'completed',
        },
      },
      {
        $group: {
          _id: { $dayOfWeek: '$createdAt' },
          avgSales: { $avg: { $literal: 1 } },
          avgRevenue: { $avg: '$grandTotal' },
          totalSales: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const prompt = `You are a sales forecasting AI for an Indian retail POS system. Based on the historical sales data below, predict next week's sales.

DAILY SALES DATA (Last 90 days):
${JSON.stringify(historicalData, null, 2)}

DAY-OF-WEEK PATTERNS (1=Sunday, 7=Saturday):
${JSON.stringify(dayOfWeekPattern, null, 2)}

Today's date: ${now.toISOString().split('T')[0]}

Provide:
1. Predicted daily sales and revenue for each day next week (Monday-Sunday)
2. Expected total weekly revenue range (optimistic/pessimistic)
3. Which day is expected to be the busiest
4. Key factors that could affect the forecast
5. Confidence level of the prediction

Be specific with numbers. Format predictions in a clear table-like structure. All monetary values in INR (₹).`;

    const analysis = await callGemini(prompt);

    // Calculate basic stats for the response
    const totalRevenue = historicalData.reduce((sum, d) => sum + d.revenue, 0);
    const avgDailyRevenue = historicalData.length > 0 ? totalRevenue / historicalData.length : 0;

    res.status(200).json({
      success: true,
      data: {
        analysis,
        historicalStats: {
          dataPointsDays: historicalData.length,
          totalRevenue: totalRevenue.toFixed(2),
          avgDailyRevenue: avgDailyRevenue.toFixed(2),
          avgDailySales:
            historicalData.length > 0
              ? (
                  historicalData.reduce((sum, d) => sum + d.sales, 0) /
                  historicalData.length
                ).toFixed(2)
              : '0',
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  analyzeQuery,
  analyzeSales,
  restockRecommendations,
  complementaryProducts,
  predictSales,
};
