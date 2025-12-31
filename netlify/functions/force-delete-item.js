const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL || 'https://zyszsqgdlrpnunkegipk.supabase.co';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp5c3pzcWdkbHJwbnVua2VnaXBrIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTcyNTk5OTg4NywiZXhwIjoyMDQxNTc1ODg3fQ.ePbMbPnfD8zeMMb9CqgkU2HvtoXmZNx47KHMp5CqIbc';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

exports.handler = async (event, context) => {
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Find the item
        const { data: items, error: searchError } = await supabase
            .from('cafe_items')
            .select('*')
            .or('name.ilike.%Hot & Cold Drinks (Test)%,name.eq.Hot & Cold Drinks (Test)');
        
        if (searchError) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Failed to find item', details: searchError })
            };
        }
        
        if (!items || items.length === 0) {
            return {
                statusCode: 404,
                body: JSON.stringify({ error: 'Item not found' })
            };
        }
        
        const item = items[0];
        const results = {
            itemId: item.id,
            itemName: item.name,
            deletions: {}
        };
        
        // Delete from all related tables
        const tables = [
            'cafe_item_category_map',
            'cafe_item_modifiers', 
            'cafe_item_locations',
            'item_add_ons',
            'cafe_order_items'
        ];
        
        for (const table of tables) {
            try {
                const { error } = await supabase
                    .from(table)
                    .delete()
                    .eq('item_id', item.id);
                
                results.deletions[table] = error ? `Error: ${error.message}` : 'Success';
            } catch (e) {
                results.deletions[table] = `Exception: ${e.message}`;
            }
        }
        
        // Finally, delete the main item
        const { error: deleteError } = await supabase
            .from('cafe_items')
            .delete()
            .eq('id', item.id);
        
        results.deletions['cafe_items'] = deleteError ? `Error: ${deleteError.message}` : 'Success';
        
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify(results)
        };
        
    } catch (error) {
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'Server error', details: error.message })
        };
    }
};