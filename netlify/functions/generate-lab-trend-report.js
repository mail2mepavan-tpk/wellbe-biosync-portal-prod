// Generate Lab Trend Report Function
// Creates comparative HTML report and saves to master_patient_links

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs').promises;
const path = require('path');

// Initialize Supabase client
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Classify trend direction
function classifyTrend(lowGood, highGood, previous, current) {
    if (previous === null || current === null) return 'stable';
    
    const delta = current - previous;
    const percentChange = Math.abs(delta / previous) * 100;
    
    // Consider stable if less than 5% change
    if (percentChange < 5) return 'stable';
    
    if (lowGood) {
        return delta < 0 ? 'improved' : 'worse';
    } else if (highGood) {
        return delta > 0 ? 'improved' : 'worse';
    } else {
        // For markers where middle range is best
        return 'stable';
    }
}

// Format value with appropriate decimal places
function formatValue(value, unit) {
    if (value === null || value === undefined) return '—';
    
    // Integers for certain units
    if (unit && unit.toLowerCase().includes('u/l')) {
        return Math.round(value).toString();
    }
    
    // One decimal for most
    return value.toFixed(1);
}

// Generate category table HTML
function generateCategoryTable(category, markers) {
    const markerRows = markers.map(marker => {
        const latestValue = marker.values[marker.values.length - 1];
        const trendClass = marker.trend === 'improved' ? 'trend-improved' : 
                          marker.trend === 'worse' ? 'trend-worse' : 'trend-stable';
        const trendIcon = marker.trend === 'improved' ? '↓' : 
                         marker.trend === 'worse' ? '↑' : '→';
        
        const valueCells = marker.values.map((val, idx) => {
            if (val === null) return '<td class="value-cell">—</td>';
            
            const inRange = marker.ref_low !== null && marker.ref_high !== null &&
                          val >= marker.ref_low && val <= marker.ref_high;
            const className = inRange ? 'in-range' : 'out-of-range';
            
            return `<td class="value-cell ${className}">${formatValue(val, marker.unit)}</td>`;
        }).join('');
        
        return `
            <tr>
                <td class="test-name">${marker.display_name}</td>
                ${valueCells}
                <td>${marker.unit || '—'}</td>
                <td>${marker.ref_low !== null ? formatValue(marker.ref_low, marker.unit) : '—'} - ${marker.ref_high !== null ? formatValue(marker.ref_high, marker.unit) : '—'}</td>
                <td>
                    <span class="trend-badge ${trendClass}">
                        ${marker.trend} ${trendIcon}
                    </span>
                </td>
            </tr>
        `;
    }).join('');
    
    return `
        <div class="results-table">
            <div class="table-header">
                <h2>${category}</h2>
            </div>
            <table>
                <thead>
                    <tr>
                        <th>Test Name</th>
                        ${marker.dates.map(d => `<th>${new Date(d).toLocaleDateString()}</th>`).join('')}
                        <th>Unit</th>
                        <th>Ref Range</th>
                        <th>Trend</th>
                    </tr>
                </thead>
                <tbody>
                    ${markerRows}
                </tbody>
            </table>
        </div>
    `;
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
        const { patient_id, date_limit = 5, created_by = 'system@bewell.com' } = JSON.parse(event.body);
        
        if (!patient_id) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Patient ID required' })
            };
        }
        
        // 1. Fetch patient info
        const { data: patient, error: patientError } = await supabase
            .from('master_patients')
            .select('first_name, last_name, date_of_birth, patient_id')
            .eq('id', patient_id)
            .single();
            
        if (patientError || !patient) {
            return {
                statusCode: 404,
                body: JSON.stringify({ error: 'Patient not found' })
            };
        }
        
        // 2. Fetch lab results
        const { data: labResults, error: labError } = await supabase
            .from('master_lab_results')
            .select('*')
            .eq('patient_id', patient_id)
            .order('result_date', { ascending: false });
            
        if (labError || !labResults || labResults.length === 0) {
            return {
                statusCode: 404,
                body: JSON.stringify({ error: 'No lab results found' })
            };
        }
        
        // 3. Get unique dates and limit
        const uniqueDates = [...new Set(labResults.map(r => r.result_date))];
        const dates = uniqueDates.slice(0, date_limit).reverse(); // Oldest to newest
        
        // 4. Fetch marker metadata
        const { data: markerMeta } = await supabase
            .from('lab_markers')
            .select('*');
            
        const metaMap = Object.fromEntries((markerMeta || []).map(m => [m.code, m]));
        
        // 5. Organize results by category
        const categorizedResults = {};
        const summaryStats = {
            total: 0,
            improved: 0,
            worse: 0,
            stable: 0
        };
        
        // Group by code
        const byCode = {};
        labResults.forEach(result => {
            if (!result.code || !dates.includes(result.result_date)) return;
            
            if (!byCode[result.code]) {
                byCode[result.code] = {};
            }
            byCode[result.code][result.result_date] = result;
        });
        
        // Process each marker
        Object.entries(byCode).forEach(([code, dateResults]) => {
            const meta = metaMap[code] || { 
                display_name: code, 
                category: 'Other',
                low_good: false,
                high_good: false
            };
            
            const values = dates.map(date => {
                const result = dateResults[date];
                return result ? result.value_numeric : null;
            });
            
            // Calculate trend
            const prevValue = values[values.length - 2];
            const currentValue = values[values.length - 1];
            const trend = classifyTrend(meta.low_good, meta.high_good, prevValue, currentValue);
            
            // Get latest result for reference ranges
            const latestResult = Object.values(dateResults).find(r => r.result_date === dates[dates.length - 1]);
            
            const markerData = {
                code,
                display_name: meta.display_name,
                category: meta.category || 'Other',
                unit: latestResult?.unit || meta.preferred_unit,
                values,
                dates,
                trend,
                ref_low: latestResult?.ref_low ?? meta.ref_low,
                ref_high: latestResult?.ref_high ?? meta.ref_high
            };
            
            // Add to category
            if (!categorizedResults[markerData.category]) {
                categorizedResults[markerData.category] = [];
            }
            categorizedResults[markerData.category].push(markerData);
            
            // Update summary
            summaryStats.total++;
            summaryStats[trend]++;
        });
        
        // 6. Generate HTML
        const reportId = require('crypto').randomUUID();
        const timestamp = new Date().toISOString();
        const reportDate = new Date().toLocaleDateString();
        
        // Read template (in production, this would be stored differently)
        const template = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Lab Trend Report - ${patient.first_name} ${patient.last_name}</title>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #1a1a1a; background: #ffffff; padding: 20px; max-width: 1200px; margin: 0 auto; }
        .header { background: linear-gradient(135deg, #6B46C1 0%, #9333EA 100%); color: white; padding: 30px; border-radius: 12px; margin-bottom: 30px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); }
        .header h1 { font-size: 28px; font-weight: 600; margin-bottom: 10px; }
        .header .subtitle { font-size: 16px; opacity: 0.9; }
        .patient-info { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; margin-bottom: 30px; display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; }
        .info-item { display: flex; flex-direction: column; }
        .info-label { font-size: 12px; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 2px; }
        .info-value { font-size: 16px; font-weight: 500; color: #1e293b; }
        .summary { background: #f0f9ff; border: 1px solid #0ea5e9; border-radius: 8px; padding: 20px; margin-bottom: 30px; }
        .summary h2 { color: #0c4a6e; font-size: 20px; margin-bottom: 15px; }
        .summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 15px; }
        .metric-card { background: white; border-radius: 6px; padding: 12px; text-align: center; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1); }
        .metric-value { font-size: 24px; font-weight: 600; margin-bottom: 4px; }
        .metric-label { font-size: 13px; color: #64748b; }
        .improved { color: #16a34a; }
        .worse { color: #dc2626; }
        .stable { color: #6b7280; }
        .results-table { background: white; border: 1px solid #e5e7eb; border-radius: 8px; overflow: hidden; margin-bottom: 30px; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1); }
        .table-header { background: #f9fafb; padding: 15px 20px; border-bottom: 1px solid #e5e7eb; }
        .table-header h2 { font-size: 18px; color: #374151; }
        table { width: 100%; border-collapse: collapse; }
        th { text-align: left; padding: 12px 20px; background: #f9fafb; font-weight: 600; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; color: #6b7280; border-bottom: 1px solid #e5e7eb; }
        td { padding: 12px 20px; border-bottom: 1px solid #f3f4f6; }
        tr:hover { background: #fafafa; }
        .test-name { font-weight: 500; color: #1f2937; }
        .value-cell { text-align: center; font-family: 'SF Mono', Monaco, monospace; font-size: 14px; }
        .out-of-range { color: #dc2626; font-weight: 600; }
        .in-range { color: #059669; }
        .trend-badge { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: 500; }
        .trend-improved { background: #d1fae5; color: #065f46; }
        .trend-worse { background: #fee2e2; color: #991b1b; }
        .trend-stable { background: #f3f4f6; color: #4b5563; }
        .disclaimer { background: #fef3c7; border: 1px solid #fbbf24; border-radius: 8px; padding: 20px; margin-top: 30px; }
        .disclaimer h3 { color: #92400e; font-size: 16px; margin-bottom: 10px; }
        .disclaimer p { color: #78350f; font-size: 14px; line-height: 1.6; }
        .footer { margin-top: 40px; padding-top: 30px; border-top: 1px solid #e5e7eb; text-align: center; color: #6b7280; font-size: 14px; }
        @media print { body { padding: 0; } .header { break-inside: avoid; } .results-table { break-inside: avoid; } .no-print { display: none; } }
        .print-button { position: fixed; top: 20px; right: 20px; background: #6B46C1; color: white; border: none; padding: 10px 20px; border-radius: 6px; font-weight: 500; cursor: pointer; box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1); transition: all 0.2s; }
        .print-button:hover { background: #553C9A; transform: translateY(-1px); box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15); }
    </style>
</head>
<body>
    <button class="print-button no-print" onclick="window.print()">Print Report</button>
    
    <div class="header">
        <h1>Lab Trend Analysis Report</h1>
        <div class="subtitle">Comprehensive Laboratory Results Comparison</div>
    </div>
    
    <div class="patient-info">
        <div class="info-item">
            <span class="info-label">Patient Name</span>
            <span class="info-value">${patient.first_name} ${patient.last_name}</span>
        </div>
        <div class="info-item">
            <span class="info-label">Patient ID</span>
            <span class="info-value">${patient.patient_id || patient_id.substring(0, 8)}</span>
        </div>
        <div class="info-item">
            <span class="info-label">Report Generated</span>
            <span class="info-value">${reportDate}</span>
        </div>
        <div class="info-item">
            <span class="info-label">Date Range</span>
            <span class="info-value">${new Date(dates[0]).toLocaleDateString()} - ${new Date(dates[dates.length - 1]).toLocaleDateString()}</span>
        </div>
    </div>
    
    <div class="summary">
        <h2>📊 Summary Overview</h2>
        <div class="summary-grid">
            <div class="metric-card">
                <div class="metric-value">${summaryStats.total}</div>
                <div class="metric-label">Total Markers</div>
            </div>
            <div class="metric-card">
                <div class="metric-value improved">${summaryStats.improved}</div>
                <div class="metric-label">Improved</div>
            </div>
            <div class="metric-card">
                <div class="metric-value worse">${summaryStats.worse}</div>
                <div class="metric-label">Need Attention</div>
            </div>
            <div class="metric-card">
                <div class="metric-value stable">${summaryStats.stable}</div>
                <div class="metric-label">Stable</div>
            </div>
        </div>
    </div>
    
    ${Object.entries(categorizedResults)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([category, markers]) => generateCategoryTable(category, markers))
        .join('\n')}
    
    <div class="disclaimer">
        <h3>⚠️ Important Notice</h3>
        <p>
            This report is generated from laboratory test results for tracking purposes only. 
            It is not intended to diagnose, treat, cure, or prevent any disease. 
            Please consult with your healthcare provider for medical interpretation and advice.
            Reference ranges may vary by laboratory and individual factors.
        </p>
    </div>
    
    <div class="footer">
        <p>Generated by Be Well LifeStyle Centers Lab Tracking System</p>
        <p>Report ID: ${reportId} | Generated on ${timestamp}</p>
    </div>
</body>
</html>`;
        
        // 7. Save to storage (for now, we'll save as base64 URL)
        const base64Html = Buffer.from(template).toString('base64');
        const dataUrl = `data:text/html;base64,${base64Html}`;
        
        // 8. Create a more permanent storage solution
        // For now, we'll use a simple approach - in production, use Supabase Storage
        const reportName = `Lab Trend Report - ${dates[dates.length - 1]}`;
        
        // 9. Insert into master_patient_links
        const { error: linkError } = await supabase
            .from('master_patient_links')
            .insert({
                patient_id,
                name: reportName,
                url: dataUrl, // In production, this would be a proper URL
                created_by,
                sort_order: 0
            });
            
        if (linkError) {
            console.error('Failed to save link:', linkError);
        }
        
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                success: true,
                report_id: reportId,
                report_name: reportName,
                url: dataUrl,
                summary: summaryStats,
                message: 'Lab trend report generated successfully'
            })
        };
        
    } catch (error) {
        console.error('Report generation error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ 
                error: 'Failed to generate report',
                details: error.message 
            })
        };
    }
};