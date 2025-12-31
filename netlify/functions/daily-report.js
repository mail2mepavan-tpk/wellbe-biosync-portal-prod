const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    // Get location and date from query parameters
    const { location, date } = event.queryStringParameters || {};
    
    if (!date) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Date parameter is required' })
      };
    }

    console.log(`📊 Generating daily report for location: ${location || 'all'}, date: ${date}`);

    // Build query for patient data
    let query = supabase
      .from('patient_checkins')
      .select('*')
      .eq('date_in', date)
      .is('deleted_at', null);

    // Add location filter if specified
    if (location && location !== 'all') {
      query = query.eq('location', location);
    }

    const { data: patients, error } = await query;

    if (error) {
      console.error('Supabase error:', error);
      return {
        statusCode: 500,
        body: JSON.stringify({ error: 'Failed to fetch patient data' })
      };
    }

    // Calculate summary statistics
    let totalRevenue = 0;
    let totalTips = 0;
    const serviceSummary = {};
    const practitionerSummary = {};
    const paymentMethodSummary = {};

    patients.forEach(patient => {
      // Process service amounts and tips
      if (patient.service_amounts) {
        Object.entries(patient.service_amounts).forEach(([service, amount]) => {
          totalRevenue += amount || 0;
          
          if (!serviceSummary[service]) {
            serviceSummary[service] = { count: 0, revenue: 0, tips: 0 };
          }
          serviceSummary[service].count++;
          serviceSummary[service].revenue += amount || 0;
        });
      }

      if (patient.service_tips) {
        Object.entries(patient.service_tips).forEach(([service, tip]) => {
          totalTips += tip || 0;
          if (serviceSummary[service]) {
            serviceSummary[service].tips += tip || 0;
          }
        });
      }

      // Process practitioner assignments
      if (patient.practitioner_assignments) {
        Object.entries(patient.practitioner_assignments).forEach(([service, practitioner]) => {
          if (!practitionerSummary[practitioner]) {
            practitionerSummary[practitioner] = { 
              services: new Set(), 
              count: 0, 
              revenue: 0, 
              tips: 0 
            };
          }
          practitionerSummary[practitioner].services.add(service);
          practitionerSummary[practitioner].count++;
          practitionerSummary[practitioner].revenue += patient.service_amounts?.[service] || 0;
          practitionerSummary[practitioner].tips += patient.service_tips?.[service] || 0;
        });
      }

      // Process payment methods
      if (patient.service_payments) {
        Object.entries(patient.service_payments).forEach(([service, method]) => {
          const amount = (patient.service_amounts?.[service] || 0) + (patient.service_tips?.[service] || 0);
          if (!paymentMethodSummary[method]) {
            paymentMethodSummary[method] = 0;
          }
          paymentMethodSummary[method] += amount;
        });
      }
    });

    // Convert practitioner services Set to Array for JSON
    Object.keys(practitionerSummary).forEach(practitioner => {
      practitionerSummary[practitioner].services = Array.from(practitionerSummary[practitioner].services);
    });

    console.log(`✅ Generated report: ${patients.length} patients, $${totalRevenue} revenue, $${totalTips} tips`);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        date,
        location,
        summary: {
          totalPatients: patients.length,
          totalRevenue,
          totalTips,
          grandTotal: totalRevenue + totalTips
        },
        serviceSummary,
        practitionerSummary,
        paymentMethodSummary,
        patients: patients.map(p => ({
          time: p.time_in,
          name: p.name,
          services: [p.service1, p.service2].filter(s => s && s !== '-'),
          practitioners: p.practitioner_assignments || {},
          amounts: p.service_amounts || {},
          tips: p.service_tips || {},
          payments: p.service_payments || {},
          comment: p.comment || ''
        }))
      })
    };
  } catch (err) {
    console.error('Server error:', err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Internal server error' })
    };
  }
};