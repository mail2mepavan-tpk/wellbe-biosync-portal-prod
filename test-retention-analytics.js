// Test script for retention analytics database access
// Run this in browser console on the patient-retention-analytics.html page

async function testRetentionAnalytics() {
    console.log('🧪 Testing Retention Analytics Database Access...');
    
    const supabaseClient = supabase.createClient(
        'https://atkfcwdmmwayzyixlpum.supabase.co',
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI'
    );

    // Test 1: Select (should work)
    console.log('1️⃣ Testing SELECT access...');
    try {
        const { data, error } = await supabaseClient
            .from('retention_analytics')
            .select('*')
            .limit(1);
        
        if (error) {
            console.error('❌ SELECT failed:', error);
        } else {
            console.log('✅ SELECT works:', data);
        }
    } catch (e) {
        console.error('❌ SELECT error:', e);
    }

    // Test 2: Insert (this should fail before fix, work after fix)
    console.log('2️⃣ Testing INSERT access...');
    try {
        const testData = {
            date: '2025-01-15',
            service: 'chiro',
            new_scheduled: 1,
            new_showed: 1,
            new_noshows: 0,
            cafe_revenue: 25.00
        };

        const { data, error } = await supabaseClient
            .from('retention_analytics')
            .insert(testData)
            .select()
            .single();
        
        if (error) {
            console.error('❌ INSERT failed:', error);
            console.log('💡 This is expected if RLS policies haven\'t been fixed yet');
        } else {
            console.log('✅ INSERT works:', data);
        }
    } catch (e) {
        console.error('❌ INSERT error:', e);
    }

    // Test 3: Update (should work after fix)
    console.log('3️⃣ Testing UPDATE access...');
    try {
        const { data, error } = await supabaseClient
            .from('retention_analytics')
            .update({ cafe_revenue: 30.00 })
            .eq('date', '2025-01-15')
            .eq('service', 'chiro')
            .select()
            .single();
        
        if (error) {
            console.error('❌ UPDATE failed:', error);
        } else {
            console.log('✅ UPDATE works:', data);
        }
    } catch (e) {
        console.error('❌ UPDATE error:', e);
    }

    // Test 4: Check service types table
    console.log('4️⃣ Testing service_types table...');
    try {
        const { data, error } = await supabaseClient
            .from('service_types')
            .select('*');
        
        if (error) {
            console.error('❌ Service types failed:', error);
        } else {
            console.log('✅ Service types works:', data);
        }
    } catch (e) {
        console.error('❌ Service types error:', e);
    }

    console.log('🏁 Testing complete!');
}

// Run the test
testRetentionAnalytics();