// tt-grocery-from-meals.js - Generate organized grocery list from meal plans
// This is a deterministic parser - no LLM calls

// Food category mappings
const CATEGORY_MAPPINGS = {
    // Produce
    produce: [
        'lettuce', 'tomato', 'cucumber', 'carrot', 'celery', 'broccoli', 'cauliflower',
        'spinach', 'kale', 'cabbage', 'bell pepper', 'pepper', 'onion', 'garlic',
        'potato', 'sweet potato', 'squash', 'zucchini', 'eggplant', 'mushroom',
        'avocado', 'apple', 'banana', 'orange', 'lemon', 'lime', 'berries',
        'strawberry', 'blueberry', 'raspberry', 'grape', 'melon', 'pineapple',
        'herbs', 'basil', 'cilantro', 'parsley', 'mint', 'thyme', 'rosemary'
    ],
    
    // Meat & Eggs
    meatAndEggs: [
        'chicken', 'beef', 'pork', 'lamb', 'turkey', 'fish', 'salmon', 'tuna',
        'shrimp', 'scallop', 'crab', 'lobster', 'egg', 'bacon', 'sausage',
        'ground beef', 'ground turkey', 'steak', 'roast', 'chop', 'breast',
        'thigh', 'wing', 'drumstick', 'ribeye', 'sirloin', 'tenderloin'
    ],
    
    // Dairy
    dairy: [
        'milk', 'cheese', 'yogurt', 'butter', 'cream', 'sour cream', 'cottage cheese',
        'mozzarella', 'cheddar', 'parmesan', 'feta', 'ricotta', 'cream cheese',
        'half and half', 'whey', 'kefir', 'ghee'
    ],
    
    // Pantry
    pantry: [
        'oil', 'olive oil', 'coconut oil', 'avocado oil', 'vinegar', 'salt', 'pepper',
        'spice', 'seasoning', 'flour', 'sugar', 'honey', 'syrup', 'rice', 'pasta',
        'bread', 'tortilla', 'wrap', 'crackers', 'nuts', 'seeds', 'almond', 'walnut',
        'cashew', 'peanut', 'peanut butter', 'almond butter', 'tahini', 'coffee',
        'tea', 'cocoa', 'vanilla', 'baking soda', 'baking powder', 'yeast'
    ],
    
    // Canned & Jarred
    cannedAndJarred: [
        'canned', 'jar', 'tomato sauce', 'tomato paste', 'salsa', 'pickles',
        'olives', 'capers', 'jam', 'jelly', 'preserve', 'soup', 'broth', 'stock',
        'beans', 'chickpeas', 'lentils', 'corn', 'peas'
    ],
    
    // Frozen
    frozen: [
        'frozen', 'ice cream', 'frozen vegetables', 'frozen fruit', 'frozen meals'
    ]
};

// Unit conversion mappings
const UNIT_CONVERSIONS = {
    // Weight
    'lb': { factor: 1, category: 'weight' },
    'lbs': { factor: 1, category: 'weight' },
    'pound': { factor: 1, category: 'weight' },
    'pounds': { factor: 1, category: 'weight' },
    'oz': { factor: 0.0625, category: 'weight' },
    'ounce': { factor: 0.0625, category: 'weight' },
    'ounces': { factor: 0.0625, category: 'weight' },
    'g': { factor: 0.00220462, category: 'weight' },
    'gram': { factor: 0.00220462, category: 'weight' },
    'grams': { factor: 0.00220462, category: 'weight' },
    'kg': { factor: 2.20462, category: 'weight' },
    
    // Volume
    'cup': { factor: 1, category: 'volume' },
    'cups': { factor: 1, category: 'volume' },
    'tbsp': { factor: 0.0625, category: 'volume' },
    'tablespoon': { factor: 0.0625, category: 'volume' },
    'tsp': { factor: 0.0208333, category: 'volume' },
    'teaspoon': { factor: 0.0208333, category: 'volume' },
    'ml': { factor: 0.00422675, category: 'volume' },
    'l': { factor: 4.22675, category: 'volume' },
    
    // Count
    'piece': { factor: 1, category: 'count' },
    'pieces': { factor: 1, category: 'count' },
    'item': { factor: 1, category: 'count' },
    'items': { factor: 1, category: 'count' }
};

// Determine food category
function categorizeIngredient(ingredient) {
    const lowerIngredient = ingredient.toLowerCase();
    
    for (const [category, keywords] of Object.entries(CATEGORY_MAPPINGS)) {
        for (const keyword of keywords) {
            if (lowerIngredient.includes(keyword)) {
                switch (category) {
                    case 'produce': return 'Produce';
                    case 'meatAndEggs': return 'Meat & Eggs';
                    case 'dairy': return 'Dairy';
                    case 'pantry': return 'Pantry';
                    case 'cannedAndJarred': return 'Canned & Jarred';
                    case 'frozen': return 'Frozen';
                }
            }
        }
    }
    
    return 'Other';
}

// Parse quantity and unit
function parseQuantity(qtyString) {
    if (!qtyString) return { amount: 1, unit: 'item' };
    
    const match = qtyString.match(/^([\d.\/]+)\s*(.*)$/);
    if (!match) return { amount: 1, unit: qtyString };
    
    let amount = match[1];
    const unit = match[2] || 'item';
    
    // Handle fractions
    if (amount.includes('/')) {
        const [num, den] = amount.split('/');
        amount = parseFloat(num) / parseFloat(den);
    } else {
        amount = parseFloat(amount);
    }
    
    return { amount: amount || 1, unit: unit.toLowerCase() };
}

