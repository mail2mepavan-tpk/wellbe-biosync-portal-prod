/**
 * Dr. Bio Patient Analysis Module
 * Extends Dr. Bio's capabilities to analyze complete patient records
 */

class DrBioPatientAnalysis {
    constructor() {
        this.apiEndpoint = '/.netlify/functions/dr-bio-analyze-patient';
    }

    /**
     * Analyze complete patient history
     */
    async analyzePatientHistory(patientId) {
        try {
            const response = await fetch(this.apiEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    patientId,
                    analysisType: 'complete_history',
                    includeData: [
                        'demographics',
                        'visit_history',
                        'lab_results',
                        'treatments',
                        'medications',
                        'notes',
                        'biomarkers'
                    ]
                })
            });

            const result = await response.json();
            return result.analysis;
        } catch (error) {
            console.error('Dr. Bio analysis error:', error);
            throw error;
        }
    }

    /**
     * Generate health risk assessment
     */
    async assessHealthRisks(patientId) {
        const analysis = await this.analyzePatientHistory(patientId);
        
        return {
            cardiovascularRisk: analysis.risks.cardiovascular,
            metabolicRisk: analysis.risks.metabolic,
            inflammationScore: analysis.risks.inflammation,
            nutritionalDeficiencies: analysis.deficiencies,
            recommendations: analysis.recommendations
        };
    }

    /**
     * Create personalized wellness plan
     */
    async generateWellnessPlan(patientId) {
        const analysis = await this.analyzePatientHistory(patientId);
        
        return {
            immediateActions: analysis.immediate_actions,
            shortTermGoals: analysis.short_term_goals,
            longTermGoals: analysis.long_term_goals,
            recommendedServices: analysis.services,
            followUpSchedule: analysis.follow_up
        };
    }

    /**
     * Compare patient to population
     */
    async compareToPopulation(patientId) {
        const response = await fetch(this.apiEndpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                patientId,
                analysisType: 'population_comparison',
                compareMetrics: [
                    'biomarkers',
                    'treatment_response',
                    'health_outcomes'
                ]
            })
        });

        return await response.json();
    }
}

// Example usage in master patient database
async function addDrBioAnalysisToPatient(patientId) {
    const analyzer = new DrBioPatientAnalysis();
    
    // Add analysis button to patient view
    const button = document.createElement('button');
    button.className = 'btn btn-primary';
    button.innerHTML = '<i class="fas fa-robot"></i> Dr. Bio Complete Analysis';
    button.onclick = async () => {
        showToast('Dr. Bio is analyzing patient history...', 'info');
        
        try {
            const analysis = await analyzer.analyzePatientHistory(patientId);
            displayDrBioAnalysis(analysis);
        } catch (error) {
            showToast('Analysis failed: ' + error.message, 'error');
        }
    };
    
    // Add to patient action buttons
    document.querySelector('.patient-actions').appendChild(button);
}

// Display analysis results
function displayDrBioAnalysis(analysis) {
    const modal = createModal({
        title: 'Dr. Bio Patient Analysis',
        content: `
            <div class="dr-bio-analysis">
                <h3>Health Summary</h3>
                <p>${analysis.summary}</p>
                
                <h3>Key Findings</h3>
                <ul>
                    ${analysis.findings.map(f => `<li class="${f.severity}">${f.description}</li>`).join('')}
                </ul>
                
                <h3>Risk Assessment</h3>
                <div class="risk-scores">
                    ${Object.entries(analysis.risks).map(([risk, score]) => `
                        <div class="risk-item">
                            <span>${risk}:</span>
                            <div class="risk-bar">
                                <div class="risk-fill" style="width: ${score}%"></div>
                            </div>
                            <span>${score}%</span>
                        </div>
                    `).join('')}
                </div>
                
                <h3>Recommendations</h3>
                <ol>
                    ${analysis.recommendations.map(r => `<li>${r}</li>`).join('')}
                </ol>
                
                <h3>Suggested Services</h3>
                <ul>
                    ${analysis.services.map(s => `
                        <li>
                            <strong>${s.service}</strong>: ${s.reason}
                            <button onclick="scheduleService('${s.service}')">Schedule</button>
                        </li>
                    `).join('')}
                </ul>
            </div>
        `,
        buttons: [
            { text: 'Print Report', onclick: () => printAnalysis(analysis) },
            { text: 'Email to Patient', onclick: () => emailAnalysis(analysis) },
            { text: 'Save to Record', onclick: () => saveAnalysis(analysis) }
        ]
    });
    
    modal.show();
}