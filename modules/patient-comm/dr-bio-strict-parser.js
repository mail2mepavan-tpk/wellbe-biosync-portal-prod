/**
 * Dr. Bio Strict Parser v1
 * Implements the DrBio_Plain_Strict template with individualized content
 * based on actual lab values and clinical triggers
 */

// Lab value triggers and recommendations
const TRIGGERS = {
    metabolic: {
        a1c: {
            prediabetes: { min: 5.7, max: 6.4 },
            diabetes: { min: 6.5 }
        }
    },
    lipids: {
        ldl: { high: 160 },
        total: { high: 240 },
        triglycerides: { elevated: 175 }
    },
    thyroid: {
        tpoAb: { elevated: 60 },
        tsh: { high: 4.0 }
    },
    vitaminD: {
        suboptimal: { min: 20, max: 39 },
        deficient: { max: 19 }
    },
    inflammation: {
        hsCRP: { mild: { min: 1.0, max: 3.0 }, high: { min: 3.0 } }
    }
};

// Parse Dr. Bio analysis and extract lab values
export function extractLabValues(drBioMessage) {
    const labValues = {};
    const lines = drBioMessage.split('\n');
    
    // Common patterns for lab values
    const patterns = {
        a1c: /A1[Cc].*?(\d+\.?\d*)\s*%/i,
        glucose: /glucose.*?(\d+)\s*mg\/dL/i,
        ldl: /LDL.*?(\d+)\s*mg\/dL/i,
        hdl: /HDL.*?(\d+)\s*mg\/dL/i,
        totalChol: /total cholesterol.*?(\d+)\s*mg\/dL/i,
        triglycerides: /triglycerides.*?(\d+)\s*mg\/dL/i,
        vitaminD: /vitamin D.*?(\d+\.?\d*)\s*ng\/mL/i,
        tsh: /TSH.*?(\d+\.?\d*)/i,
        testosterone: /testosterone.*?(\d+\.?\d*)\s*ng\/dL/i,
        hsCRP: /hs-?CRP.*?(\d+\.?\d*)\s*mg\/L/i,
        bun: /BUN.*?(\d+)\s*mg\/dL/i,
        creatinine: /creatinine.*?(\d+\.?\d*)\s*mg\/dL/i,
        tpoAb: /TPO.*?(\d+\.?\d*)\s*IU\/mL/i,
        mpv: /MPV.*?(\d+\.?\d*)\s*fL/i
    };
    
    // Extract values from the message
    for (const [key, pattern] of Object.entries(patterns)) {
        const match = drBioMessage.match(pattern);
        if (match) {
            labValues[key] = parseFloat(match[1]);
        }
    }
    
    // Also look for specific mentions in bullet points
    lines.forEach(line => {
        // Check for good markers
        if (line.match(/HDL.*good|triglycerides.*good|normal|within range/i)) {
            if (!labValues.goodMarkers) labValues.goodMarkers = [];
            labValues.goodMarkers.push(line.trim().replace(/^[-•*]\s*/, ''));
        }
    });
    
    return labValues;
}

