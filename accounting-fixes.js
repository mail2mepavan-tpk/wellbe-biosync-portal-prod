// Accounting System Fixes - Utility Functions
// This file contains fixes for the BeWell accounting system

// 1. Time Format Conversion - Convert 24-hour time to 12-hour AM/PM format
function convertTo12HourFormat(time24) {
    if (!time24) return '';
    
    // Handle various time formats
    let timeParts;
    if (time24.includes(':')) {
        timeParts = time24.split(':');
    } else if (time24.length === 4) {
        // Handle format like "1430"
        timeParts = [time24.substr(0, 2), time24.substr(2, 2)];
    } else {
        return time24; // Return as-is if format is unknown
    }
    
    let hours = parseInt(timeParts[0]);
    const minutes = timeParts[1];
    let period = 'AM';
    
    if (hours >= 12) {
        period = 'PM';
        if (hours > 12) {
            hours = hours - 12;
        }
    }
    if (hours === 0) {
        hours = 12;
    }
    
    return `${hours}:${minutes} ${period}`;
}

// 2. Sort functionality for tables
function addSortingToTable(tableId, sortableColumns) {
    const table = document.getElementById(tableId);
    if (!table) return;
    
    const headers = table.querySelectorAll('thead th');
    const tbody = table.querySelector('tbody');
    
    sortableColumns.forEach(colIndex => {
        const header = headers[colIndex];
        if (!header) return;
        
        header.style.cursor = 'pointer';
        header.style.userSelect = 'none';
        
        // Add sort indicator
        const sortIndicator = document.createElement('span');
        sortIndicator.style.marginLeft = '5px';
        sortIndicator.innerHTML = '↕';
        header.appendChild(sortIndicator);
        
        let sortOrder = 'asc';
        
        header.addEventListener('click', function() {
            const rows = Array.from(tbody.querySelectorAll('tr'));
            
            rows.sort((a, b) => {
                const aValue = a.cells[colIndex].textContent.trim();
                const bValue = b.cells[colIndex].textContent.trim();
                
                // Handle time sorting
                if (colIndex === 2) { // Assuming time column is index 2
                    const aTime = parseTime(aValue);
                    const bTime = parseTime(bValue);
                    return sortOrder === 'asc' ? aTime - bTime : bTime - aTime;
                }
                
                // Handle service sorting
                if (sortOrder === 'asc') {
                    return aValue.localeCompare(bValue);
                } else {
                    return bValue.localeCompare(aValue);
                }
            });
            
            // Update sort indicator
            headers.forEach((h, i) => {
                const indicator = h.querySelector('span');
                if (indicator) {
                    indicator.innerHTML = i === colIndex ? (sortOrder === 'asc' ? '↑' : '↓') : '↕';
                }
            });
            
            // Toggle sort order
            sortOrder = sortOrder === 'asc' ? 'desc' : 'asc';
            
            // Re-append sorted rows
            rows.forEach(row => tbody.appendChild(row));
        });
    });
}

// Helper function to parse time for sorting
function parseTime(timeStr) {
    if (!timeStr) return 0;
    
    const cleanTime = timeStr.replace(/[^\d:APM]/gi, '').trim();
    const isPM = cleanTime.includes('PM');
    const isAM = cleanTime.includes('AM');
    
    let [hours, minutes] = cleanTime.replace(/[APM]/gi, '').trim().split(':').map(Number);
    
    if (isPM && hours !== 12) hours += 12;
    if (isAM && hours === 12) hours = 0;
    
    return hours * 60 + (minutes || 0);
}

// 3. Fix timeout issue - Implement proper autosave with debouncing
function setupAutosaveField(inputElement, saveCallback, delay = 3000) {
    let timeoutId;
    let lastValue = inputElement.value;
    
    // Save on blur
    inputElement.addEventListener('blur', function() {
        if (timeoutId) clearTimeout(timeoutId);
        if (inputElement.value !== lastValue) {
            saveCallback(inputElement.value);
            lastValue = inputElement.value;
        }
    });
    
    // Save after delay when typing stops
    inputElement.addEventListener('input', function() {
        if (timeoutId) clearTimeout(timeoutId);
        
        timeoutId = setTimeout(() => {
            if (inputElement.value !== lastValue) {
                saveCallback(inputElement.value);
                lastValue = inputElement.value;
            }
        }, delay);
    });
    
    // Prevent form submission on Enter
    inputElement.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            inputElement.blur();
        }
    });
}

