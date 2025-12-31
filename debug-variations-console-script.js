// Console Script to Debug and Fix Variations Issue
// Run this in the browser console on the Item Manager page

console.log('🔧 VARIATIONS DEBUG SCRIPT STARTED');

// Step 1: Check if we have access to Supabase
if (typeof supabase === 'undefined') {
    console.error('❌ Supabase not available. Make sure you are on the Item Manager page.');
} else {
    console.log('✅ Supabase client available');
}

// Step 2: Find the test item
async function findTestItem() {
    console.log('🔍 Searching for "Hot & Cold Drinks (Test)" item...');
    
    try {
        const { data: items, error } = await supabase
            .from('cafe_items')
            .select('*')
            .ilike('name', '%Hot & Cold Drinks (Test)%');

        if (error) {
            console.error('❌ Error finding item:', error);
            return null;
        }

        if (items && items.length > 0) {
            console.log('✅ Found test item:', items[0]);
            return items[0];
        } else {
            console.log('❌ Test item not found. Available items:');
            const { data: allItems } = await supabase.from('cafe_items').select('id, name').limit(10);
            console.table(allItems);
            return null;
        }
    } catch (error) {
        console.error('❌ Error:', error);
        return null;
    }
}

// Step 3: Check current variations
async function checkCurrentVariations(itemId) {
    console.log('🔍 Checking current variations for item:', itemId);
    
    try {
        const { data: variations, error } = await supabase
            .from('item_add_ons')
            .select('*')
            .eq('item_id', itemId)
            .eq('category', 'variation')
            .eq('is_active', true);

        if (error) {
            console.error('❌ Error checking variations:', error);
            return [];
        }

        console.log('📋 Current variations:', variations);
        return variations;
    } catch (error) {
        console.error('❌ Error:', error);
        return [];
    }
}

// Step 4: Add test variations
async function addTestVariations(itemId) {
    console.log('➕ Adding test variations to item:', itemId);
    
    try {
        // First, remove existing variations
        await supabase
            .from('item_add_ons')
            .delete()
            .eq('item_id', itemId)
            .eq('category', 'variation');

        console.log('🗑️ Removed existing variations');

        // Add new variations
        const testVariations = [
            {
                item_id: itemId,
                name: 'Small',
                price_cents: 500, // $5.00
                category: 'variation',
                is_active: true,
                display_order: 1
            },
            {
                item_id: itemId,
                name: 'Medium',
                price_cents: 600, // $6.00
                category: 'variation',
                is_active: true,
                display_order: 2
            },
            {
                item_id: itemId,
                name: 'Large',
                price_cents: 700, // $7.00
                category: 'variation',
                is_active: true,
                display_order: 3
            }
        ];

        const { data, error } = await supabase
            .from('item_add_ons')
            .insert(testVariations);

        if (error) {
            console.error('❌ Error adding variations:', error);
            return false;
        }

        console.log('✅ Test variations added successfully!');
        console.table(testVariations);
        return true;
    } catch (error) {
        console.error('❌ Error:', error);
        return false;
    }
}

// Step 5: Test API response
async function testApiResponse() {
    console.log('🌐 Testing API response...');
    
    try {
        const response = await fetch('/.netlify/functions/cafe-catalog?location=UWM');
        const data = await response.json();

        const testItem = data.all_items.find(item => 
            item.name.includes('Hot & Cold Drinks (Test)')
        );

        if (testItem) {
            console.log('✅ Test item found in API:');
            console.log('📊 Full item:', testItem);
            
            const variations = testItem.add_ons.filter(addon => addon.category === 'variation');
            console.log('🎯 Variations in API:', variations);
            
            if (variations.length > 0) {
                console.log('✅ VARIATIONS ARE WORKING! 🎉');
                console.table(variations);
            } else {
                console.log('❌ No variations found in API response');
            }
        } else {
            console.log('❌ Test item not found in API response');
        }
    } catch (error) {
        console.error('❌ API test error:', error);
    }
}

// Step 6: Run complete test
async function runCompleteTest() {
    console.log('🚀 Running complete variations test...');
    
    // Find test item
    const testItem = await findTestItem();
    if (!testItem) {
        console.log('⚠️ Cannot continue without test item');
        return;
    }

    // Check current variations
    const currentVariations = await checkCurrentVariations(testItem.id);
    
    if (currentVariations.length === 0) {
        console.log('⚠️ No variations found. Adding test variations...');
        const success = await addTestVariations(testItem.id);
        if (!success) {
            console.log('❌ Failed to add variations');
            return;
        }
    } else {
        console.log('✅ Variations already exist');
    }

    // Wait a moment for database to update
    console.log('⏳ Waiting for database to update...');
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Test API
    await testApiResponse();
    
    console.log('🎯 TESTING COMPLETE!');
    console.log('📝 Next steps:');
    console.log('1. Go to: https://bewelllifestylecenters.com/customer/cafe-kiosk.html?location=UWM');
    console.log('2. Find the "Hot & Cold Drinks (Test)" item');
    console.log('3. Click on it to see if variations appear in the modal');
}

// Auto-run the complete test
console.log('🔄 Auto-running complete test in 3 seconds...');
setTimeout(runCompleteTest, 3000);

// Also expose functions for manual testing
window.debugVariations = {
    findTestItem,
    checkCurrentVariations,
    addTestVariations,
    testApiResponse,
    runCompleteTest
};

console.log('💡 Available functions:');
console.log('- debugVariations.findTestItem()');
console.log('- debugVariations.checkCurrentVariations(itemId)');
console.log('- debugVariations.addTestVariations(itemId)');
console.log('- debugVariations.testApiResponse()');
console.log('- debugVariations.runCompleteTest()');