// Aggregate quantities
function aggregateQuantities(items) {
    const aggregated = new Map();
    
    for (const item of items) {
        const key = item.item.toLowerCase();
        const { amount, unit } = parseQuantity(item.qty);
        
        if (aggregated.has(key)) {
            const existing = aggregated.get(key);
            
            // Try to add quantities if units match or can be converted
            if (existing.unit === unit) {
                existing.amount += amount;
            } else {
                // For now, just append different units
                existing.qty = `${existing.qty}, ${item.qty}`;
            }
        } else {
            aggregated.set(key, {
                item: item.item,
                amount: amount,
                unit: unit,
                qty: item.qty
            });
        }
    }
    
    // Convert back to array format
    return Array.from(aggregated.values()).map(item => ({
        item: item.item,
        qty: item.amount !== parseFloat(item.qty) ? 
            `${item.amount} ${item.unit}` : item.qty
    }));
}

// Main grocery list generator
function generateGroceryList(mealStructure, dietaryPreference) {
    const allIngredients = [];
    
    // Extract all ingredients from meals
    if (mealStructure.meals && Array.isArray(mealStructure.meals)) {
        for (const meal of mealStructure.meals) {
            if (meal.ingredients && Array.isArray(meal.ingredients)) {
                allIngredients.push(...meal.ingredients);
            }
        }
    }
    
    // Extract ingredients from optional snacks
    if (mealStructure.snack_optional?.ingredients) {
        allIngredients.push(...mealStructure.snack_optional.ingredients);
    }
    
    // Aggregate by ingredient name
    const aggregatedIngredients = aggregateQuantities(allIngredients);
    
    // Categorize ingredients
    const categorized = {
        'Produce': [],
        'Meat & Eggs': [],
        'Dairy': [],
        'Pantry': [],
        'Canned & Jarred': [],
        'Frozen': [],
        'Other': []
    };
    
    for (const ingredient of aggregatedIngredients) {
        const category = categorizeIngredient(ingredient.item);
        categorized[category].push(ingredient);
    }
    
    // Remove empty categories
    const sections = {};
    for (const [category, items] of Object.entries(categorized)) {
        if (items.length > 0) {
            // Sort items alphabetically within each category
            sections[category] = items.sort((a, b) => 
                a.item.toLowerCase().localeCompare(b.item.toLowerCase())
            );
        }
    }
    
    // Add dietary-specific staples if needed
    if (dietaryPreference) {
        addDietaryStaples(sections, dietaryPreference);
    }
    
    return { sections };
}

// Add common staples based on dietary preference
function addDietaryStaples(sections, dietaryPreference) {
    const staples = {
        keto: [
            { category: 'Dairy', items: [
                { item: 'Heavy cream', qty: '1 pint' },
                { item: 'Grass-fed butter', qty: '1 lb' }
            ]},
            { category: 'Pantry', items: [
                { item: 'MCT oil', qty: '1 bottle' },
                { item: 'Almond flour', qty: '1 bag' }
            ]}
        ],
        carnivore: [
            { category: 'Meat & Eggs', items: [
                { item: 'Beef tallow', qty: '1 jar' },
                { item: 'Bone marrow', qty: '2 lbs' }
            ]}
        ],
        vegan: [
            { category: 'Pantry', items: [
                { item: 'Nutritional yeast', qty: '1 container' },
                { item: 'Chia seeds', qty: '1 bag' }
            ]},
            { category: 'Produce', items: [
                { item: 'Fresh herbs bundle', qty: '1 bunch' }
            ]}
        ],
        vegetarian: [
            { category: 'Dairy', items: [
                { item: 'Greek yogurt', qty: '32 oz' }
            ]},
            { category: 'Pantry', items: [
                { item: 'Quinoa', qty: '1 bag' }
            ]}
        ],
        mediterranean: [
            { category: 'Pantry', items: [
                { item: 'Extra virgin olive oil', qty: '1 bottle' },
                { item: 'Kalamata olives', qty: '1 jar' }
            ]},
            { category: 'Dairy', items: [
                { item: 'Feta cheese', qty: '8 oz' }
            ]}
        ]
    };
    
    const dietStaples = staples[dietaryPreference.toLowerCase()];
    if (dietStaples) {
        for (const group of dietStaples) {
            if (!sections[group.category]) {
                sections[group.category] = [];
            }
            
            // Add staples if not already present
            for (const staple of group.items) {
                const exists = sections[group.category].some(
                    item => item.item.toLowerCase() === staple.item.toLowerCase()
                );
                
                if (!exists) {
                    sections[group.category].push(staple);
                }
            }
        }
    }
}

// Handler
exports.handler = async (event) => {
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { meal_structure, dietary_preference } = JSON.parse(event.body);
        
        if (!meal_structure) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Missing meal_structure' })
            };
        }

        const groceryList = generateGroceryList(meal_structure, dietary_preference);

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(groceryList)
        };

    } catch (error) {
        console.error('Error generating grocery list:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message })
        };
    }
};