// 4. Enhanced data persistence for Daily Accounting Entry
function setupDataPersistence(formId, storageKey) {
    const form = document.getElementById(formId);
    if (!form) return;
    
    // Load saved data on page load
    const savedData = localStorage.getItem(storageKey);
    if (savedData) {
        try {
            const data = JSON.parse(savedData);
            restoreFormData(form, data);
        } catch (e) {
            console.error('Error loading saved data:', e);
        }
    }
    
    // Save data on input change
    form.addEventListener('input', debounce(function() {
        const formData = serializeForm(form);
        localStorage.setItem(storageKey, JSON.stringify(formData));
    }, 1000));
    
    // Add visual indicator when data is saved
    const saveIndicator = document.createElement('div');
    saveIndicator.id = 'save-indicator';
    saveIndicator.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #4CAF50;
        color: white;
        padding: 10px 20px;
        border-radius: 5px;
        display: none;
        z-index: 1000;
    `;
    saveIndicator.textContent = 'Data saved';
    document.body.appendChild(saveIndicator);
}

// Helper function to serialize form data
function serializeForm(form) {
    const data = {};
    const inputs = form.querySelectorAll('input, select, textarea');
    
    inputs.forEach(input => {
        if (input.name) {
            if (input.type === 'checkbox') {
                data[input.name] = input.checked;
            } else if (input.type === 'radio') {
                if (input.checked) {
                    data[input.name] = input.value;
                }
            } else {
                data[input.name] = input.value;
            }
        }
    });
    
    return data;
}

// Helper function to restore form data
function restoreFormData(form, data) {
    Object.keys(data).forEach(key => {
        const input = form.elements[key];
        if (input) {
            if (input.type === 'checkbox') {
                input.checked = data[key];
            } else if (input.type === 'radio') {
                const radios = form.querySelectorAll(`input[name="${key}"]`);
                radios.forEach(radio => {
                    if (radio.value === data[key]) {
                        radio.checked = true;
                    }
                });
            } else {
                input.value = data[key];
            }
        }
    });
}

// Debounce helper function
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// 5. Filter functionality for tables
function addFilterToTable(tableId, filterConfig) {
    const table = document.getElementById(tableId);
    if (!table) return;
    
    const tbody = table.querySelector('tbody');
    const filterContainer = document.createElement('div');
    filterContainer.style.cssText = 'margin-bottom: 15px; display: flex; gap: 15px; align-items: center;';
    
    // Create filters based on config
    filterConfig.forEach(config => {
        const filterWrapper = document.createElement('div');
        filterWrapper.style.cssText = 'display: flex; flex-direction: column; gap: 5px;';
        
        const label = document.createElement('label');
        label.textContent = config.label;
        label.style.cssText = 'font-weight: bold; font-size: 14px;';
        
        const select = document.createElement('select');
        select.style.cssText = 'padding: 5px; border: 1px solid #ddd; border-radius: 4px;';
        
        // Add options
        const defaultOption = document.createElement('option');
        defaultOption.value = '';
        defaultOption.textContent = `All ${config.label}`;
        select.appendChild(defaultOption);
        
        config.options.forEach(opt => {
            const option = document.createElement('option');
            option.value = opt.value;
            option.textContent = opt.text;
            select.appendChild(option);
        });
        
        filterWrapper.appendChild(label);
        filterWrapper.appendChild(select);
        filterContainer.appendChild(filterWrapper);
        
        // Add filter functionality
        select.addEventListener('change', () => applyFilters());
    });
    
    // Insert filter container before table
    table.parentNode.insertBefore(filterContainer, table);
    
    // Apply filters function
    function applyFilters() {
        const rows = Array.from(tbody.querySelectorAll('tr'));
        const filters = Array.from(filterContainer.querySelectorAll('select'));
        
        rows.forEach(row => {
            let shouldShow = true;
            
            filters.forEach((filter, index) => {
                if (filter.value) {
                    const cellValue = row.cells[filterConfig[index].columnIndex].textContent.trim();
                    if (cellValue !== filter.value && !cellValue.includes(filter.value)) {
                        shouldShow = false;
                    }
                }
            });
            
            row.style.display = shouldShow ? '' : 'none';
        });
    }
}

// Export functions for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        convertTo12HourFormat,
        addSortingToTable,
        setupAutosaveField,
        setupDataPersistence,
        addFilterToTable
    };
}