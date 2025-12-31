// Test Version - Expense Scanner
// This is completely isolated from your main system

// Global variables
let transactions = [];
let currentTransactionIndex = 0;
let processedTransactions = [];

// Note: In production, we would use Supabase for data storage
// For this test version, everything is in-memory only

// Restaurant keywords for detection
const restaurantKeywords = [
    'RESTAURANT', 'CAFE', 'GRILL', 'KITCHEN', 'DINING', 
    'STEAKHOUSE', 'SUSHI', 'PIZZA', 'DINER', 'BISTRO',
    'BAR', 'TAVERN', 'EATERY', 'FOOD', 'COFFEE'
];

// Known recurring vendors (would be loaded from database in production)
const knownVendors = {
    'ZOOM.US': { type: 'business', description: 'Video conferencing software' },
    'GOOGLE *GSUITE': { type: 'business', description: 'Email and office suite' },
    'VERIZON': { type: 'business', description: 'Business phone service' },
    'NETFLIX': { type: 'personal', description: 'Streaming service' },
    'SPOTIFY': { type: 'personal', description: 'Music streaming' }
};

// Initialize drag and drop
document.addEventListener('DOMContentLoaded', () => {
    const uploadArea = document.getElementById('uploadArea');
    const fileInput = document.getElementById('fileInput');
    
    // Click to upload
    uploadArea.addEventListener('click', () => fileInput.click());
    
    // Drag and drop
    uploadArea.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadArea.classList.add('dragging');
    });
    
    uploadArea.addEventListener('dragleave', () => {
        uploadArea.classList.remove('dragging');
    });
    
    uploadArea.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadArea.classList.remove('dragging');
        
        const file = e.dataTransfer.files[0];
        if (file) {
            handleFileUpload(file);
        }
    });
    
    // File input change
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            handleFileUpload(file);
        }
    });
});

// Handle file upload
async function handleFileUpload(file) {
    console.log('File uploaded:', file.name);
    
    // Show processing section
    document.getElementById('uploadSection').style.display = 'none';
    document.getElementById('processingSection').style.display = 'block';
    
    // Update progress
    updateProgress(10, 'Reading file...');
    
    // For test version, we'll simulate OCR and load sample data
    updateProgress(30, 'Processing file...');
    
    await new Promise(resolve => setTimeout(resolve, 500));
    
    updateProgress(50, 'In production, this would extract text from your statement...');
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    updateProgress(80, 'For testing, loading sample transactions...');
    
    await new Promise(resolve => setTimeout(resolve, 500));
    
    updateProgress(100, 'Complete! Loading sample data for review...');
    
    // For test version, always load sample data
    setTimeout(() => {
        document.getElementById('processingSection').style.display = 'none';
        loadSampleData();
    }, 1000);
}

// Update progress bar
function updateProgress(percent, status) {
    document.getElementById('progressFill').style.width = percent + '%';
    document.getElementById('progressFill').textContent = percent + '%';
    document.getElementById('processingStatus').textContent = status;
}

// Parse transactions from OCR text
function parseTransactions(text) {
    transactions = [];
    
    // Split into lines
    const lines = text.split('\n');
    
    // Common credit card statement patterns
    const patterns = [
        // MM/DD Description Amount
        /(\d{2}\/\d{2})\s+(.+?)\s+\$?([\d,]+\.\d{2})/,
        // MM-DD-YY Description Amount
        /(\d{2}-\d{2}-\d{2})\s+(.+?)\s+\$?([\d,]+\.\d{2})/,
        // Description MM/DD Amount
        /(.+?)\s+(\d{2}\/\d{2})\s+\$?([\d,]+\.\d{2})/
    ];
    
    lines.forEach(line => {
        for (let pattern of patterns) {
            const match = line.match(pattern);
            if (match) {
                let date, vendor, amount;
                
                if (pattern === patterns[2]) {
                    vendor = match[1].trim();
                    date = match[2];
                    amount = match[3];
                } else {
                    date = match[1];
                    vendor = match[2].trim();
                    amount = match[3];
                }
                
                transactions.push({
                    date: date,
                    vendor: vendor.toUpperCase(),
                    amount: parseFloat(amount.replace(',', '')),
                    type: null,
                    description: '',
                    isRestaurant: checkIfRestaurant(vendor),
                    isDuplicate: false
                });
                break;
            }
        }
    });
    
    // Check for duplicates
    checkForDuplicates();
    
    console.log(`Parsed ${transactions.length} transactions`);
}

// Check if vendor is a restaurant
function checkIfRestaurant(vendor) {
    const upperVendor = vendor.toUpperCase();
    return restaurantKeywords.some(keyword => upperVendor.includes(keyword));
}

