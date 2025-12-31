/**
 * Dr. Bio Email Parser and Template System
 * Converts plain text or structured data into normalized payload
 * Supports both plain text and HTML output
 */

// House style constants
export const HOUSE_STYLE = {
    dateFormat: 'MMMM D, YYYY', // September 12, 2025
    phone: '248-792-6570',
    phoneLink: 'tel:12487926570',
    noEmojis: true,
    sectionOrder: [
        'greeting',
        'keyFindings',
        'goodMarkers',
        'recommendations',
        'services',
        'recheck',
        'footer'
    ]
};

// Section headers for parsing
const SECTION_HEADERS = {
    KEY_FINDINGS: /^key findings/i,
    GOOD_MARKERS: /(also looking good|looking good)/i,
    DR_BIO_REC: /^dr\.?\s*bio'?s?\s*recommendations/i,
    IMMEDIATE: /^immediate actions?/i,
    LIFESTYLE: /^lifestyle modifications?/i,
    SUPPLEMENTS: /^supplement protocol/i,
    SERVICES: /^recommended.*services/i,
    RECHECK: /^recheck/i,
    SCHEDULE: /^schedule/i
};

/**
 * Initialize empty payload with defaults
 */
function initializePayload(defaults = {}) {
    return {
        patient: {
            first_name: defaults.patient?.first_name || '',
            last_name: defaults.patient?.last_name || '',
            email: defaults.patient?.email || ''
        },
        lab: {
            date: defaults.lab?.date || new Date().toISOString(),
            collected_at_pretty: '', // Will be formatted
            vendor: defaults.lab?.vendor || 'Dr. Bio AI Analysis',
            type: defaults.lab?.type || 'AI Lab Analysis'
        },
        summary: {
            attention_markers: [],
            good_markers: []
        },
        plan: {
            immediate: [],
            movement: [],
            nutrition: [],
            sleep: null,
            supplements: []
        },
        services: [],
        recheck: [],
        meta: {
            phone: HOUSE_STYLE.phone,
            phoneLink: HOUSE_STYLE.phoneLink
        },
        generated_at: '', // Will be formatted
        currentYear: new Date().getFullYear()
    };
}

/**
 * Parse plain text into normalized payload
 */
export function parseToPayload(plainText, defaults = {}) {
    const payload = initializePayload(defaults);
    let currentSection = null;
    
    // Split text into lines and process
    const lines = plainText
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(line => line.length > 0);
    
    for (const rawLine of lines) {
        const line = rawLine.replace(/\s+/g, ' ');
        
        // Check for section headers
        if (SECTION_HEADERS.KEY_FINDINGS.test(line)) {
            currentSection = 'KEY_FINDINGS';
            continue;
        }
        if (SECTION_HEADERS.GOOD_MARKERS.test(line)) {
            currentSection = 'GOOD_MARKERS';
            continue;
        }
        if (SECTION_HEADERS.DR_BIO_REC.test(line)) {
            currentSection = 'RECOMMENDATIONS';
            continue;
        }
        if (SECTION_HEADERS.IMMEDIATE.test(line)) {
            currentSection = 'IMMEDIATE';
            continue;
        }
        if (SECTION_HEADERS.LIFESTYLE.test(line)) {
            currentSection = 'LIFESTYLE';
            continue;
        }
        if (SECTION_HEADERS.SUPPLEMENTS.test(line)) {
            currentSection = 'SUPPLEMENTS';
            continue;
        }
        if (SECTION_HEADERS.SERVICES.test(line)) {
            currentSection = 'SERVICES';
            continue;
        }
        if (SECTION_HEADERS.RECHECK.test(line)) {
            currentSection = 'RECHECK';
            continue;
        }
        if (SECTION_HEADERS.SCHEDULE.test(line)) {
            const phoneMatch = line.match(/[\d-]+/);
            if (phoneMatch) {
                payload.meta.phone = phoneMatch[0];
                payload.meta.phoneLink = `tel:${phoneMatch[0].replace(/\D/g, '')}`;
            }
            continue;
        }
        
        // Process content based on current section
        switch (currentSection) {
            case 'KEY_FINDINGS':
                parseKeyFinding(line, payload);
                break;
            case 'GOOD_MARKERS':
                payload.summary.good_markers.push(line.replace(/^-\s*/, ''));
                break;
            case 'IMMEDIATE':
                payload.plan.immediate.push(line.replace(/^-\s*/, ''));
                break;
            case 'LIFESTYLE':
                parseLifestyleItem(line, payload);
                break;
            case 'SUPPLEMENTS':
                payload.plan.supplements.push(line.replace(/^-\s*/, ''));
                break;
            case 'SERVICES':
                parseService(line, payload);
                break;
            case 'RECHECK':
                payload.recheck.push(line.replace(/^-\s*/, ''));
                break;
        }
    }
    
    return finalizeDatesAndDefaults(payload);
}

/**
 * Parse key finding line
 */
