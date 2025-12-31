// process-expense-ocr.js
// Netlify Function to handle OCR processing for credit card statements
// Uses Google Vision API for accurate text extraction

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

// Google Vision API setup
const vision = require('@google-cloud/vision');

// Initialize Vision client
// For Netlify, we need to pass credentials directly
const visionClient = new vision.ImageAnnotatorClient({
    credentials: JSON.parse(process.env.GOOGLE_VISION_CREDENTIALS || '{}')
});

exports.handler = async (event, context) => {
    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { fileUrl, statementId } = JSON.parse(event.body);

        if (!fileUrl || !statementId) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Missing fileUrl or statementId' })
            };
        }

        console.log('Processing OCR for statement:', statementId);

        // Update statement status to processing
        await supabase
            .from('expense_tracking.statements')
            .update({ ocr_status: 'processing' })
            .eq('id', statementId);

        // Perform OCR using Google Vision API
        const [result] = await visionClient.documentTextDetection(fileUrl);
        const fullText = result.fullTextAnnotation;
        
        if (!fullText) {
            throw new Error('No text found in document');
        }

        // Extract structured data from OCR result
        const extractedData = {
            text: fullText.text,
            pages: fullText.pages.length,
            confidence: calculateConfidence(fullText),
            blocks: extractTextBlocks(fullText)
        };

        // Parse transactions from the extracted text
        const transactions = parseTransactions(fullText.text);

        // Save OCR result and update status
        const { error: updateError } = await supabase
            .from('expense_tracking.statements')
            .update({
                ocr_status: 'completed',
                ocr_result: extractedData,
                processed_at: new Date().toISOString()
            })
            .eq('id', statementId);

        if (updateError) {
            throw updateError;
        }

        // Insert parsed transactions
        if (transactions.length > 0) {
            const transactionRecords = transactions.map(trans => ({
                statement_id: statementId,
                transaction_date: trans.date,
                vendor_raw: trans.vendor,
                amount: trans.amount,
                confidence_score: trans.confidence,
                is_restaurant: checkIfRestaurant(trans.vendor)
            }));

            const { error: insertError } = await supabase
                .from('expense_tracking.transactions')
                .insert(transactionRecords);

            if (insertError) {
                console.error('Error inserting transactions:', insertError);
            }
        }

        return {
            statusCode: 200,
            body: JSON.stringify({
                success: true,
                transactionCount: transactions.length,
                transactions: transactions
            })
        };

    } catch (error) {
        console.error('OCR processing error:', error);

        // Update statement status to error
        if (event.body) {
            const { statementId } = JSON.parse(event.body);
            await supabase
                .from('expense_tracking.statements')
                .update({ ocr_status: 'error' })
                .eq('id', statementId);
        }

        return {
            statusCode: 500,
            body: JSON.stringify({ 
                error: 'OCR processing failed',
                details: error.message 
            })
        };
    }
};

// Calculate overall confidence score
function calculateConfidence(fullText) {
    let totalConfidence = 0;
    let wordCount = 0;

    fullText.pages.forEach(page => {
        page.blocks.forEach(block => {
            block.paragraphs.forEach(paragraph => {
                paragraph.words.forEach(word => {
                    totalConfidence += word.confidence || 0;
                    wordCount++;
                });
            });
        });
    });

    return wordCount > 0 ? (totalConfidence / wordCount) : 0;
}

// Extract text blocks for structured parsing
function extractTextBlocks(fullText) {
    const blocks = [];
    
    fullText.pages.forEach(page => {
        page.blocks.forEach(block => {
            const blockText = block.paragraphs.map(p => 
                p.words.map(w => 
                    w.symbols.map(s => s.text).join('')
                ).join(' ')
            ).join('\n');
            
            blocks.push({
                text: blockText,
                confidence: block.confidence
            });
        });
    });
    
    return blocks;
}

