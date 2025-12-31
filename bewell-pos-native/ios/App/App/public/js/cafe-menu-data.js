// Café Menu Data for Customer Interfaces
// This file provides the menu data for customer-facing ordering systems

window.menuData = [
    // BEVERAGES
    {
        id: 'coffee_americano',
        name: 'Americano',
        category: 'beverages',
        description: 'Bold espresso with hot water',
        price_cents: 350,
        available: true,
        modifiers: [
            {
                id: 'size',
                name: 'Size',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'small', name: 'Small (8oz)', price_cents: 0 },
                    { id: 'medium', name: 'Medium (12oz)', price_cents: 50 },
                    { id: 'large', name: 'Large (16oz)', price_cents: 100 }
                ]
            },
            {
                id: 'milk',
                name: 'Milk',
                required: false,
                max_selections: 1,
                options: [
                    { id: 'none', name: 'No Milk', price_cents: 0 },
                    { id: 'whole', name: 'Whole Milk', price_cents: 0 },
                    { id: 'almond', name: 'Almond Milk', price_cents: 50 },
                    { id: 'oat', name: 'Oat Milk', price_cents: 50 },
                    { id: 'coconut', name: 'Coconut Milk', price_cents: 50 }
                ]
            },
            {
                id: 'sweetener',
                name: 'Sweetener',
                required: false,
                max_selections: 3,
                options: [
                    { id: 'none', name: 'No Sweetener', price_cents: 0 },
                    { id: 'sugar', name: 'Sugar', price_cents: 0 },
                    { id: 'stevia', name: 'Stevia', price_cents: 0 },
                    { id: 'honey', name: 'Honey', price_cents: 25 },
                    { id: 'agave', name: 'Agave', price_cents: 25 }
                ]
            }
        ]
    },
    {
        id: 'coffee_latte',
        name: 'Latte',
        category: 'beverages',
        description: 'Espresso with steamed milk and light foam',
        price_cents: 450,
        available: true,
        modifiers: [
            {
                id: 'size',
                name: 'Size',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'small', name: 'Small (8oz)', price_cents: 0 },
                    { id: 'medium', name: 'Medium (12oz)', price_cents: 50 },
                    { id: 'large', name: 'Large (16oz)', price_cents: 100 }
                ]
            },
            {
                id: 'milk',
                name: 'Milk Choice',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'whole', name: 'Whole Milk', price_cents: 0 },
                    { id: 'almond', name: 'Almond Milk', price_cents: 50 },
                    { id: 'oat', name: 'Oat Milk', price_cents: 50 },
                    { id: 'coconut', name: 'Coconut Milk', price_cents: 50 },
                    { id: 'soy', name: 'Soy Milk', price_cents: 50 }
                ]
            },
            {
                id: 'flavor',
                name: 'Flavor',
                required: false,
                max_selections: 2,
                options: [
                    { id: 'vanilla', name: 'Vanilla', price_cents: 50 },
                    { id: 'caramel', name: 'Caramel', price_cents: 50 },
                    { id: 'hazelnut', name: 'Hazelnut', price_cents: 50 },
                    { id: 'cinnamon', name: 'Cinnamon', price_cents: 25 }
                ]
            }
        ]
    },
    {
        id: 'coffee_cappuccino',
        name: 'Cappuccino',
        category: 'beverages',
        description: 'Equal parts espresso, steamed milk, and foam',
        price_cents: 425,
        available: true,
        modifiers: [
            {
                id: 'size',
                name: 'Size',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'small', name: 'Small (6oz)', price_cents: 0 },
                    { id: 'medium', name: 'Medium (8oz)', price_cents: 50 },
                    { id: 'large', name: 'Large (12oz)', price_cents: 100 }
                ]
            },
            {
                id: 'milk',
                name: 'Milk Choice',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'whole', name: 'Whole Milk', price_cents: 0 },
                    { id: 'almond', name: 'Almond Milk', price_cents: 50 },
                    { id: 'oat', name: 'Oat Milk', price_cents: 50 },
                    { id: 'coconut', name: 'Coconut Milk', price_cents: 50 }
                ]
            }
        ]
    },
    {
        id: 'tea_green',
        name: 'Green Tea',
        category: 'beverages',
        description: 'Organic green tea with antioxidants',
        price_cents: 275,
        available: true,
        modifiers: [
            {
                id: 'size',
                name: 'Size',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'small', name: 'Small (8oz)', price_cents: 0 },
                    { id: 'medium', name: 'Medium (12oz)', price_cents: 25 },
                    { id: 'large', name: 'Large (16oz)', price_cents: 50 }
                ]
            },
            {
                id: 'sweetener',
                name: 'Sweetener',
                required: false,
                max_selections: 2,
                options: [
                    { id: 'none', name: 'No Sweetener', price_cents: 0 },
                    { id: 'honey', name: 'Honey', price_cents: 25 },
                    { id: 'stevia', name: 'Stevia', price_cents: 0 },
                    { id: 'lemon', name: 'Lemon', price_cents: 0 }
                ]
            }
        ]
    },
    {
        id: 'smoothie_protein',
        name: 'Protein Power Smoothie',
        category: 'beverages',
        description: 'Banana, berries, protein powder, and almond milk',
        price_cents: 695,
        available: true,
        modifiers: [
            {
                id: 'protein',
                name: 'Protein Type',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'whey', name: 'Whey Protein', price_cents: 0 },
                    { id: 'plant', name: 'Plant Protein', price_cents: 50 },
                    { id: 'collagen', name: 'Collagen Protein', price_cents: 100 }
                ]
            },
            {
                id: 'extras',
                name: 'Add-ons',
                required: false,
                max_selections: 3,
                options: [
                    { id: 'spinach', name: 'Spinach', price_cents: 25 },
                    { id: 'chia', name: 'Chia Seeds', price_cents: 50 },
                    { id: 'maca', name: 'Maca Powder', price_cents: 75 },
                    { id: 'spirulina', name: 'Spirulina', price_cents: 75 }
                ]
            }
        ]
    },

    // FOOD ITEMS
    {
        id: 'sandwich_avocado',
        name: 'Avocado Toast',
        category: 'food',
        description: 'Fresh avocado on artisan bread with sea salt',
        price_cents: 895,
        available: true,
        modifiers: [
            {
                id: 'bread',
                name: 'Bread Choice',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'sourdough', name: 'Sourdough', price_cents: 0 },
                    { id: 'whole_grain', name: 'Whole Grain', price_cents: 0 },
                    { id: 'gluten_free', name: 'Gluten-Free', price_cents: 100 }
                ]
            },
            {
                id: 'toppings',
                name: 'Toppings',
                required: false,
                max_selections: 4,
                options: [
                    { id: 'tomato', name: 'Tomato', price_cents: 50 },
                    { id: 'egg', name: 'Poached Egg', price_cents: 150 },
                    { id: 'feta', name: 'Feta Cheese', price_cents: 100 },
                    { id: 'hemp_seeds', name: 'Hemp Seeds', price_cents: 75 },
                    { id: 'red_pepper', name: 'Red Pepper Flakes', price_cents: 0 }
                ]
            }
        ]
    },
    {
        id: 'salad_quinoa',
        name: 'Quinoa Power Bowl',
        category: 'food',
        description: 'Quinoa, mixed greens, chickpeas, and tahini dressing',
        price_cents: 1295,
        available: true,
        modifiers: [
            {
                id: 'protein',
                name: 'Protein',
                required: false,
                max_selections: 1,
                options: [
                    { id: 'none', name: 'No Protein', price_cents: 0 },
                    { id: 'chicken', name: 'Grilled Chicken', price_cents: 300 },
                    { id: 'salmon', name: 'Grilled Salmon', price_cents: 500 },
                    { id: 'tofu', name: 'Marinated Tofu', price_cents: 200 }
                ]
            },
            {
                id: 'extras',
                name: 'Extra Toppings',
                required: false,
                max_selections: 5,
                options: [
                    { id: 'avocado', name: 'Avocado', price_cents: 150 },
                    { id: 'nuts', name: 'Mixed Nuts', price_cents: 100 },
                    { id: 'seeds', name: 'Pumpkin Seeds', price_cents: 75 },
                    { id: 'dried_fruit', name: 'Dried Cranberries', price_cents: 50 }
                ]
            }
        ]
    },
    {
        id: 'wrap_veggie',
        name: 'Veggie Wrap',
        category: 'food',
        description: 'Hummus, vegetables, and sprouts in a whole wheat wrap',
        price_cents: 995,
        available: true,
        modifiers: [
            {
                id: 'wrap_type',
                name: 'Wrap Type',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'whole_wheat', name: 'Whole Wheat', price_cents: 0 },
                    { id: 'spinach', name: 'Spinach', price_cents: 25 },
                    { id: 'gluten_free', name: 'Gluten-Free', price_cents: 100 }
                ]
            },
            {
                id: 'add_protein',
                name: 'Add Protein',
                required: false,
                max_selections: 1,
                options: [
                    { id: 'none', name: 'No Protein', price_cents: 0 },
                    { id: 'turkey', name: 'Turkey', price_cents: 250 },
                    { id: 'chicken', name: 'Chicken', price_cents: 250 },
                    { id: 'tempeh', name: 'Tempeh', price_cents: 200 }
                ]
            }
        ]
    },

    // SNACKS
    {
        id: 'nuts_mixed',
        name: 'Mixed Nuts',
        category: 'snacks',
        description: 'Organic almonds, walnuts, and cashews',
        price_cents: 495,
        available: true,
        modifiers: [
            {
                id: 'size',
                name: 'Size',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'small', name: 'Small (1oz)', price_cents: 0 },
                    { id: 'large', name: 'Large (2oz)', price_cents: 200 }
                ]
            }
        ]
    },
    {
        id: 'energy_balls',
        name: 'Energy Balls',
        category: 'snacks',
        description: 'Dates, nuts, and coconut rolled into bite-sized balls',
        price_cents: 595,
        available: true,
        modifiers: [
            {
                id: 'flavor',
                name: 'Flavor',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'chocolate', name: 'Chocolate', price_cents: 0 },
                    { id: 'coconut', name: 'Coconut', price_cents: 0 },
                    { id: 'lemon', name: 'Lemon', price_cents: 0 }
                ]
            },
            {
                id: 'quantity',
                name: 'Quantity',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'three', name: '3 Balls', price_cents: 0 },
                    { id: 'six', name: '6 Balls', price_cents: 300 }
                ]
            }
        ]
    },
    {
        id: 'fruit_bowl',
        name: 'Fresh Fruit Bowl',
        category: 'snacks',
        description: 'Seasonal fresh fruit medley',
        price_cents: 695,
        available: true,
        modifiers: [
            {
                id: 'size',
                name: 'Size',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'small', name: 'Small Bowl', price_cents: 0 },
                    { id: 'large', name: 'Large Bowl', price_cents: 200 }
                ]
            },
            {
                id: 'toppings',
                name: 'Toppings',
                required: false,
                max_selections: 3,
                options: [
                    { id: 'yogurt', name: 'Greek Yogurt', price_cents: 100 },
                    { id: 'granola', name: 'Granola', price_cents: 75 },
                    { id: 'honey', name: 'Honey Drizzle', price_cents: 25 },
                    { id: 'mint', name: 'Fresh Mint', price_cents: 0 }
                ]
            }
        ]
    },

    // SUPPLEMENTS
    {
        id: 'vitamin_c',
        name: 'Vitamin C',
        category: 'supplements',
        description: '1000mg Vitamin C tablets for immune support',
        price_cents: 1295,
        available: true,
        modifiers: [
            {
                id: 'quantity',
                name: 'Quantity',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'one_bottle', name: '1 Bottle (60 tablets)', price_cents: 0 },
                    { id: 'two_bottles', name: '2 Bottles (120 tablets)', price_cents: 1200 },
                    { id: 'three_bottles', name: '3 Bottles (180 tablets)', price_cents: 2200 }
                ]
            }
        ]
    },
    {
        id: 'protein_powder',
        name: 'Protein Powder',
        category: 'supplements',
        description: 'Premium whey protein powder for muscle support',
        price_cents: 4995,
        available: true,
        modifiers: [
            {
                id: 'flavor',
                name: 'Flavor',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'vanilla', name: 'Vanilla', price_cents: 0 },
                    { id: 'chocolate', name: 'Chocolate', price_cents: 0 },
                    { id: 'strawberry', name: 'Strawberry', price_cents: 0 },
                    { id: 'unflavored', name: 'Unflavored', price_cents: -200 }
                ]
            },
            {
                id: 'size',
                name: 'Size',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'one_lb', name: '1 lb (16 servings)', price_cents: 0 },
                    { id: 'two_lb', name: '2 lb (32 servings)', price_cents: 3500 },
                    { id: 'five_lb', name: '5 lb (80 servings)', price_cents: 7500 }
                ]
            }
        ]
    },
    {
        id: 'multivitamin',
        name: 'Daily Multivitamin',
        category: 'supplements',
        description: 'Complete daily vitamin and mineral formula',
        price_cents: 2495,
        available: true,
        modifiers: [
            {
                id: 'type',
                name: 'Type',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'mens', name: "Men's Formula", price_cents: 0 },
                    { id: 'womens', name: "Women's Formula", price_cents: 0 },
                    { id: 'seniors', name: 'Senior Formula', price_cents: 200 }
                ]
            },
            {
                id: 'quantity',
                name: 'Quantity',
                required: true,
                max_selections: 1,
                options: [
                    { id: 'one_month', name: '1 Month Supply', price_cents: 0 },
                    { id: 'three_months', name: '3 Month Supply', price_cents: 4500 },
                    { id: 'six_months', name: '6 Month Supply', price_cents: 8000 }
                ]
            }
        ]
    }
];

// Helper function to get items by category
window.getMenuItemsByCategory = function(category) {
    return window.menuData.filter(item => item.category === category && item.available);
};

// Helper function to get item by ID
window.getMenuItemById = function(itemId) {
    return window.menuData.find(item => item.id === itemId);
};

// Helper function to calculate item price with modifiers
window.calculateItemPrice = function(item, selectedModifiers) {
    let totalPrice = item.price_cents;
    
    if (selectedModifiers) {
        Object.values(selectedModifiers).forEach(modifierGroup => {
            if (Array.isArray(modifierGroup)) {
                modifierGroup.forEach(modifier => {
                    totalPrice += modifier.price_cents || 0;
                });
            }
        });
    }
    
    return totalPrice;
};

// Helper function to format price
window.formatPrice = function(cents) {
    return '$' + (cents / 100).toFixed(2);
};