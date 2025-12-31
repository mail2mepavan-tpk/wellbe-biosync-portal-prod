// cafe-database-audit-api.js - Comprehensive database audit API
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    // Only allow GET
    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        console.log('Starting comprehensive café database audit...');

        // Query all tables
        const [
            categoriesResult,
            itemsResult,
            modifiersResult,
            itemLocationsResult,
            locationsResult,
            ordersResult
        ] = await Promise.all([
            supabase.from('cafe_categories').select('*'),
            supabase.from('cafe_items').select('*'),
            supabase.from('cafe_modifiers').select('*'),
            supabase.from('cafe_item_locations').select('*'),
            supabase.from('cafe_locations').select('*'),
            supabase.from('cafe_orders').select('*').limit(100) // Limit for performance
        ]);

        // Check for errors
        const errors = [];
        if (categoriesResult.error) errors.push(`Categories: ${categoriesResult.error.message}`);
        if (itemsResult.error) errors.push(`Items: ${itemsResult.error.message}`);
        if (modifiersResult.error) errors.push(`Modifiers: ${modifiersResult.error.message}`);
        if (itemLocationsResult.error) errors.push(`Item Locations: ${itemLocationsResult.error.message}`);
        if (locationsResult.error) errors.push(`Locations: ${locationsResult.error.message}`);
        if (ordersResult.error) errors.push(`Orders: ${ordersResult.error.message}`);

        const categories = categoriesResult.data || [];
        const items = itemsResult.data || [];
        const modifiers = modifiersResult.data || [];
        const itemLocations = itemLocationsResult.data || [];
        const locations = locationsResult.data || [];
        const orders = ordersResult.data || [];

        console.log(`Audit found: ${categories.length} categories, ${items.length} items, ${modifiers.length} modifiers`);

        // Analyze categories
        const categoryAnalysis = {
            total: categories.length,
            with_items: 0,
            without_items: [],
            missing_display_order: [],
            duplicate_names: []
        };

        // Count items per category
        const categoryItemCounts = {};
        categories.forEach(cat => {
            const itemCount = items.filter(item => item.category_id === cat.id).length;
            categoryItemCounts[cat.id] = itemCount;
            
            if (itemCount > 0) {
                categoryAnalysis.with_items++;
            } else {
                categoryAnalysis.without_items.push({
                    id: cat.id,
                    name: cat.name
                });
            }

            if (cat.display_order === null || cat.display_order === undefined) {
                categoryAnalysis.missing_display_order.push({
                    id: cat.id,
                    name: cat.name
                });
            }
        });

        // Check for duplicate category names
        const categoryNames = categories.map(c => c.name);
        const duplicates = categoryNames.filter((name, index) => categoryNames.indexOf(name) !== index);
        categoryAnalysis.duplicate_names = [...new Set(duplicates)];

        // Analyze items
        const itemAnalysis = {
            total: items.length,
            without_category: [],
            without_location_pricing: [],
            without_name: [],
            without_description: [],
            with_zero_price: [],
            with_modifiers: 0,
            without_modifiers: []
        };

        items.forEach(item => {
            // Check for valid category
            if (!item.category_id || !categories.find(cat => cat.id === item.category_id)) {
                itemAnalysis.without_category.push({
                    id: item.id,
                    name: item.name,
                    category_id: item.category_id
                });
            }

            // Check for location pricing
            const hasLocationPricing = itemLocations.find(loc => loc.item_id === item.id);
            if (!hasLocationPricing) {
                itemAnalysis.without_location_pricing.push({
                    id: item.id,
                    name: item.name
                });
            }

            // Check for missing data
            if (!item.name || item.name.trim() === '') {
                itemAnalysis.without_name.push({
                    id: item.id,
                    name: item.name || 'NO NAME'
                });
            }

            if (!item.description || item.description.trim() === '') {
                itemAnalysis.without_description.push({
                    id: item.id,
                    name: item.name || 'NO NAME'
                });
            }

            if (!item.base_price_cents || item.base_price_cents <= 0) {
                itemAnalysis.with_zero_price.push({
                    id: item.id,
                    name: item.name,
                    price: item.base_price_cents
                });
            }

            // Check for modifiers
            const hasModifiers = modifiers.find(mod => mod.item_id === item.id);
            if (hasModifiers) {
                itemAnalysis.with_modifiers++;
            } else {
                itemAnalysis.without_modifiers.push({
                    id: item.id,
                    name: item.name
                });
            }
        });

        // Analyze modifiers
        const modifierAnalysis = {
            total: modifiers.length,
            items_with_modifiers: [...new Set(modifiers.map(m => m.item_id))].length,
            missing_name: [],
            missing_price_delta: [],
            by_item: {}
        };

        modifiers.forEach(mod => {
            if (!mod.name || mod.name.trim() === '') {
                modifierAnalysis.missing_name.push({
                    id: mod.id,
                    item_id: mod.item_id
                });
            }

            if (mod.price_delta_cents === null || mod.price_delta_cents === undefined) {
                modifierAnalysis.missing_price_delta.push({
                    id: mod.id,
                    name: mod.name,
                    item_id: mod.item_id
                });
            }

            // Group by item
            if (!modifierAnalysis.by_item[mod.item_id]) {
                modifierAnalysis.by_item[mod.item_id] = [];
            }
            modifierAnalysis.by_item[mod.item_id].push(mod);
        });

        // Analyze location pricing
        const locationAnalysis = {
            total_pricings: itemLocations.length,
            locations: locations.length,
            expected_pricings: items.length * locations.length,
            coverage_percentage: 0,
            pricing_by_location: {},
            inconsistent_pricing: []
        };

        if (locationAnalysis.expected_pricings > 0) {
            locationAnalysis.coverage_percentage = 
                (locationAnalysis.total_pricings / locationAnalysis.expected_pricings) * 100;
        }

        // Group pricing by location
        itemLocations.forEach(pricing => {
            if (!locationAnalysis.pricing_by_location[pricing.location_id]) {
                locationAnalysis.pricing_by_location[pricing.location_id] = {
                    count: 0,
                    total_price: 0,
                    min_price: Infinity,
                    max_price: 0
                };
            }
            
            const loc = locationAnalysis.pricing_by_location[pricing.location_id];
            loc.count++;
            if (pricing.price_cents > 0) {
                loc.total_price += pricing.price_cents;
                loc.min_price = Math.min(loc.min_price, pricing.price_cents);
                loc.max_price = Math.max(loc.max_price, pricing.price_cents);
            }
        });

        // Calculate averages
        Object.keys(locationAnalysis.pricing_by_location).forEach(locId => {
            const loc = locationAnalysis.pricing_by_location[locId];
            loc.avg_price = loc.count > 0 ? loc.total_price / loc.count : 0;
            if (loc.min_price === Infinity) loc.min_price = 0;
        });

        // Find items with inconsistent pricing across locations
        const itemPricingGroups = {};
        itemLocations.forEach(pricing => {
            if (!itemPricingGroups[pricing.item_id]) {
                itemPricingGroups[pricing.item_id] = [];
            }
            itemPricingGroups[pricing.item_id].push(pricing);
        });

        Object.keys(itemPricingGroups).forEach(itemId => {
            const pricings = itemPricingGroups[itemId];
            if (pricings.length > 1) {
                const uniquePrices = [...new Set(pricings.map(p => p.price_cents))];
                if (uniquePrices.length > 1) {
                    const item = items.find(i => i.id === itemId);
                    locationAnalysis.inconsistent_pricing.push({
                        item_id: itemId,
                        item_name: item?.name || 'Unknown',
                        pricings: pricings.map(p => ({
                            location: p.location_id,
                            price: p.price_cents
                        }))
                    });
                }
            }
        });

        // Generate recommendations
        const recommendations = [];

        if (categories.length === 0) {
            recommendations.push({
                priority: 'HIGH',
                type: 'setup',
                title: 'Initialize Category Structure',
                description: 'Database has no categories. Import default categories or create manually.',
                action: 'Run Square import or manually create categories'
            });
        }

        if (items.length === 0) {
            recommendations.push({
                priority: 'HIGH',
                type: 'setup',
                title: 'Import Menu Items',
                description: 'Database has no menu items. Import from Square or create manually.',
                action: 'Execute Square CSV import process'
            });
        }

        if (itemAnalysis.without_location_pricing.length > 0) {
            recommendations.push({
                priority: 'HIGH',
                type: 'data_quality',
                title: 'Complete Location Pricing',
                description: `${itemAnalysis.without_location_pricing.length} items missing location pricing`,
                action: 'Add pricing for all items across all locations'
            });
        }

        if (locationAnalysis.coverage_percentage < 90) {
            recommendations.push({
                priority: 'MEDIUM',
                type: 'data_quality',
                title: 'Improve Location Coverage',
                description: `Only ${locationAnalysis.coverage_percentage.toFixed(1)}% coverage for location pricing`,
                action: 'Complete pricing matrix for all items and locations'
            });
        }

        if (modifiers.length === 0) {
            recommendations.push({
                priority: 'MEDIUM',
                type: 'feature',
                title: 'Implement Modifier System',
                description: 'No modifiers found. Add customization options for menu items.',
                action: 'Implement unified modifier system as documented'
            });
        }

        if (itemAnalysis.without_modifiers.length > items.length * 0.8) {
            recommendations.push({
                priority: 'LOW',
                type: 'enhancement',
                title: 'Add More Modifiers',
                description: 'Most items lack customization options',
                action: 'Add modifiers for customizable items (bowls, smoothies, etc.)'
            });
        }

        // Summary statistics
        const summary = {
            database_health: 'unknown',
            total_records: categories.length + items.length + modifiers.length + itemLocations.length,
            critical_issues: recommendations.filter(r => r.priority === 'HIGH').length,
            warnings: recommendations.filter(r => r.priority === 'MEDIUM').length,
            suggestions: recommendations.filter(r => r.priority === 'LOW').length
        };

        // Determine overall health
        if (summary.critical_issues === 0 && summary.warnings <= 2) {
            summary.database_health = 'GOOD';
        } else if (summary.critical_issues <= 2) {
            summary.database_health = 'FAIR';
        } else {
            summary.database_health = 'POOR';
        }

        const auditReport = {
            timestamp: new Date().toISOString(),
            summary,
            errors: errors.length > 0 ? errors : null,
            categories: categoryAnalysis,
            items: itemAnalysis,
            modifiers: modifierAnalysis,
            locations: locationAnalysis,
            recommendations,
            sample_data: {
                categories: categories.slice(0, 5),
                items: items.slice(0, 5),
                modifiers: modifiers.slice(0, 10),
                locations: locations
            }
        };

        console.log(`Audit complete. Health: ${summary.database_health}, Issues: ${summary.critical_issues} critical, ${summary.warnings} warnings`);

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify(auditReport, null, 2)
        };

    } catch (error) {
        console.error('Audit error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Audit failed', 
                details: error.message,
                timestamp: new Date().toISOString()
            })
        };
    }
};