// Generate individualized recommendations based on lab values
export function generateRecommendations(labValues) {
    const recommendations = {
        keyFindings: [],
        goodMarkers: labValues.goodMarkers || [],
        immediate: [],
        lifestyle: [],
        supplements: [],
        services: [],
        recheck: []
    };
    
    // A1c analysis
    if (labValues.a1c) {
        if (labValues.a1c >= 6.5) {
            recommendations.keyFindings.push({
                label: 'A1c',
                value: `${formatValue(labValues.a1c, 'a1c')}% (ref ≤5.6)`,
                note: 'diabetes range'
            });
            recommendations.immediate.push('Initiate comprehensive diabetes management plan with your primary care physician');
            recommendations.lifestyle.push('3–4 strength training days per week');
            recommendations.lifestyle.push('120–150 minutes/week moderate cardio; aim for 8–10k daily steps');
            recommendations.supplements.push('Berberine 500 mg with meals 2–3×/day (discuss with clinician)');
            recommendations.supplements.push('Magnesium glycinate 200–400 mg at bedtime');
            recommendations.recheck.push('A1c, fasting glucose, fasting insulin (HOMA-IR) in 8–12 weeks');
        } else if (labValues.a1c >= 5.7) {
            recommendations.keyFindings.push({
                label: 'A1c',
                value: `${formatValue(labValues.a1c, 'a1c')}% (ref ≤5.6)`,
                note: 'pre-diabetes range'
            });
            recommendations.immediate.push('Initiate nutrition and activity plan for insulin sensitivity');
            recommendations.lifestyle.push('3–4 strength training days; 120–150 min/week easy cardio; 8–10k steps daily');
            recommendations.supplements.push('Magnesium glycinate 200–400 mg nightly');
            recommendations.recheck.push('A1c, fasting glucose, fasting insulin (HOMA-IR) in 8–12 weeks');
        }
    }
    
    // Lipid analysis
    if (labValues.ldl && labValues.ldl >= 160) {
        recommendations.keyFindings.push({
            label: 'LDL Cholesterol',
            value: `${formatValue(labValues.ldl, 'lipids')} mg/dL (ref <100)`,
            note: 'high'
        });
        recommendations.supplements.push('Omega-3 (EPA/DHA) 2 g/day');
        recommendations.supplements.push('Psyllium husk 5–10 g/day or increase dietary fiber');
        recommendations.supplements.push('Red yeast rice 1200–2400 mg (monitor liver enzymes; clinician-directed)');
        recommendations.recheck.push('Lipid panel with ApoB and Lp(a) in 8–12 weeks');
        recommendations.services.push({
            name: 'Nutritional Consultation',
            desc: 'Personalized meal planning for cardiovascular health'
        });
    }
    
    if (labValues.triglycerides && labValues.triglycerides >= 175) {
        recommendations.keyFindings.push({
            label: 'Triglycerides',
            value: `${formatValue(labValues.triglycerides, 'lipids')} mg/dL (ref <150)`,
            note: 'elevated'
        });
        recommendations.lifestyle.push('Reduce refined carbohydrates and alcohol; favor whole-food fats');
    }
    
    // Thyroid analysis
    if (labValues.tpoAb > 60) {
        recommendations.keyFindings.push({
            label: 'Thyroid peroxidase antibodies',
            value: `${labValues.tpoAb} IU/mL`,
            note: 'suggests autoimmune thyroiditis'
        });
        recommendations.immediate.push('Discuss thyroid management plan and antibody monitoring with clinician');
        recommendations.supplements.push('Selenium 100–200 mcg/day (short-term for thyroid support)');
        recommendations.supplements.push('Vitamin D3 to achieve goal of 40–60 ng/mL');
        recommendations.recheck.push('TSH, Free T4, Free T3, TPO/Tg antibodies ± Reverse T3 in 8–12 weeks');
    }
    
    if (labValues.tsh > 4.0) {
        recommendations.keyFindings.push({
            label: 'TSH',
            value: `${labValues.tsh.toFixed(1)}`,
            note: 'elevated; correlate with symptoms'
        });
    }
    
    // Vitamin D analysis
    if (labValues.vitaminD) {
        if (labValues.vitaminD < 40) {
            recommendations.keyFindings.push({
                label: 'Vitamin D',
                value: `${Math.round(labValues.vitaminD)} ng/mL (goal 40–60)`,
                note: 'suboptimal'
            });
            const dose = labValues.vitaminD < 20 ? '4,000–5,000' : '2,000–4,000';
            recommendations.supplements.push(`Vitamin D3 ${dose} IU daily with a meal`);
            recommendations.recheck.push('Vitamin D 25-OH in 8–12 weeks');
        }
    }
    
    // Inflammation analysis
    if (labValues.hsCRP) {
        if (labValues.hsCRP >= 1.0 && labValues.hsCRP <= 3.0) {
            recommendations.keyFindings.push({
                label: 'hs-CRP',
                value: `${labValues.hsCRP} mg/L`,
                note: 'mild elevation'
            });
            recommendations.lifestyle.push('Anti-inflammatory whole-food pattern; prioritize 7–8 hours quality sleep');
            recommendations.recheck.push('hs-CRP in 8–12 weeks');
        } else if (labValues.hsCRP > 3.0) {
            recommendations.keyFindings.push({
                label: 'hs-CRP',
                value: `${labValues.hsCRP} mg/L`,
                note: 'elevated inflammatory marker'
            });
            recommendations.lifestyle.push('Anti-inflammatory diet protocol; stress management; quality sleep 7–8 hours');
            recommendations.immediate.push('Investigate sources of inflammation with your clinician');
        }
    }
    
    // Kidney/hydration
    if (labValues.bun && labValues.bun > 20 && labValues.creatinine <= 1.2) {
        recommendations.keyFindings.push({
            label: 'BUN',
            value: `${labValues.bun} mg/dL`,
            note: 'likely dehydration or high protein intake'
        });
        recommendations.lifestyle.push('Increase hydration to 80–100 oz/day; add electrolytes if training intensely');
    }
    
    // Platelet size
    if (labValues.mpv && labValues.mpv > 11.5) {
        recommendations.keyFindings.push({
            label: 'MPV',
            value: `${labValues.mpv} fL`,
            note: 'may reflect platelet turnover; monitor'
        });
        recommendations.lifestyle.push('Focus on cardiovascular fitness; increase omega-3 rich foods');
    }
    
    // Add default recommendations if sections are empty
    if (recommendations.immediate.length === 0) {
        recommendations.immediate.push('Schedule a follow-up consultation to discuss your results');
        recommendations.immediate.push('Continue current wellness protocols');
    }
    
    if (recommendations.lifestyle.length === 0) {
        recommendations.lifestyle.push('Maintain regular physical activity - aim for 150 minutes weekly');
        recommendations.lifestyle.push('Focus on whole foods, adequate hydration, and quality sleep');
    }
    
    if (recommendations.supplements.length === 0) {
        recommendations.supplements.push('Continue current supplement regimen as directed');
        recommendations.supplements.push('Consider comprehensive micronutrient testing');
    }
    
    if (recommendations.recheck.length === 0) {
        recommendations.recheck.push('Comprehensive metabolic panel and CBC in 12 weeks');
        recommendations.recheck.push('Annual wellness panel as scheduled');
    }
    
    // Add general Be Well services if none specified
    if (recommendations.services.length === 0 && recommendations.keyFindings.length > 2) {
        recommendations.services.push({
            name: 'IV Therapy',
            desc: 'Replenish key nutrients efficiently (NAD+ or Myers\' as appropriate)'
        });
        recommendations.services.push({
            name: 'Peptide Therapy',
            desc: 'Targeted support for metabolic optimization'
        });
    }
    
    return recommendations;
}

