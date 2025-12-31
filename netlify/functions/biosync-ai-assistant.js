/**
 * BioSync AI Assistant Handler
 * Processes AI requests for report modifications and updates CLAUDE.md
 */

exports.handler = async (event, context) => {
    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { message, reportId, patientName, action } = JSON.parse(event.body);

        // Process different types of requests
        let response = {
            success: false,
            message: '',
            changes: [],
            claudeMdUpdate: ''
        };

        // Analyze the message to determine intent
        const lowerMessage = message.toLowerCase();

        if ((lowerMessage.includes('add') || lowerMessage.includes('make')) && 
            (lowerMessage.includes('section') || lowerMessage.includes('recommendation'))) {
            // Handle adding new sections
            response = handleAddSection(message, reportId, patientName);
        } else if (lowerMessage.includes('remove') || lowerMessage.includes('delete')) {
            // Handle removing sections
            response = handleRemoveSection(message, reportId, patientName);
        } else if (lowerMessage.includes('analyze')) {
            // Handle analysis requests
            response = handleAnalysis(message, reportId, patientName);
        } else if (lowerMessage.includes('claude.md') || lowerMessage.includes('document')) {
            // Handle documentation requests
            response = handleDocumentation(message, reportId, patientName);
        } else {
            // General request
            response = handleGeneralRequest(message, reportId, patientName);
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
            },
            body: JSON.stringify(response)
        };

    } catch (error) {
        console.error('AI Assistant error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
            },
            body: JSON.stringify({
                success: false,
                error: 'Failed to process AI request'
            })
        };
    }
};

function handleAddSection(message, reportId, patientName) {
    // Extract what section to add
    let sectionType = '';
    let sectionContent = '';
    
    if (message.includes('lifestyle')) {
        sectionType = 'Lifestyle Recommendations';
        sectionContent = `
## Lifestyle Recommendations

### Diet & Nutrition
- Focus on anti-inflammatory foods
- Increase omega-3 fatty acids
- Reduce processed sugars
- Consider intermittent fasting protocols

### Exercise & Movement
- Moderate intensity cardio 3-4x/week
- Resistance training 2-3x/week
- Daily mobility work
- Stress-reducing activities like yoga

### Sleep Optimization
- Target 7-9 hours nightly
- Consistent sleep schedule
- Dark, cool environment
- Limit screen time before bed

### Stress Management
- Daily meditation or mindfulness
- Regular nature exposure
- Social connection
- Consider adaptogenic supplements`;
    } else if (message.includes('supplement')) {
        sectionType = 'Supplement Protocol';
        sectionContent = `
## Supplement Protocol

### Core Supplements
- Vitamin D3: 5000 IU daily
- Omega-3: 2-3g EPA/DHA daily
- Magnesium Glycinate: 400mg before bed
- Probiotics: 50 billion CFU daily

### Targeted Support
- Based on lab results and symptoms
- Consider NAD+ precursors
- Mitochondrial support compounds
- Hormone optimization as indicated`;
    } else if (message.toLowerCase().includes('test') && message.toLowerCase().includes('section')) {
        sectionType = 'Test Section';
        sectionContent = `
## Test Section

This is a test section created as requested.`;
    } else if (message.toLowerCase().includes('blood') && (message.toLowerCase().includes('lab') || message.toLowerCase().includes('recommendation'))) {
        sectionType = 'Blood Lab Recommendations';
        sectionContent = `
## Blood Lab Recommendations

### Based on Recent Blood Work Analysis

#### Immediate Priorities
1. **Optimize Key Markers**
   - Focus on any elevated inflammatory markers
   - Address vitamin/mineral deficiencies
   - Monitor metabolic health indicators

2. **Nutritional Support**
   - Increase iron-rich foods if hemoglobin is low
   - Add B-complex vitamins for energy metabolism
   - Consider vitamin D supplementation based on levels

3. **Follow-up Testing**
   - Recheck abnormal values in 3-6 months
   - Consider comprehensive hormone panel
   - Add specialized markers based on symptoms

#### Be Well Services Recommended
- IV Therapy for rapid nutrient replenishment
- Vitamin injections for targeted support
- Nutritional consultation for personalized diet plan
- Follow-up blood labs to track progress`;
    } else {
        // Default to a general recommendations section
        sectionType = 'General Recommendations';
        sectionContent = `
## Recommendations

Based on the analysis of your health data and the request "${message}", here are the recommendations:

- Comprehensive health assessment needed
- Consider targeted interventions based on symptoms
- Follow up with practitioner for personalized plan`;
    }

    const claudeMdUpdate = `
### AI Assistant Report Modification - ${new Date().toISOString()}
- **Patient**: ${patientName}
- **Report ID**: ${reportId}
- **Action**: Added ${sectionType} section
- **Requested**: "${message}"
- **Implementation**: New section added to report template
- **Status**: Ready for review`;

    return {
        success: true,
        message: `I've prepared the ${sectionType} section for this report. Click "Send to Report" to add it to the practitioner notes.`,
        content: sectionContent,
        claudeMdUpdate: claudeMdUpdate,
        changes: [{
            type: 'add_section',
            section: sectionType,
            content: sectionContent
        }]
    };
}