function parseKeyFinding(line, payload) {
    // Remove leading dash
    line = line.replace(/^-\s*/, '');
    
    // Pattern 1: Label — note
    const dashMatch = line.match(/^([^—]+)\s*—\s*(.+)$/);
    if (dashMatch) {
        payload.summary.attention_markers.push({
            label: dashMatch[1].trim(),
            note: dashMatch[2].trim()
        });
        return;
    }
    
    // Pattern 2: Label: value — note
    const colonMatch = line.match(/^([^:]+):\s*([^—]+)\s*—\s*(.+)$/);
    if (colonMatch) {
        payload.summary.attention_markers.push({
            label: colonMatch[1].trim(),
            value: colonMatch[2].trim(),
            note: colonMatch[3].trim()
        });
        return;
    }
    
    // Default: just label
    payload.summary.attention_markers.push({ label: line });
}

/**
 * Parse lifestyle modification item
 */
function parseLifestyleItem(line, payload) {
    const cleanLine = line.replace(/^-\s*/, '');
    const lowerLine = cleanLine.toLowerCase();
    
    // Categorize based on content
    if (lowerLine.includes('sleep') || lowerLine.includes('hours')) {
        payload.plan.sleep = cleanLine;
    } else if (/walk|steps|minutes|activity|cardio|strength|exercise|physical|training/.test(lowerLine)) {
        payload.plan.movement.push(cleanLine);
    } else {
        payload.plan.nutrition.push(cleanLine);
    }
}

/**
 * Parse service line
 */
function parseService(line, payload) {
    line = line.replace(/^-\s*/, '');
    const colonMatch = line.match(/^([^:]+):\s*(.+)$/);
    
    if (colonMatch) {
        payload.services.push({
            name: colonMatch[1].trim(),
            desc: colonMatch[2].trim()
        });
    } else {
        payload.services.push({
            name: line,
            desc: ''
        });
    }
}

/**
 * Format dates and apply defaults
 */
function finalizeDatesAndDefaults(payload) {
    // Format lab date
    const labDate = new Date(payload.lab.date);
    payload.lab.collected_at_pretty = formatDate(labDate);
    
    // Format generation date
    payload.generated_at = formatDate(new Date());
    
    return payload;
}

/**
 * Format date according to house style
 */
function formatDate(date) {
    const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];
    
    return `${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

/**
 * Generate plain text email from payload (with bullets)
 */
export function generatePlainText(payload) {
    let text = `Dr. Bio Lab Analysis
Personalized insights from your recent lab work

Hello ${payload.patient.first_name},

Dr. Bio has analyzed your lab results from ${payload.lab.collected_at_pretty}. Here are your personalized insights and recommendations.

Key Findings
`;

    // Add attention markers
    payload.summary.attention_markers.forEach(marker => {
        text += `- ${marker.label}`;
        if (marker.value) text += `: ${marker.value}`;
        if (marker.note) text += ` — ${marker.note}`;
        text += '\n';
    });

    // Add good markers if any
    if (payload.summary.good_markers.length > 0) {
        text += `
Also looking good:
`;
        payload.summary.good_markers.forEach(marker => {
            text += `- ${marker}\n`;
        });
    }

    // Add recommendations
    text += `
Dr. Bio's Recommendations
`;

    if (payload.plan.immediate.length > 0) {
        text += `Immediate Actions:
`;
        payload.plan.immediate.forEach(action => {
            text += `- ${action}\n`;
        });
    }

    if (payload.plan.movement.length > 0 || payload.plan.nutrition.length > 0 || payload.plan.sleep) {
        text += `
Lifestyle Modifications:
`;
        payload.plan.movement.forEach(item => {
            text += `- ${item}\n`;
        });
        payload.plan.nutrition.forEach(item => {
            text += `- ${item}\n`;
        });
        if (payload.plan.sleep) {
            text += `- ${payload.plan.sleep}\n`;
        }
    }

    if (payload.plan.supplements.length > 0) {
        text += `
Supplement Protocol (discuss with your clinician):
`;
        payload.plan.supplements.forEach(supp => {
            text += `- ${supp}\n`;
        });
    }

    // Add services if any
    if (payload.services.length > 0) {
        text += `
Recommended Be Well Services
`;
        payload.services.forEach(service => {
            text += `- ${service.name}`;
            if (service.desc) text += `: ${service.desc}`;
            text += '\n';
        });
        text += `Schedule: ${payload.meta.phone}\n`;
    }

    // Add recheck items
    if (payload.recheck.length > 0) {
        text += `
Recheck
`;
        payload.recheck.forEach(item => {
            text += `- ${item}\n`;
        });
    }

    // Add footer
    text += `
Generated by Dr. Bio AI on ${payload.generated_at}.

Disclaimer — The information above is for educational purposes and is not medical advice. Please discuss these results and any new supplements, peptides, or medications with your primary care physician.

