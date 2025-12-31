const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { email, name, submissionId, formData } = JSON.parse(event.body);

    // Create Stripe invoice for BioSync ($50)
    const customer = await stripe.customers.create({
      email: email,
      name: name,
      metadata: {
        submission_id: submissionId,
        type: 'biosync'
      }
    });

    const product = await stripe.products.create({
      name: 'BeWell BioSync Health Assessment',
      description: 'Comprehensive health optimization report and recommendations'
    });

    const price = await stripe.prices.create({
      product: product.id,
      unit_amount: 5000, // $50.00
      currency: 'usd'
    });

    const invoice = await stripe.invoices.create({
      customer: customer.id,
      auto_advance: true,
      collection_method: 'send_invoice',
      days_until_due: 7,
      description: `BioSync Assessment for ${name}`,
      metadata: {
        submission_id: submissionId,
        form_data: JSON.stringify(formData).substring(0, 500) // Stripe has metadata limits
      }
    });

    await stripe.invoiceItems.create({
      customer: customer.id,
      price: price.id,
      invoice: invoice.id
    });

    const sentInvoice = await stripe.invoices.sendInvoice(invoice.id);

    return {
      statusCode: 200,
      body: JSON.stringify({
        success: true,
        invoiceUrl: sentInvoice.hosted_invoice_url,
        invoiceId: sentInvoice.id
      })
    };

  } catch (error) {
    console.error('BioSync checkout error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        error: 'Failed to create invoice',
        message: error.message 
      })
    };
  }
};