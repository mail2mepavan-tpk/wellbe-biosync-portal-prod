const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase with service role key
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event, context) => {
    // Set CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Content-Type': 'application/json'
    };

    // Handle OPTIONS request
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers };
    }

    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { action, ...data } = JSON.parse(event.body);
        
        if (!action) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Action is required' })
            };
        }

        let result;

        switch (action) {
            case 'create':
                result = await createCampaign(data);
                break;
                
            case 'list':
                result = await listCampaigns(data);
                break;
                
            case 'get':
                result = await getCampaign(data.id);
                break;
                
            case 'update':
                result = await updateCampaign(data.id, data);
                break;
                
            case 'delete':
                result = await deleteCampaign(data.id);
                break;
                
            case 'stats':
                result = await getDashboardStats();
                break;
                
            default:
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ error: 'Invalid action' })
                };
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify(result)
        };
        
    } catch (error) {
        console.error('Campaign API error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to process campaign request',
                details: error.message 
            })
        };
    }
};

// Create a new campaign
async function createCampaign(data) {
    const { data: campaign, error } = await supabase
        .from('email_campaigns')
        .insert([{
            name: data.name,
            subject: data.subject,
            html_content: data.html_content || data.content,
            text_content: data.text_content || data.content,
            campaign_type: data.campaign_type || data.type,
            status: 'draft',
            created_by: data.created_by || 'admin'
        }])
        .select()
        .single();

    if (error) throw error;

    // Create analytics record
    await supabase
        .from('email_campaign_analytics')
        .insert([{ campaign_id: campaign.id }]);

    return { success: true, campaign };
}

// List campaigns
async function listCampaigns(filters = {}) {
    let query = supabase
        .from('email_campaigns')
        .select(`
            *,
            email_campaign_analytics (
                total_recipients,
                total_sent,
                total_opened,
                open_rate
            )
        `)
        .order('created_at', { ascending: false })
        .limit(50);

    if (filters.status) {
        query = query.eq('status', filters.status);
    }

    const { data, error } = await query;

    if (error) throw error;

    return { campaigns: data || [] };
}

// Get single campaign
async function getCampaign(id) {
    const { data, error } = await supabase
        .from('email_campaigns')
        .select(`
            *,
            email_campaign_analytics (*)
        `)
        .eq('id', id)
        .single();

    if (error) throw error;

    return { campaign: data };
}

// Update campaign
async function updateCampaign(id, updates) {
    const { data, error } = await supabase
        .from('email_campaigns')
        .update({
            ...updates,
            updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();

    if (error) throw error;

    return { success: true, campaign: data };
}

// Delete campaign
async function deleteCampaign(id) {
    const { error } = await supabase
        .from('email_campaigns')
        .delete()
        .eq('id', id);

    if (error) throw error;

    return { success: true };
}

// Get dashboard stats
async function getDashboardStats() {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    // Get various statistics
    const [sentStats, openStats, subscriberCount, scheduledCount] = await Promise.all([
        // Total sent this month
        supabase
            .from('email_campaigns')
            .select('id, email_campaign_analytics!inner(total_sent)')
            .gte('sent_at', startOfMonth.toISOString())
            .eq('status', 'sent'),
        
        // Average open rate
        supabase
            .from('email_campaign_analytics')
            .select('open_rate')
            .not('open_rate', 'is', null),
        
        // Active subscribers
        supabase
            .from('master_patients')
            .select('*', { count: 'exact', head: true })
            .not('email', 'is', null),
        
        // Scheduled campaigns
        supabase
            .from('email_campaigns')
            .select('*', { count: 'exact', head: true })
            .eq('status', 'scheduled')
    ]);

    const totalSent = sentStats.data?.reduce((sum, campaign) => {
        return sum + (campaign.email_campaign_analytics?.[0]?.total_sent || 0);
    }, 0) || 0;

    const avgOpenRate = openStats.data?.length > 0
        ? openStats.data.reduce((sum, item) => sum + item.open_rate, 0) / openStats.data.length
        : 0;

    return {
        totalSent,
        avgOpenRate: avgOpenRate.toFixed(1),
        activeSubscribers: subscriberCount.count || 0,
        scheduledCampaigns: scheduledCount.count || 0
    };
}