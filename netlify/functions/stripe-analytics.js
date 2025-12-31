const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

exports.handler = async (event, context) => {
  // Handle CORS
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
      },
      body: ''
    };
  }

  try {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error('Stripe secret key not configured');
    }

    // Calculate date range (last 30 days)
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);

    // Get payment intents from the last 30 days
    const paymentIntents = await stripe.paymentIntents.list({
      created: {
        gte: Math.floor(startDate.getTime() / 1000),
        lte: Math.floor(endDate.getTime() / 1000)
      },
      limit: 100
    });

    // Calculate analytics
    let totalRevenue = 0;
    let totalTransactions = paymentIntents.data.length;
    let successfulTransactions = 0;

    paymentIntents.data.forEach(payment => {
      if (payment.status === 'succeeded') {
        totalRevenue += payment.amount / 100; // Convert from cents
        successfulTransactions++;
      }
    });

    const successRate = totalTransactions > 0 
      ? Math.round((successfulTransactions / totalTransactions) * 100)
      : 0;

    // Get recent charges for additional analytics
    const charges = await stripe.charges.list({
      created: {
        gte: Math.floor(startDate.getTime() / 1000),
        lte: Math.floor(endDate.getTime() / 1000)
      },
      limit: 50
    });

    // Get customer count
    const customers = await stripe.customers.list({
      created: {
        gte: Math.floor(startDate.getTime() / 1000),
        lte: Math.floor(endDate.getTime() / 1000)
      },
      limit: 100
    });

    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        success: true,
        data: {
          totalRevenue,
          totalTransactions,
          successfulTransactions,
          successRate,
          newCustomers: customers.data.length,
          totalCharges: charges.data.length,
          dateRange: {
            start: startDate.toISOString(),
            end: endDate.toISOString()
          }
        }
      })
    };

  } catch (error) {
    console.error('Analytics error:', error);
    
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        success: false,
        error: error.message || 'Failed to fetch analytics'
      })
    };
  }
};