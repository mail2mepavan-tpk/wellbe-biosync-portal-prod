const jsforce = require('jsforce');
const { createClient } = require('@supabase/supabase-js');

// Initialize clients
const supabase = createClient(process.env.SUPABASE_URL, (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY));

// Phone normalization utility
function normalizePhone(phone) {
  if (!phone) return null;
  
  // Remove all non-digits
  let cleaned = phone.replace(/\D/g, '');
  
  // Remove country code if present
  if (cleaned.length === 11 && cleaned.startsWith('1')) {
    cleaned = cleaned.substring(1);
  }
  
  // Ensure 10 digits for US numbers
  if (cleaned.length === 10) {
    return cleaned;
  }
  
  return null; // Invalid format
}

// Get or create Salesforce connection
async function getSalesforceConnection() {
  const conn = new jsforce.Connection({
    loginUrl: process.env.SALESFORCE_LOGIN_URL || 'https://login.salesforce.com'
  });

  await conn.login(
    process.env.SALESFORCE_USERNAME,
    process.env.SALESFORCE_PASSWORD + process.env.SALESFORCE_SECURITY_TOKEN
  );

  return conn;
}

// Find Contact by phone
async function findContactByPhone(conn, phone) {
  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone) return null;

  // Search multiple phone fields for compatibility
  const query = `
    SELECT Id, FirstName, LastName, Email, Phone, MobilePhone, OtherPhone
    FROM Contact
    WHERE Phone = '${normalizedPhone}'
       OR MobilePhone = '${normalizedPhone}'
       OR OtherPhone = '${normalizedPhone}'
       OR Phone = '${phone}'
       OR MobilePhone = '${phone}'
    LIMIT 5
  `;

  const result = await conn.query(query);
  
  if (result.records.length === 0) return null;
  if (result.records.length === 1) return result.records[0];
  
  // Multiple matches - return array for disambiguation
  return result.records;
}

// Create new Contact
async function createContact(conn, checkInData) {
  const nameParts = checkInData.name.trim().split(' ');
  const firstName = nameParts[0];
  const lastName = nameParts.slice(1).join(' ') || 'Unknown';

  const contact = await conn.sobject('Contact').create({
    FirstName: firstName,
    LastName: lastName,
    Phone: normalizePhone(checkInData.phone),
    Email: checkInData.email || null,
    LeadSource: 'Walk-In',
    Description: `Auto-created from check-in at ${checkInData.location} on ${new Date().toISOString()}`
  });

  return contact;
}

// Create Check-In record
async function createCheckIn(conn, contactId, checkInData) {
  const checkIn = await conn.sobject('Check_In__c').create({
    Contact__c: contactId,
    Check_In_DateTime__c: new Date(checkInData.timestamp).toISOString(),
    Location__c: checkInData.location,
    Primary_Service__c: checkInData.reason,
    Secondary_Service__c: checkInData.subReason || null,
    First_Visit__c: checkInData.firstVisit === 'yes',
    Status__c: 'Waiting',
    External_ID__c: checkInData.id,
    Source__c: 'Kiosk',
    Notes__c: checkInData.comment || null
  });

  return checkIn;
}

// Main sync function
exports.handler = async (event, context) => {
  // Only accept POST
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { checkInId, retryCount = 0 } = JSON.parse(event.body);

    // Fetch check-in from Supabase
    const { data: checkIn, error: fetchError } = await supabase
      .from('patient_checkins')
      .select('*')
      .eq('id', checkInId)
      .single();

    if (fetchError || !checkIn) {
      return { statusCode: 404, body: 'Check-in not found' };
    }

    // Skip if already synced
    if (checkIn.sf_sync_status === 'success') {
      return { statusCode: 200, body: JSON.stringify({ status: 'already_synced' }) };
    }

    // Connect to Salesforce
    const conn = await getSalesforceConnection();

    // Find or create Contact
    let contactId = checkIn.salesforce_contact_id;
    
    if (!contactId) {
      const existingContact = await findContactByPhone(conn, checkIn.phone);
      
      if (Array.isArray(existingContact)) {
        // Multiple matches - need disambiguation
        await supabase
          .from('patient_checkins')
          .update({
            sf_sync_status: 'needs_disambiguation',
            sf_sync_attempts: retryCount + 1,
            sf_last_sync_error: `Multiple contacts found with phone ${checkIn.phone}`
          })
          .eq('id', checkInId);

        return {
          statusCode: 200,
          body: JSON.stringify({
            status: 'needs_disambiguation',
            contacts: existingContact
          })
        };
      } else if (existingContact) {
        contactId = existingContact.Id;
      } else {
        // Create new Contact
        const newContact = await createContact(conn, checkIn);
        contactId = newContact.id;
      }
    }

    // Create Check-In record in Salesforce
    const sfCheckIn = await createCheckIn(conn, contactId, checkIn);

    // Update Supabase with success
    await supabase
      .from('patient_checkins')
      .update({
        salesforce_contact_id: contactId,
        salesforce_checkin_id: sfCheckIn.id,
        sf_sync_status: 'success',
        sf_sync_attempts: retryCount + 1,
        sf_last_sync_error: null
      })
      .eq('id', checkInId);

    return {
      statusCode: 200,
      body: JSON.stringify({
        status: 'success',
        contactId,
        checkInId: sfCheckIn.id
      })
    };

  } catch (error) {
    console.error('Salesforce sync error:', error);

    // Update Supabase with error
    if (event.body) {
      const { checkInId, retryCount = 0 } = JSON.parse(event.body);
      
      await supabase
        .from('patient_checkins')
        .update({
          sf_sync_status: 'failed',
          sf_sync_attempts: retryCount + 1,
          sf_last_sync_error: error.message
        })
        .eq('id', checkInId);
    }

    return {
      statusCode: 500,
      body: JSON.stringify({
        status: 'error',
        message: error.message
      })
    };
  }
};