// Get the shop Stripe account info
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

exports.handler = async (event) => {
    try {
        const account = await stripe.accounts.retrieve();
        return {
            statusCode: 200,
            body: JSON.stringify({
                account_id: account.id,
                email: account.email,
                name: account.business_profile?.name
            })
        };
    } catch (error) {
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message })
        };
    }
};