// Parse transactions from OCR text
function parseTransactions(text) {
    const transactions = [];
    const lines = text.split('\n');
    
    // Common credit card statement patterns
    const patterns = [
        // MM/DD Vendor Amount
        /(\d{1,2}\/\d{1,2})\s+(.+?)\s+\$?([\d,]+\.\d{2})$/,
        // MM-DD-YY Vendor Amount
        /(\d{1,2}-\d{1,2}-\d{2})\s+(.+?)\s+\$?([\d,]+\.\d{2})$/,
        // DD MMM Vendor Amount
        /(\d{1,2}\s+\w{3})\s+(.+?)\s+\$?([\d,]+\.\d{2})$/,
        // Vendor MM/DD Amount
        /^(.+?)\s+(\d{1,2}\/\d{1,2})\s+\$?([\d,]+\.\d{2})$/,
        // With reference numbers: MM/DD Reference Vendor Amount
        /(\d{1,2}\/\d{1,2})\s+\d{23}\s+(.+?)\s+\$?([\d,]+\.\d{2})$/
    ];
    
    lines.forEach((line, index) => {
        // Clean the line
        const cleanLine = line.trim();
        if (!cleanLine) return;
        
        // Try each pattern
        for (let pattern of patterns) {
            const match = cleanLine.match(pattern);
            if (match) {
                let date, vendor, amount;
                
                // Extract based on pattern
                if (pattern === patterns[3]) {
                    // Vendor Date Amount pattern
                    vendor = match[1].trim();
                    date = match[2];
                    amount = match[3];
                } else {
                    // Date Vendor Amount pattern
                    date = match[1];
                    vendor = match[2].trim();
                    amount = match[3];
                }
                
                // Clean up vendor name
                vendor = cleanVendorName(vendor);
                
                // Parse amount
                const amountValue = parseFloat(amount.replace(/,/g, ''));
                
                // Add transaction
                transactions.push({
                    date: parseDate(date),
                    vendor: vendor,
                    amount: amountValue,
                    confidence: 0.95, // High confidence for pattern matches
                    lineNumber: index + 1
                });
                
                break; // Found a match, move to next line
            }
        }
    });
    
    // Check for duplicates
    checkForDuplicates(transactions);
    
    return transactions;
}

// Clean vendor name
function cleanVendorName(vendor) {
    // Remove extra spaces
    vendor = vendor.replace(/\s+/g, ' ').trim();
    
    // Remove trailing reference numbers
    vendor = vendor.replace(/\s+\d{4,}$/, '');
    
    // Remove common suffixes
    vendor = vendor.replace(/\s+(LLC|INC|CO|CORP)\.?$/i, '');
    
    // Standardize some common vendors
    const vendorMap = {
        'AMZN MKTP': 'AMAZON MARKETPLACE',
        'AMAZN': 'AMAZON',
        'WM SUPERCENTER': 'WALMART',
        'TARGET T-': 'TARGET',
        'GOOGLE *': 'GOOGLE',
        'MSFT *': 'MICROSOFT'
    };
    
    for (let [pattern, replacement] of Object.entries(vendorMap)) {
        if (vendor.includes(pattern)) {
            return replacement;
        }
    }
    
    return vendor;
}

// Parse various date formats
function parseDate(dateStr) {
    const currentYear = new Date().getFullYear();
    
    // MM/DD format - assume current year
    if (/^\d{1,2}\/\d{1,2}$/.test(dateStr)) {
        const [month, day] = dateStr.split('/');
        return `${currentYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    
    // MM-DD-YY format
    if (/^\d{1,2}-\d{1,2}-\d{2}$/.test(dateStr)) {
        const [month, day, year] = dateStr.split('-');
        const fullYear = parseInt('20' + year);
        return `${fullYear}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    
    // DD MMM format
    if (/^\d{1,2}\s+\w{3}$/.test(dateStr)) {
        const [day, monthStr] = dateStr.split(/\s+/);
        const months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 
                       'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
        const month = months.indexOf(monthStr.toUpperCase()) + 1;
        return `${currentYear}-${month.toString().padStart(2, '0')}-${day.padStart(2, '0')}`;
    }
    
    return null; // Unable to parse
}

// Check if vendor is a restaurant
function checkIfRestaurant(vendor) {
    const restaurantKeywords = [
        'RESTAURANT', 'CAFE', 'COFFEE', 'GRILL', 'KITCHEN', 
        'DINING', 'STEAKHOUSE', 'SUSHI', 'PIZZA', 'DINER', 
        'BISTRO', 'BAR', 'TAVERN', 'EATERY', 'FOOD',
        'BURGER', 'SANDWICH', 'DELI', 'BAKERY', 'DONUT'
    ];
    
    const upperVendor = vendor.toUpperCase();
    return restaurantKeywords.some(keyword => upperVendor.includes(keyword));
}

// Check for duplicate transactions
function checkForDuplicates(transactions) {
    transactions.forEach((trans, index) => {
        // Look for same amount within 3 transactions
        for (let i = Math.max(0, index - 3); i < index; i++) {
            const other = transactions[i];
            if (Math.abs(trans.amount - other.amount) < 0.01 &&
                trans.vendor === other.vendor) {
                trans.isDuplicate = true;
                trans.duplicateOf = i;
            }
        }
    });
}