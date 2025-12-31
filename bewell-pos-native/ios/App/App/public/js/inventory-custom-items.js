// Enhanced Inventory System - Custom Items Management with Auto-Save
// This script adds the ability to save custom items permanently to vendor lists

// Initialize custom items system
function initializeCustomItems() {
    // Get all vendor IDs
    const vendorIds = [
        'vacpak', 'bradyplus', 'hyland', 'gordon', 'webstaurant', 
        'gnarley', 'nuts', 'jennifers', 'faire', 'amazon', 
        'sabbathcoffee', 'greenrock', 'muffits', 'office-inventory', 
        'therapy-equipment', 'additional-distribution'
    ];
    
    // Load saved custom items for each vendor
    vendorIds.forEach(vendorId => {
        loadCustomItems(vendorId);
        enhanceCustomItemInputs(vendorId);
    });
}

// Load saved custom items for a vendor
function loadCustomItems(vendorId) {
    const savedItems = localStorage.getItem(`custom-items-${vendorId}`);
    if (!savedItems) return;
    
    try {
        const items = JSON.parse(savedItems);
        const vendorSection = document.getElementById(vendorId);
        if (!vendorSection) return;
        
        // Find the items container - try both possible class names
        const itemsWrapper = vendorSection.querySelector('.items-wrapper') || 
                           vendorSection.querySelector('.items-grid') ||
                           vendorSection.querySelector('.vendor-items-wrapper');
        if (!itemsWrapper) {
            console.log(`No items wrapper found for ${vendorId}`);
            return;
        }
        
        // Find the first "Additional item" row
        const firstAdditionalRow = Array.from(itemsWrapper.querySelectorAll('.item-row'))
            .find(row => {
                const input = row.querySelector('input[data-type="custom-item"]');
                return input && input.placeholder === "Additional item...";
            });
        
        if (!firstAdditionalRow) return;
        
        // Insert saved custom items before the additional item rows
        items.forEach(item => {
            const newRow = createCustomItemRow(vendorId, item.name, item.unit);
            firstAdditionalRow.parentNode.insertBefore(newRow, firstAdditionalRow);
        });
        
    } catch (error) {
        console.error(`Error loading custom items for ${vendorId}:`, error);
    }
}

// Create a custom item row
function createCustomItemRow(vendorId, itemName, defaultUnit) {
    const row = document.createElement('div');
    row.className = 'item-row saved-custom-item';
    row.innerHTML = `
        <div class="item-name" style="display: flex; align-items: center; justify-content: space-between;">
            <span>${itemName}</span>
            <button class="btn-remove-custom" onclick="removeCustomItem('${vendorId}', '${itemName}')" title="Remove this custom item">
                <i class="fas fa-times"></i>
            </button>
        </div>
        <input type="number" class="quantity-input" data-vendor="${vendorId}" data-item="${itemName}" min="0" max="999" step="1" placeholder="0" value="">
        <input type="text" class="unit-input" placeholder="${defaultUnit || 'enter unit'}" value="">
    `;
    
    // Add event listeners for auto-save
    const quantityInput = row.querySelector('.quantity-input');
    const unitInput = row.querySelector('.unit-input');
    
    quantityInput.addEventListener('input', saveDraft);
    unitInput.addEventListener('change', saveDraft);
    
    return row;
}