This message may contain confidential health information intended only for the recipient. If you are not the intended recipient, please delete and notify the sender.`;

    return text;
}

/**
 * Generate strict plain text email from payload (no bullets, exact spacing)
 * Follows DrBio_Plain_Strict template format
 */
export function generateStrictPlainText(payload) {
    // Ensure we have generated_at_pretty
    if (!payload.generated_at_pretty) {
        payload.generated_at_pretty = payload.generated_at || formatDate(new Date());
    }
    
    let text = `Dr. Bio Lab Analysis
Personalized insights from your recent lab work

Hello ${payload.patient.first_name},

Dr. Bio has analyzed your lab results from ${payload.lab.collected_at_pretty}. Here are your personalized insights and recommendations.

Key Findings
`;

    // Add attention markers without bullets
    payload.summary.attention_markers.forEach(marker => {
        text += `${marker.label}`;
        if (marker.value) text += ` — ${marker.value}`;
        if (marker.note) text += ` — ${marker.note}`;
        text += '\n';
    });

    // Add good markers if any
    if (payload.summary.good_markers && payload.summary.good_markers.length > 0) {
        text += `
Also looking good:
`;
        payload.summary.good_markers.forEach(marker => {
            text += `${marker}\n`;
        });
    }

    // Add recommendations - always include the header
    text += `
Dr. Bio's Recommendations
Immediate Actions:
`;
    payload.plan.immediate.forEach(action => {
        text += `${action}\n`;
    });

    text += `
Lifestyle Modifications:
`;
    payload.plan.movement.forEach(item => {
        text += `${item}\n`;
    });
    payload.plan.nutrition.forEach(item => {
        text += `${item}\n`;
    });
    if (payload.plan.sleep) {
        text += `${payload.plan.sleep}\n`;
    }

    text += `
Supplement Protocol (discuss with your clinician):
`;
    payload.plan.supplements.forEach(supp => {
        text += `${supp}\n`;
    });

    // Add services if any
    if (payload.services && payload.services.length > 0) {
        text += `
Recommended Be Well Services
`;
        payload.services.forEach(service => {
            text += `${service.name}: ${service.desc}\n`;
        });
        text += `Schedule: ${payload.meta.phone || '248-792-6570'}\n`;
    }

    // Add recheck items
    text += `
Recheck
`;
    payload.recheck.forEach(item => {
        text += `${item}\n`;
    });

    // Add footer
    text += `
Generated by Dr. Bio AI on ${payload.generated_at_pretty}.

Disclaimer — The information above is for educational purposes and is not medical advice. Please discuss these results and any new supplements, peptides, or medications with your primary care physician.

This message may contain confidential health information intended only for the recipient. If you are not the intended recipient, please delete and notify the sender.`;

    return text;
}

/**
 * Test parser with sample data
 */
export function testParser() {
    const sampleText = `Key Findings
- Metabolic markers — show room for improvement
- Vitamin D — levels are suboptimal
- Inflammatory markers — slightly elevated

Also looking good:
- Kidney and liver function within range
- HDL and triglycerides look good

Dr. Bio's Recommendations
Immediate Actions:
- Schedule a follow-up consultation to discuss your results
- Consider starting the recommended supplement protocol
- Implement the dietary modifications discussed

Lifestyle Modifications:
- Increase daily physical activity to ~30 minutes
- Focus on anti-inflammatory, whole foods
- Prioritize 7–8 hours of quality sleep

Supplement Protocol (discuss with your clinician):
- Vitamin D3 2,000–4,000 IU daily with a meal
- Omega-3 (EPA/DHA) 2 g/day
- Psyllium husk 5–10 g/day (or high-fiber foods)

Recommended Be Well Services
- IV Therapy: Replenish key nutrients efficiently (e.g., NAD+ IV as appropriate)
- Peptide Therapy: Targeted support for metabolic optimization
- Nutritional Consultation: Personalized meal planning and guidance
Schedule: 248-792-6570

Recheck
- A1c, fasting glucose, fasting insulin (HOMA-IR) in 8–12 weeks
- Lipid panel ± ApoB and Lp(a)
- CMP, CBC, hs-CRP
- Vitamin D 25-OH (goal 40–60)`;

    const payload = parseToPayload(sampleText, {
        patient: { first_name: 'Nicholas' },
        lab: { date: '2025-09-11' }
    });

    console.log('Parsed payload:', JSON.stringify(payload, null, 2));
    
    // Verify counts
    console.log('Counts:');
    console.log('- Attention markers:', payload.summary.attention_markers.length); // Should be 3
    console.log('- Good markers:', payload.summary.good_markers.length); // Should be 2
    console.log('- Immediate actions:', payload.plan.immediate.length); // Should be 3
    console.log('- Movement items:', payload.plan.movement.length); // Should be 1
    console.log('- Nutrition items:', payload.plan.nutrition.length); // Should be 1
    console.log('- Sleep:', payload.plan.sleep ? 1 : 0); // Should be 1
    console.log('- Supplements:', payload.plan.supplements.length); // Should be 3
    console.log('- Services:', payload.services.length); // Should be 3
    console.log('- Recheck items:', payload.recheck.length); // Should be 4
    
    return payload;
}