// Check for duplicate transactions
function checkForDuplicates() {
    transactions.forEach((trans, index) => {
        // Look for same amount within 3 days
        transactions.forEach((other, otherIndex) => {
            if (index !== otherIndex && 
                Math.abs(trans.amount - other.amount) < 0.50 &&
                index < otherIndex) {
                other.isDuplicate = true;
                other.duplicateOf = index;
            }
        });
    });
}

// Load sample data for testing
function loadSampleData() {
    transactions = [
        {
            date: '10/15',
            vendor: 'AMAZON MARKETPLACE',
            amount: 127.43,
            type: null,
            description: '',
            isRestaurant: false,
            isDuplicate: false
        },
        {
            date: '10/16',
            vendor: 'CAPITAL GRILLE',
            amount: 387.22,
            type: null,
            description: '',
            isRestaurant: true,
            isDuplicate: false
        },
        {
            date: '10/17',
            vendor: 'ZOOM.US',
            amount: 14.99,
            type: null,
            description: '',
            isRestaurant: false,
            isDuplicate: false
        },
        {
            date: '10/18',
            vendor: 'OFFICE DEPOT',
            amount: 84.37,
            type: null,
            description: '',
            isRestaurant: false,
            isDuplicate: false
        },
        {
            date: '10/18',
            vendor: 'AMAZON MARKETPLACE',
            amount: 127.43,
            type: null,
            description: '',
            isRestaurant: false,
            isDuplicate: true,
            duplicateOf: 0
        },
        {
            date: '10/19',
            vendor: 'SHELL GAS STATION',
            amount: 45.00,
            type: null,
            description: '',
            isRestaurant: false,
            isDuplicate: false
        },
        {
            date: '10/20',
            vendor: 'STARBUCKS',
            amount: 12.75,
            type: null,
            description: '',
            isRestaurant: true,
            isDuplicate: false
        },
        {
            date: '10/21',
            vendor: 'GOOGLE *GSUITE',
            amount: 12.00,
            type: null,
            description: '',
            isRestaurant: false,
            isDuplicate: false
        }
    ];
    
    // Hide upload section
    document.getElementById('uploadSection').style.display = 'none';
    document.getElementById('processingSection').style.display = 'none';
    
    startReview();
}

// Start the review process
function startReview() {
    currentTransactionIndex = 0;
    processedTransactions = [];
    
    document.getElementById('processingSection').style.display = 'none';
    document.getElementById('reviewSection').style.display = 'block';
    
    displayTransaction();
}

// Display current transaction for review
function displayTransaction() {
    const trans = transactions[currentTransactionIndex];
    
    // Update counter
    document.getElementById('transactionCounter').textContent = 
        `Transaction ${currentTransactionIndex + 1} of ${transactions.length}`;
    
    // Check if vendor is known
    const knownVendor = Object.keys(knownVendors).find(v => 
        trans.vendor.includes(v)
    );
    
    let html = `
        <div class="transaction-card ${trans.isDuplicate ? 'duplicate' : ''}">
            ${trans.isDuplicate ? '<div style="color: #ff6b6b; margin-bottom: 10px;">⚠️ Possible duplicate of earlier transaction</div>' : ''}
            
            <div class="transaction-header">
                <div class="transaction-date">${trans.date}</div>
                <div class="transaction-amount">$${trans.amount.toFixed(2)}</div>
            </div>
            
            <div class="transaction-vendor">${trans.vendor}</div>
    `;
    
    if (knownVendor) {
        // Auto-categorized vendor
        const known = knownVendors[knownVendor];
        html += `
            <div style="background: #e8f5e9; padding: 10px; border-radius: 5px; margin-bottom: 15px;">
                <strong>✓ Auto-categorized:</strong> ${known.type === 'business' ? 'Business' : 'Personal'}<br>
                <strong>Description:</strong> ${known.description}
            </div>
            
            <div class="classification-buttons">
                <button class="classification-btn ${known.type === 'business' ? 'selected' : ''}" 
                        onclick="classifyTransaction('business', true)">
                    Keep as Business
                </button>
                <button class="classification-btn" 
                        onclick="classifyTransaction('personal', true)">
                    Change to Personal
                </button>
            </div>
        `;
        
        trans.type = known.type;
        trans.description = known.description;
        
    } else {
        // Manual classification needed
        html += `
            <div class="classification-buttons">
                <button class="classification-btn" onclick="classifyTransaction('business')">
                    Business
                </button>
                <button class="classification-btn" onclick="classifyTransaction('personal')">
                    Personal
                </button>
            </div>
        `;
    }
    
    html += `
        <input type="text" 
               class="description-input" 
               placeholder="What was this purchase for?" 
               value="${trans.description}"
               onchange="updateDescription(this.value)"
               id="descriptionInput">
    `;
    
    if (trans.isRestaurant) {
        html += `
            <div class="restaurant-fields" id="restaurantFields" ${trans.type === 'business' ? 'style="display:block;"' : ''}>
                <h4>Restaurant/Meal Details</h4>
                <input type="text" 
                       class="description-input" 
                       placeholder="Who attended this meal?"
                       id="attendeesInput">
                <input type="text" 
                       class="description-input" 
                       placeholder="What was the business purpose?"
                       id="purposeInput">
            </div>
        `;
    }
    
    html += `</div>`;
    
    document.getElementById('transactionContainer').innerHTML = html;
    
    // Focus on description input
    setTimeout(() => {
        document.getElementById('descriptionInput').focus();
    }, 100);
}