// Enhance custom item inputs with auto-save functionality
function enhanceCustomItemInputs(vendorId) {
    const vendorSection = document.getElementById(vendorId);
    if (!vendorSection) return;
    
    // Find all custom item inputs
    const customItemInputs = vendorSection.querySelectorAll('input[data-type="custom-item"]');
    
    customItemInputs.forEach(input => {
        // Get the parent row
        const row = input.closest('.item-row');
        if (!row) return;
        
        // Get associated inputs
        const quantityInput = row.querySelector('input[data-type="custom-qty"]');
        const unitInput = row.querySelector('input[data-type="custom-unit"]');
        
        // Track if this row has been saved
        let isSaved = false;
        
        // Function to check if row should be saved
        const checkAndSave = () => {
            const itemName = input.value.trim();
            const quantity = quantityInput ? quantityInput.value : '';
            
            // If item name is entered and not already saved
            if (itemName && !isSaved) {
                // Automatically save the item
                saveCustomItemAuto(vendorId, input, row);
                isSaved = true;
            }
        };
        
        // Add event listeners for auto-save
        input.addEventListener('blur', checkAndSave);
        input.addEventListener('change', checkAndSave);
        
        // Also save when quantity is entered if item name exists
        if (quantityInput) {
            quantityInput.addEventListener('change', () => {
                if (input.value.trim() && !isSaved) {
                    checkAndSave();
                }
            });
        }
        
        // Visual feedback while typing
        input.addEventListener('input', function() {
            if (this.value.trim() && !isSaved) {
                // Show visual indicator that item will be saved
                row.style.backgroundColor = '#fff9e6'; // Light yellow to indicate pending save
            } else if (!this.value.trim()) {
                row.style.backgroundColor = ''; // Reset if cleared
            }
        });
    });
}

// Auto-save a custom item
function saveCustomItemAuto(vendorId, input, row) {
    const itemName = input.value.trim();
    if (!itemName) return;
    
    // Get the unit input
    const unitInput = row.querySelector('input[data-type="custom-unit"]');
    const unitValue = unitInput ? unitInput.value.trim() : '';
    
    // Load existing custom items
    const savedItems = localStorage.getItem(`custom-items-${vendorId}`);
    const items = savedItems ? JSON.parse(savedItems) : [];
    
    // Check if item already exists
    if (items.some(item => item.name.toLowerCase() === itemName.toLowerCase())) {
        showToast('This item already exists!', 'error');
        return;
    }
    
    // Add new item
    items.push({
        name: itemName,
        unit: unitValue,
        dateAdded: new Date().toISOString()
    });
    
    // Save to localStorage
    localStorage.setItem(`custom-items-${vendorId}`, JSON.stringify(items));
    
    // Create permanent row
    const newRow = createCustomItemRow(vendorId, itemName, unitValue);
    row.parentNode.insertBefore(newRow, row);
    
    // Get quantity from the additional item row
    const qtyInput = row.querySelector('input[data-type="custom-qty"]');
    if (qtyInput && qtyInput.value) {
        // Transfer the quantity to the new row
        const newQtyInput = newRow.querySelector('.quantity-input');
        if (newQtyInput) {
            newQtyInput.value = qtyInput.value;
        }
    }
    
    // Clear the input fields for new entry
    input.value = '';
    if (unitInput) unitInput.value = '';
    if (qtyInput) qtyInput.value = '';
    
    // Reset row styling
    row.style.backgroundColor = '';
    
    // Show subtle success feedback
    newRow.style.animation = 'savedPulse 0.5s ease';
    
    showToast(`"${itemName}" has been saved!`, 'success');
    
    // Save draft to preserve the data
    if (typeof saveDraft === 'function') {
        saveDraft();
    }
}

// Save a custom item manually (kept for compatibility)
function saveCustomItem(vendorId, input, row) {
    saveCustomItemAuto(vendorId, input, row);
}

// Remove a custom item
function removeCustomItem(vendorId, itemName) {
    if (!confirm(`Remove "${itemName}" from the custom items list?`)) return;
    
    // Load existing custom items
    const savedItems = localStorage.getItem(`custom-items-${vendorId}`);
    if (!savedItems) return;
    
    try {
        let items = JSON.parse(savedItems);
        
        // Remove the item
        items = items.filter(item => item.name !== itemName);
        
        // Save updated list
        localStorage.setItem(`custom-items-${vendorId}`, JSON.stringify(items));
        
        // Remove the row from the page
        const vendorSection = document.getElementById(vendorId);
        if (vendorSection) {
            const rows = vendorSection.querySelectorAll('.item-row');
            rows.forEach(row => {
                const nameElement = row.querySelector('.item-name span');
                if (nameElement && nameElement.textContent === itemName) {
                    row.remove();
                }
            });
        }
        
        showToast(`"${itemName}" has been removed.`, 'success');
        
    } catch (error) {
        console.error('Error removing custom item:', error);
        showToast('Error removing item', 'error');
    }
}