// Convert recommendations to strict template payload
export function buildStrictPayload(patient, labDate, recommendations) {
    const payload = {
        patient: {
            first_name: patient.first_name || 'Patient'
        },
        lab: {
            collected_at_pretty: formatDate(labDate)
        },
        summary: {
            attention_markers: recommendations.keyFindings.slice(0, 8), // Max 8 findings
            good_markers: recommendations.goodMarkers.slice(0, 6) // Max 6 good markers
        },
        plan: {
            immediate: recommendations.immediate,
            movement: recommendations.lifestyle.filter(item => 
                item.match(/strength|cardio|steps|activity|exercise|fitness/i)
            ),
            nutrition: recommendations.lifestyle.filter(item => 
                item.match(/food|diet|carb|fat|protein|hydration|water|alcohol/i)
            ),
            sleep: recommendations.lifestyle.find(item => 
                item.match(/sleep/i)
            ) || null,
            supplements: recommendations.supplements
        },
        services: recommendations.services,
        recheck: recommendations.recheck,
        generated_at_pretty: formatDate(new Date())
    };
    
    return payload;
}

// Format date as "Month D, YYYY"
function formatDate(date) {
    const months = ['January', 'February', 'March', 'April', 'May', 'June',
                   'July', 'August', 'September', 'October', 'November', 'December'];
    const d = new Date(date);
    return `${months[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
}

// Ensure value formatting follows rules
function formatValue(value, type) {
    if (typeof value !== 'number') return value;
    
    switch(type) {
        case 'a1c':
            return value.toFixed(1); // 1 decimal for A1c
        case 'lipids':
            return Math.round(value).toString(); // Integer for lipids
        case 'hormones':
            return value.toFixed(1); // 1 decimal for hormones
        default:
            return value.toString();
    }
}

// Main function to process Dr. Bio analysis
export function processDrBioAnalysis(drBioMessage, patient, labDate) {
    console.log('Processing Dr. Bio analysis with strict template...');
    
    // Extract lab values from the message
    const labValues = extractLabValues(drBioMessage);
    console.log('Extracted lab values:', labValues);
    
    // Generate individualized recommendations
    const recommendations = generateRecommendations(labValues);
    console.log('Generated recommendations:', recommendations);
    
    // Build the strict payload
    const payload = buildStrictPayload(patient, labDate, recommendations);
    console.log('Built strict payload:', payload);
    
    return payload;
}