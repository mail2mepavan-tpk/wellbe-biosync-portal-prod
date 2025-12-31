// Parse Lab Upload Function
// Extracts structured lab results from uploaded files

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase client
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Marker mapping (aliases to canonical codes)
const markerMap = {
    // Cholesterol
    'CHOLESTEROL, TOTAL': 'TC',
    'Cholesterol': 'TC',
    'CHOL': 'TC',
    'LDL CHOLESTEROL': 'LDL_C',
    'LDL Cholesterol': 'LDL_C',
    'LDL CHOLESTEROL, calc.': 'LDL_C',
    'HDL CHOLESTEROL': 'HDL_C',
    'HDL Cholesterol': 'HDL_C',
    'TRIGLYCERIDES': 'TRIG',
    'Triglycerides': 'TRIG',
    
    // Inflammation
    'C-Reactive Protein': 'CRP',
    'CRP, HS': 'CRP_HS',
    'CRP, HS (Cardio)': 'CRP_HS',
    'hs-CRP': 'CRP_HS',
    
    // Thyroid
    'TSH': 'TSH',
    'T4, FREE': 'FT4',
    'Free T4': 'FT4',
    'T3, FREE': 'FT3',
    'Free T3': 'FT3',
    
    // Hormones
    'TESTOSTERONE, TOTAL': 'TT',
    'Testosterone, Total': 'TT',
    'TESTOSTERONE, FREE': 'FT',
    'Free Testosterone': 'FT',
    'ESTRADIOL': 'E2',
    'ESTRADIOL (E2)': 'E2',
    'PROGESTERONE': 'PROG',
    
    // Vitamins
    'Vitamin D, 25-OH, Total': 'VITD',
    'Vitamin D, 25-Hydroxy': 'VITD',
    '25-OH Vitamin D': 'VITD',
    'Vitamin B12': 'B12',
    'B12': 'B12',
    'Folate': 'FOLATE',
    
    // Metabolic
    'GLUCOSE': 'GLUCOSE',
    'Glucose': 'GLUCOSE',
    'HEMOGLOBIN A1C': 'HBA1C',
    'Hemoglobin A1c': 'HBA1C',
    'HbA1c': 'HBA1C',
    'A1C': 'HBA1C',
    'INSULIN': 'INSULIN',
    'Insulin': 'INSULIN',
    
    // Other
    'HOMOCYSTEINE': 'HOMOCYS',
    'Homocysteine': 'HOMOCYS',
    'FERRITIN': 'FERRITIN',
    'Ferritin': 'FERRITIN',
    'CREATININE': 'CREAT',
    'Creatinine': 'CREAT',
};

// Extract date from text
function extractDate(text) {
    // Look for patterns like "Collection Date: 01/15/2025" or "Collected: 1/15/25"
    const patterns = [
        /(?:Collection|Collected|Coll\.?)\s*Date[:\s]+(\d{1,2}\/\d{1,2}\/\d{2,4})/i,
        /Date[:\s]+(\d{1,2}\/\d{1,2}\/\d{2,4})/i,
        /(\d{1,2}\/\d{1,2}\/\d{4})/
    ];
    
    for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match) {
            try {
                const date = new Date(match[1]);
                if (!isNaN(date)) {
                    return date.toISOString().split('T')[0];
                }
            } catch (e) {
                console.error('Date parsing error:', e);
            }
        }
    }
    
    // Default to today if no date found
    return new Date().toISOString().split('T')[0];
}

// Parse a single line of lab results
function parseLabLine(line) {
    // Remove extra whitespace
    line = line.trim();
    if (!line) return null;
    
    // Pattern: "Test Name    Value    Unit    (RefLow-RefHigh)    Flag"
    // Example: "LDL Cholesterol    163    mg/dL    (0-100)    H"
    const patterns = [
        // With reference range and flag
        /^(.+?)\s{2,}([<>]?\d+\.?\d*)\s+(\S+)\s+\((\d+\.?\d*)\s*-\s*(\d+\.?\d*)\)\s*([HLN]*)$/,
        // With reference range, no flag
        /^(.+?)\s{2,}([<>]?\d+\.?\d*)\s+(\S+)\s+\((\d+\.?\d*)\s*-\s*(\d+\.?\d*)\)$/,
        // No reference range
        /^(.+?)\s{2,}([<>]?\d+\.?\d*)\s+(\S+)$/,
        // Simple format
        /^(.+?):\s*([<>]?\d+\.?\d*)\s*(\S+)?$/
    ];
    
    for (const pattern of patterns) {
        const match = line.match(pattern);
        if (match) {
            const rawName = match[1].trim();
            const valueText = match[2];
            const valueNumeric = parseFloat(valueText.replace(/[<>]/g, ''));
            const unit = match[3] || '';
            const refLow = match[4] ? parseFloat(match[4]) : null;
            const refHigh = match[5] ? parseFloat(match[5]) : null;
            const flag = match[6] || null;
            
            return {
                raw_name: rawName,
                value_text: valueText,
                value_numeric: valueNumeric,
                unit: unit,
                ref_low: refLow,
                ref_high: refHigh,
                flag: flag
            };
        }
    }
    
    return null;
}

// Main handler
exports.handler = async (event) => {
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { patient_id, upload_id, text_content, file_name, parse_with_ai = false } = JSON.parse(event.body);
        
        if (!patient_id || !text_content) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Missing required fields' })
            };
        }
        
        // Extract date from content
        const resultDate = extractDate(text_content);
        
        // Parse the text content
        const lines = text_content.split(/\r?\n/);
        const results = [];
        const unparsedLines = [];
        
        for (const line of lines) {
            const parsed = parseLabLine(line);
            if (parsed) {
                // Try to find canonical code
                const code = markerMap[parsed.raw_name] || null;
                
                results.push({
                    patient_id,
                    upload_id,
                    result_date: resultDate,
                    raw_name: parsed.raw_name,
                    code: code,
                    value_numeric: parsed.value_numeric,
                    value_text: parsed.value_text,
                    unit: parsed.unit,
                    ref_low: parsed.ref_low,
                    ref_high: parsed.ref_high,
                    flag: parsed.flag,
                    parsed_json: parsed
                });
            } else if (line.trim() && !line.match(/^(Page|Patient|Date|Provider|Laboratory)/i)) {
                // Track lines we couldn't parse (might need AI)
                unparsedLines.push(line);
            }
        }
        
        // If we have results, insert them
        if (results.length > 0) {
            const { data, error } = await supabase
                .from('master_lab_results')
                .insert(results);
                
            if (error) {
                console.error('Insert error:', error);
                return {
                    statusCode: 500,
                    body: JSON.stringify({ error: 'Failed to save results' })
                };
            }
        }
        
        // If there are many unparsed lines and AI is requested, we could send to Claude
        let aiParsed = 0;
        if (parse_with_ai && unparsedLines.length > 5) {
            // TODO: Send unparsedLines to Claude for structured extraction
            // For now, just log them
            console.log('Unparsed lines that might need AI:', unparsedLines);
        }
        
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                success: true,
                parsed: results.length,
                unparsed: unparsedLines.length,
                ai_parsed: aiParsed,
                result_date: resultDate,
                message: `Successfully parsed ${results.length} lab results`
            })
        };
        
    } catch (error) {
        console.error('Parse error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ 
                error: 'Internal server error',
                details: error.message 
            })
        };
    }
};