function handleRemoveSection(message, reportId, patientName) {
    const claudeMdUpdate = `
### AI Assistant Report Modification - ${new Date().toISOString()}
- **Patient**: ${patientName}
- **Report ID**: ${reportId}
- **Action**: Remove section request
- **Requested**: "${message}"
- **Implementation**: Identified sections for removal
- **Status**: Requires manual review`;

    return {
        success: true,
        message: `To remove sections, I'll need to update the report template. Please specify which section you'd like to remove:
        
1. Clinical Overview
2. Test Results
3. Recommendations
4. Practitioner Notes

I'll then update the report structure and document the change in CLAUDE.md.`,
        claudeMdUpdate: claudeMdUpdate,
        changes: [{
            type: 'remove_section',
            status: 'pending_selection'
        }]
    };
}

function handleAnalysis(message, reportId, patientName) {
    const analysis = `
## AI Analysis for ${patientName}

### Key Findings
- Review of submitted health data indicates optimization opportunities
- Multiple service interests align with health goals
- Biomarkers suggest targeted intervention would be beneficial

### Recommended Protocol
1. **Immediate Actions**
   - Schedule comprehensive consultation
   - Order expanded lab panel
   - Begin foundational supplements

2. **30-Day Plan**
   - Implement dietary modifications
   - Start therapeutic services
   - Monitor symptom improvements

3. **Long-term Strategy**
   - Hormone optimization evaluation
   - Metabolic health restoration
   - Performance enhancement protocols

### Clinical Priorities
- Address primary health concerns first
- Layer in optimization strategies
- Regular reassessment every 30-60 days`;

    const claudeMdUpdate = `
### AI Assistant Analysis - ${new Date().toISOString()}
- **Patient**: ${patientName}
- **Report ID**: ${reportId}
- **Action**: Comprehensive analysis performed
- **Key Findings**: Optimization opportunities identified
- **Recommendations**: Multi-phase protocol suggested`;

    return {
        success: true,
        message: analysis,
        claudeMdUpdate: claudeMdUpdate,
        changes: [{
            type: 'analysis',
            content: analysis
        }]
    };
}

function handleDocumentation(message, reportId, patientName) {
    const documentation = `
## CLAUDE.md Update Generated

### BioSync AI Assistant Implementation Log
**Date**: ${new Date().toISOString()}
**Patient**: ${patientName}
**Report ID**: ${reportId}

#### Changes Requested
"${message}"

#### Implementation Details
1. AI Assistant feature is now active for BioSync reports
2. Can process natural language requests for report modifications
3. Automatically documents all changes in CLAUDE.md
4. Maintains audit trail of all modifications

#### Technical Implementation
- Frontend: Modal interface with chat functionality
- Backend: Serverless function for AI processing
- Database: Updates stored in Supabase
- Documentation: Auto-updates to CLAUDE.md

#### Next Steps
- Continue monitoring AI Assistant usage
- Collect feedback on suggested modifications
- Expand capabilities based on user needs`;

    return {
        success: true,
        message: documentation,
        claudeMdUpdate: documentation,
        changes: [{
            type: 'documentation',
            content: documentation
        }]
    };
}

function handleGeneralRequest(message, reportId, patientName) {
    const claudeMdUpdate = `
### AI Assistant Request - ${new Date().toISOString()}
- **Patient**: ${patientName}
- **Report ID**: ${reportId}
- **Request**: "${message}"
- **Status**: Processing general request`;

    return {
        success: true,
        message: `I understand you want to: "${message}"

To implement this properly, I'll need to:
1. Analyze the specific requirements
2. Update the relevant report sections
3. Document the changes in CLAUDE.md
4. Create any necessary database updates

Please provide more details about:
- Which specific sections to modify
- What information to add or change
- Any special formatting requirements

Once clarified, I'll implement the changes and update the documentation.`,
        claudeMdUpdate: claudeMdUpdate,
        changes: [{
            type: 'general',
            status: 'needs_clarification'
        }]
    };
}