// Lab Test Helper Functions for BioSync Portal
// Uses the lab test catalog to provide test information and pricing

class LabTestHelper {
    constructor() {
        this.catalog = null;
        this.loadCatalog();
    }

    async loadCatalog() {
        try {
            const response = await fetch('/data/lab-test-catalog.json');
            this.catalog = await response.json();
        } catch (error) {
            console.error('Failed to load lab test catalog:', error);
        }
    }

    // Get all tests in a specific category
    getTestsByCategory(category) {
        if (!this.catalog) return [];
        
        const categoryKey = category.toLowerCase().replace(/\s+/g, '_');
        return this.catalog.tests[categoryKey] || [];
    }

    // Get test details by code
    getTestByCode(code) {
        if (!this.catalog) return null;
        
        for (const category of Object.values(this.catalog.tests)) {
            if (category[code]) {
                return category[code];
            }
        }
        return null;
    }

    // Format price for display (only shows if price is set)
    formatPrice(price) {
        if (!price || price === null) return 'Contact for pricing';
        return `$${price.toFixed(2)}`;
    }

    // Get retail price with markup
    getRetailPrice(costPrice, markupPercentage = 50) {
        if (!costPrice || costPrice === null) return null;
        return costPrice * (1 + markupPercentage / 100);
    }

    // Generate test selection HTML
    generateTestSelectionHTML() {
        if (!this.catalog) return '<p>Loading test catalog...</p>';
        
        let html = '<div class="lab-test-categories">';
        
        for (const [categoryKey, tests] of Object.entries(this.catalog.tests)) {
            const categoryName = categoryKey.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
            
            html += `
                <div class="test-category-section">
                    <h3>${categoryName}</h3>
                    <div class="test-grid">
            `;
            
            for (const [testCode, test] of Object.entries(tests)) {
                const retailPrice = test.retailPrice || this.getRetailPrice(test.costPrice);
                
                html += `
                    <div class="test-item-card" data-test-code="${testCode}">
                        <div class="test-name">${test.name}</div>
                        <div class="test-code">${test.code}</div>
                        ${test.turnaround ? `<div class="test-turnaround">${test.turnaround}</div>` : ''}
                        <div class="test-price">${this.formatPrice(retailPrice)}</div>
                        ${test.requiresFasting ? '<div class="fasting-required">🚫 Fasting Required</div>' : ''}
                        ${test.components ? `
                            <div class="test-components">
                                <small>Includes: ${test.components.slice(0, 3).join(', ')}${test.components.length > 3 ? '...' : ''}</small>
                            </div>
                        ` : ''}
                        <button class="add-test-btn" onclick="addTestToOrder('${testCode}')">
                            <i class="fas fa-plus"></i> Add to Order
                        </button>
                    </div>
                `;
            }
            
            html += `
                    </div>
                </div>
            `;
        }
        
        html += '</div>';
        return html;
    }

    // Get recommended tests based on patient goals
    getRecommendedTests(patientGoals = []) {
        const recommendations = [];
        
        // Map goals to recommended tests
        const goalTestMap = {
            'weight_loss': ['CMP', 'LIPID', 'THYROID_BASIC', 'HBA1C', 'INSULIN_FASTING'],
            'muscle_gain': ['CBC', 'CMP', 'TESTO_FREE_TOTAL', 'IGF1', 'VIT_D'],
            'energy': ['CBC', 'THYROID_COMPLETE', 'VIT_B12', 'FERRITIN', 'CORTISOL'],
            'anti_aging': ['ANTI_AGING', 'IGF1', 'DHEA_S', 'HS_CRP'],
            'hormone_optimization': ['HORMONE_OPTIMIZATION', 'TESTO_FREE_TOTAL', 'ESTRADIOL', 'DHEA_S'],
            'general_health': ['EXECUTIVE_HEALTH', 'CBC', 'CMP', 'LIPID', 'VIT_D']
        };
        
        patientGoals.forEach(goal => {
            const tests = goalTestMap[goal.toLowerCase().replace(/\s+/g, '_')] || [];
            tests.forEach(testCode => {
                if (!recommendations.includes(testCode)) {
                    recommendations.push(testCode);
                }
            });
        });
        
        return recommendations;
    }

    // Calculate total cost for multiple tests
    calculateOrderTotal(testCodes = []) {
        let total = 0;
        
        testCodes.forEach(code => {
            const test = this.getTestByCode(code);
            if (test) {
                const retailPrice = test.retailPrice || this.getRetailPrice(test.costPrice);
                if (retailPrice) {
                    total += retailPrice;
                }
            }
        });
        
        // Add collection fee
        if (testCodes.length > 0 && this.catalog.collectionFees.standard) {
            total += this.catalog.collectionFees.standard;
        }
        
        return total;
    }

    // Generate order summary
    generateOrderSummary(testCodes = []) {
        let html = '<div class="order-summary">';
        html += '<h3>Order Summary</h3>';
        
        if (testCodes.length === 0) {
            html += '<p>No tests selected</p>';
        } else {
            html += '<table class="order-table">';
            html += '<thead><tr><th>Test</th><th>Turnaround</th><th>Price</th></tr></thead>';
            html += '<tbody>';
            
            let subtotal = 0;
            
            testCodes.forEach(code => {
                const test = this.getTestByCode(code);
                if (test) {
                    const retailPrice = test.retailPrice || this.getRetailPrice(test.costPrice);
                    const price = retailPrice || 0;
                    subtotal += price;
                    
                    html += `
                        <tr>
                            <td>${test.name}</td>
                            <td>${test.turnaround || 'Standard'}</td>
                            <td>${this.formatPrice(retailPrice)}</td>
                        </tr>
                    `;
                }
            });
            
            // Add collection fee
            if (this.catalog.collectionFees.standard) {
                html += `
                    <tr>
                        <td>Collection Fee</td>
                        <td>-</td>
                        <td>${this.formatPrice(this.catalog.collectionFees.standard)}</td>
                    </tr>
                `;
                subtotal += this.catalog.collectionFees.standard;
            }
            
            html += '</tbody>';
            html += `
                <tfoot>
                    <tr class="total-row">
                        <td colspan="2"><strong>Total</strong></td>
                        <td><strong>${this.formatPrice(subtotal)}</strong></td>
                    </tr>
                </tfoot>
            `;
            html += '</table>';
            
            // Add fasting notice if needed
            const fastingRequired = testCodes.some(code => {
                const test = this.getTestByCode(code);
                return test && test.requiresFasting;
            });
            
            if (fastingRequired) {
                html += '<div class="fasting-notice">⚠️ One or more tests require 12-hour fasting</div>';
            }
        }
        
        html += '</div>';
        return html;
    }
}

// Initialize global instance
window.labTestHelper = new LabTestHelper();

// Helper function for adding tests to order
window.addTestToOrder = function(testCode) {
    // This would be implemented in the actual ordering page
    console.log('Adding test to order:', testCode);
    
    // Trigger custom event that the ordering page can listen to
    window.dispatchEvent(new CustomEvent('labTestAdded', { 
        detail: { testCode } 
    }));
};