// Classify transaction
function classifyTransaction(type, isAutoClassified = false) {
    const trans = transactions[currentTransactionIndex];
    trans.type = type;
    
    // Update UI
    document.querySelectorAll('.classification-btn').forEach(btn => {
        btn.classList.remove('selected');
    });
    event.target.classList.add('selected');
    
    // Show restaurant fields if business meal
    if (trans.isRestaurant && type === 'business') {
        document.getElementById('restaurantFields').style.display = 'block';
    } else if (trans.isRestaurant) {
        document.getElementById('restaurantFields').style.display = 'none';
    }
}

// Update description
function updateDescription(value) {
    transactions[currentTransactionIndex].description = value;
}

// Navigate to previous transaction
function previousTransaction() {
    if (currentTransactionIndex > 0) {
        saveCurrentTransaction();
        currentTransactionIndex--;
        displayTransaction();
    }
}

// Navigate to next transaction
function nextTransaction() {
    saveCurrentTransaction();
    
    if (currentTransactionIndex < transactions.length - 1) {
        currentTransactionIndex++;
        displayTransaction();
    } else {
        finishReview();
    }
}

// Save current transaction data
function saveCurrentTransaction() {
    const trans = transactions[currentTransactionIndex];
    
    if (trans.isRestaurant && trans.type === 'business') {
        trans.attendees = document.getElementById('attendeesInput')?.value || '';
        trans.purpose = document.getElementById('purposeInput')?.value || '';
    }
    
    processedTransactions[currentTransactionIndex] = trans;
}

// Finish review and show summary
function finishReview() {
    saveCurrentTransaction();
    
    // Calculate totals
    let businessTotal = 0;
    let personalTotal = 0;
    let duplicateCount = 0;
    
    transactions.forEach(trans => {
        if (trans.type === 'business') {
            businessTotal += trans.amount;
        } else if (trans.type === 'personal') {
            personalTotal += trans.amount;
        }
        
        if (trans.isDuplicate) {
            duplicateCount++;
        }
    });
    
    // Update summary
    document.getElementById('totalCount').textContent = transactions.length;
    document.getElementById('businessTotal').textContent = '$' + businessTotal.toFixed(2);
    document.getElementById('personalTotal').textContent = '$' + personalTotal.toFixed(2);
    document.getElementById('duplicateCount').textContent = duplicateCount;
    
    // Show summary section
    document.getElementById('reviewSection').style.display = 'none';
    document.getElementById('summarySection').style.display = 'block';
}

// Export data to CSV
function exportData() {
    let csv = 'Date,Vendor,Amount,Type,Description,Duplicate,Attendees,Purpose\n';
    
    transactions.forEach(trans => {
        csv += `"${trans.date}","${trans.vendor}",${trans.amount},"${trans.type || ''}","${trans.description || ''}",${trans.isDuplicate ? 'Yes' : 'No'},"${trans.attendees || ''}","${trans.purpose || ''}"\n`;
    });
    
    // Create download link
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'expense-review-' + new Date().toISOString().split('T')[0] + '.csv';
    a.click();
}

// Start over
function startOver() {
    transactions = [];
    currentTransactionIndex = 0;
    processedTransactions = [];
    
    document.getElementById('summarySection').style.display = 'none';
    document.getElementById('uploadSection').style.display = 'block';
    document.getElementById('fileInput').value = '';
}

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (document.getElementById('reviewSection').style.display === 'block') {
        if (e.key === 'b' || e.key === 'B') {
            // Quick key for Business
            document.querySelector('.classification-btn').click();
        } else if (e.key === 'p' || e.key === 'P') {
            // Quick key for Personal
            document.querySelectorAll('.classification-btn')[1].click();
        } else if (e.key === 'Enter' && !e.shiftKey) {
            // Enter to go to next
            e.preventDefault();
            nextTransaction();
        }
    }
});