// Get vendor display name
function getVendorName(vendorId) {
    const vendorNames = {
        'vacpak': 'VACPAK',
        'bradyplus': 'BRADYPLUS',
        'hyland': 'HYLAND SUPPLY',
        'gordon': 'GORDON FOODS',
        'webstaurant': 'WEBSTAURANT',
        'gnarley': 'GNARLEY',
        'nuts': 'NUTS.COM',
        'jennifers': "JESSICA'S NATURAL FOODS",
        'faire': 'FAIRE',
        'amazon': 'AMAZON BUSINESS',
        'sabbathcoffee': 'SABBATH COFFEE',
        'greenrock': 'GREEN ROCK DISTRIBUTION',
        'muffits': 'MUFFITS',
        'office-inventory': 'OFFICE INVENTORY',
        'therapy-equipment': 'THERAPY EQUIPMENT',
        'additional-distribution': 'ADDITIONAL ITEMS'
    };
    
    return vendorNames[vendorId] || vendorId.toUpperCase();
}

// Show toast notification
function showToast(message, type = 'info') {
    // Remove any existing toasts
    const existingToast = document.querySelector('.toast');
    if (existingToast) {
        existingToast.remove();
    }
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-exclamation-circle' : 'fa-info-circle'}"></i>
        <span>${message}</span>
    `;
    
    document.body.appendChild(toast);
    
    // Remove after 3 seconds
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Export all custom items (for backup/sharing)
function exportCustomItems() {
    const allCustomItems = {};
    const vendorIds = [
        'vacpak', 'bradyplus', 'hyland', 'gordon', 'webstaurant', 
        'gnarley', 'nuts', 'jennifers', 'faire', 'amazon', 
        'sabbathcoffee', 'greenrock', 'muffits', 'office-inventory', 
        'therapy-equipment', 'additional-distribution'
    ];
    
    vendorIds.forEach(vendorId => {
        const savedItems = localStorage.getItem(`custom-items-${vendorId}`);
        if (savedItems) {
            allCustomItems[vendorId] = JSON.parse(savedItems);
        }
    });
    
    // Create and download JSON file
    const dataStr = JSON.stringify(allCustomItems, null, 2);
    const dataBlob = new Blob([dataStr], {type: 'application/json'});
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `custom-items-backup-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
    
    showToast('Custom items exported successfully!', 'success');
}

// Import custom items (from backup)
function importCustomItems(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            
            // Validate data structure
            if (typeof data !== 'object') {
                throw new Error('Invalid file format');
            }
            
            // Import items for each vendor
            Object.keys(data).forEach(vendorId => {
                if (Array.isArray(data[vendorId])) {
                    localStorage.setItem(`custom-items-${vendorId}`, JSON.stringify(data[vendorId]));
                }
            });
            
            showToast('Custom items imported successfully! Please refresh the page.', 'success');
            
            // Reload the page after a short delay
            setTimeout(() => location.reload(), 1500);
            
        } catch (error) {
            showToast('Error importing custom items: ' + error.message, 'error');
        }
    };
    reader.readAsText(file);
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeCustomItems);
} else {
    initializeCustomItems();
}

// Make functions globally available
window.saveCustomItem = saveCustomItem;
window.removeCustomItem = removeCustomItem;
window.exportCustomItems = exportCustomItems;
window.importCustomItems = importCustomItems;