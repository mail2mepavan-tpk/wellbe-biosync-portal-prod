// Comprehensive TT Intake View Template
function generateComprehensiveIntakeHTML(report, formData) {
    return `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Total Transformation Intake - ${report.patient_name}</title>
            <style>
                body {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
                    line-height: 1.6;
                    color: #333;
                    max-width: 1000px;
                    margin: 0 auto;
                    padding: 2rem;
                    background: #f5f5f5;
                }
                .header {
                    background: #A47C5B;
                    color: white;
                    padding: 2rem;
                    border-radius: 8px;
                    margin-bottom: 2rem;
                    text-align: center;
                }
                .header h1 {
                    margin: 0 0 0.5rem 0;
                    font-size: 2rem;
                }
                .section {
                    background: white;
                    padding: 2rem;
                    margin-bottom: 1.5rem;
                    border-radius: 8px;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                    page-break-inside: avoid;
                }
                .section h2 {
                    color: #A47C5B;
                    margin-top: 0;
                    padding-bottom: 0.5rem;
                    border-bottom: 2px solid #A47C5B;
                    font-size: 1.5rem;
                }
                .section h3 {
                    color: #666;
                    margin-top: 1.5rem;
                    margin-bottom: 0.5rem;
                    font-size: 1.1rem;
                }
                .info-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
                    gap: 1rem;
                    margin-top: 1rem;
                }
                .field {
                    padding: 0.75rem 0;
                    border-bottom: 1px solid #eee;
                }
                .field:last-child {
                    border-bottom: none;
                }
                .label {
                    font-weight: 600;
                    color: #555;
                    display: block;
                    margin-bottom: 0.25rem;
                }
                .value {
                    color: #333;
                    display: block;
                    white-space: pre-wrap;
                    word-break: break-word;
                }
                .long-text {
                    background: #f8f9fa;
                    padding: 0.5rem;
                    border-radius: 4px;
                    margin-top: 0.25rem;
                    white-space: pre-wrap;
                    font-size: 0.95rem;
                }
                .checkbox-list {
                    margin-top: 0.5rem;
                }
                .checkbox-item {
                    padding: 0.25rem 0;
                    padding-left: 1.5rem;
                }
                .checkbox-item::before {
                    content: "✓";
                    margin-left: -1.5rem;
                    margin-right: 0.5rem;
                    color: #A47C5B;
                    font-weight: bold;
                }
                @media print {
                    body { padding: 0.5rem; font-size: 12px; }
                    .header { background: none; color: #333; border: 1px solid #A47C5B; }
                }
            </style>
        </head>
        <body>
            <div class="header">
                <h1>Total Transformation Intake Form</h1>
                <p style="margin: 0; opacity: 0.9;">Patient: ${report.patient_name}</p>
                <p style="margin: 0; opacity: 0.9;">Date: ${report.created_at ? new Date(report.created_at).toLocaleDateString() : (formData.timestamp ? new Date(formData.timestamp).toLocaleDateString() : new Date().toLocaleDateString())}</p>
            </div>
            
            <!-- Section 1: Basic Information -->
            <div class="section">
                <h2>Section 1: Basic Information</h2>
                <div class="info-grid">
                    <div class="field">
                        <span class="label">Full Name</span>
                        <span class="value">${formData.first_name || ''} ${formData.last_name || ''}</span>
                    </div>
                    <div class="field">
                        <span class="label">Email</span>
                        <span class="value">${formData.email || 'Not provided'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Phone</span>
                        <span class="value">${formData.phone || 'Not provided'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Date of Birth</span>
                        <span class="value">${formData.date_of_birth || 'Not provided'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Gender</span>
                        <span class="value">${formData.gender || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Preferred Location</span>
                        <span class="value">${formData.preferred_location || 'Not specified'}</span>
                    </div>
                </div>
            </div>
            
            <!-- Section 2: Emergency Contact -->
            <div class="section">
                <h2>Section 2: Emergency Contact</h2>
                <div class="info-grid">
                    <div class="field">
                        <span class="label">Emergency Contact Name</span>
                        <span class="value">${formData.emergency_contact_name || 'Not provided'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Emergency Contact Phone</span>
                        <span class="value">${formData.emergency_contact_phone || 'Not provided'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Relationship</span>
                        <span class="value">${formData.emergency_contact_relationship || 'Not provided'}</span>
                    </div>
                </div>
            </div>
            
            <!-- Section 3: Work & Goals -->
            <div class="section">
                <h2>Section 3: Work & Goals</h2>
                <div class="info-grid">
                    <div class="field">
                        <span class="label">Occupation</span>
                        <span class="value">${formData.occupation || 'Not provided'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Company Name</span>
                        <span class="value">${formData.company_name || 'Not provided'}</span>
                    </div>
                </div>
                <h3>Overall Goals</h3>
                <div class="long-text">${formData.overall_goals || 'Not specified'}</div>
                
                <h3>Primary Reason for Starting</h3>
                <div class="long-text">${formData.primary_reason || 'Not specified'}</div>
            </div>
            
            <!-- Section 4: Motivation & Mindset -->
            <div class="section">
                <h2>Section 4: Motivation & Mindset</h2>
                <div class="info-grid">
                    <div class="field">
                        <span class="label">Previous Structured Plans</span>
                        <span class="value">${formData.has_previous_plans === 'yes' ? 'Yes' : 'No'}</span>
                    </div>
                    ${formData.previous_plans ? `
                    <div class="field">
                        <span class="label">Previous Plans Description</span>
                        <span class="value">${formData.previous_plans}</span>
                    </div>
                    ` : ''}
                    <div class="field">
                        <span class="label">Biggest Obstacles</span>
                        <span class="value">${formData.biggest_obstacles || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Level of Commitment (1-10)</span>
                        <span class="value">${formData.commitment_level || 'Not specified'}/10</span>
                    </div>
                    <div class="field">
                        <span class="label">Ready to Invest</span>
                        <span class="value">${formData.ready_to_invest || 'Not specified'}</span>
                    </div>
                </div>
            </div>
            
            <!-- Section 5: Communication Preferences -->
            <div class="section">
                <h2>Section 5: Communication Preferences</h2>
                <div class="info-grid">
                    <div class="field">
                        <span class="label">Preferred Communication Method</span>
                        <span class="value">${formData.preferred_communication || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Check-in Frequency</span>
                        <span class="value">${formData.checkin_frequency || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Support Expectations (0-10)</span>
                        <span class="value">${formData.support_expectations || 'Not specified'}</span>
                    </div>
                </div>
            </div>
            
            <!-- Section 6: Health History -->
            <div class="section">
                <h2>Section 6: Health History</h2>
                <div class="info-grid">
                    <div class="field">
                        <span class="label">Overall Health Rating (1-10)</span>
                        <span class="value">${formData.overall_health_rating || 'Not specified'}/10</span>
                    </div>
                    <div class="field">
                        <span class="label">Chronic Conditions</span>
                        <span class="value">${formData.has_chronic_conditions === 'yes' ? 'Yes' : 'No'}</span>
                    </div>
                    ${formData.chronic_conditions ? `
                    <div class="field">
                        <span class="label">Chronic Conditions Description</span>
                        <span class="value">${formData.chronic_conditions}</span>
                    </div>
                    ` : ''}
                    <div class="field">
                        <span class="label">Current Stress Level (1-10)</span>
                        <span class="value">${formData.current_stress_level || 'Not specified'}/10</span>
                    </div>
                </div>
                
                <h3>Pain or Discomfort</h3>
                <div class="long-text">${formData.has_pain_discomfort === 'yes' ? (formData.pain_discomfort || 'Yes - details not provided') : 'No'}</div>
                
                <h3>Recent Blood Work</h3>
                <div class="long-text">
                    ${formData.bloodwork_recent === 'yes' ? 'Yes' : 'No'}
                    ${formData.has_bloodwork_upload ? ' - Blood work uploaded with intake' : ''}
                </div>
                
                <h3>Health Concerns to Address</h3>
                <div class="long-text">${formData.health_concerns || 'None specified'}</div>
                
                <h3>Main Health Goals</h3>
                <div class="long-text">${formData.main_health_goals || 'Not specified'}</div>
                
                <div class="info-grid">
                    <div class="field">
                        <span class="label">Height</span>
                        <span class="value">${formData.height_feet ? formData.height_feet + ' ft ' + (formData.height_inches || 0) + ' in' : 'Not provided'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Weight</span>
                        <span class="value">${formData.weight_lbs ? formData.weight_lbs + ' lbs' : 'Not provided'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Body Fat %</span>
                        <span class="value">${formData.body_fat_percentage ? formData.body_fat_percentage + '%' : 'Not provided'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Muscle Mass</span>
                        <span class="value">${formData.muscle_mass ? formData.muscle_mass + ' lbs' : 'Not provided'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Visceral Fat Level</span>
                        <span class="value">${formData.visceral_fat_level || 'Not provided'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Metabolic Age</span>
                        <span class="value">${formData.metabolic_age ? formData.metabolic_age + ' years' : 'Not provided'}</span>
                    </div>
                </div>
            </div>
            
            <!-- Section 7: Medications, Supplements & Peptides -->
            <div class="section">
                <h2>Section 7: Medications, Supplements & Peptides</h2>
                <h3>Current Prescription Medications</h3>
                <div class="long-text">${formData.current_prescription_medications || 'None'}</div>
                
                <h3>Current Supplements</h3>
                <div class="long-text">${formData.current_supplements || 'None'}</div>
                
                <h3>Allergies or Sensitivities</h3>
                <div class="long-text">${formData.allergies_sensitivities || 'None'}</div>
            </div>
            
            <!-- Section 8: Sleep & Recovery -->
            <div class="section">
                <h2>Section 8: Sleep & Recovery</h2>
                <div class="info-grid">
                    <div class="field">
                        <span class="label">Average Hours of Sleep</span>
                        <span class="value">${formData.average_hours_sleep || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Times Waking Per Night</span>
                        <span class="value">${formData.times_waking_per_night || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">How Rested Do You Feel (1-10)</span>
                        <span class="value">${formData.how_rested_feeling || 'Not specified'}/10</span>
                    </div>
                    <div class="field">
                        <span class="label">Sleep Issues</span>
                        <span class="value">${formData.sleep_issues || 'None reported'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Wake Time</span>
                        <span class="value">${formData.wake_time || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Bed Time</span>
                        <span class="value">${formData.bed_time || 'Not specified'}</span>
                    </div>
                </div>
                
                <h3>Recovery Methods</h3>
                <div class="long-text">${formData.recovery_methods || 'None specified'}</div>
                
                <h3>Daily Energy Patterns</h3>
                <div class="long-text">${formData.daily_energy_patterns || 'Not described'}</div>
            </div>
            
            <!-- Section 9: Lifestyle Habits -->
            <div class="section">
                <h2>Section 9: Lifestyle Habits</h2>
                <div class="info-grid">
                    <div class="field">
                        <span class="label">Alcohol Consumption</span>
                        <span class="value">${formData.alcohol_consumption || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Smoking Habits</span>
                        <span class="value">${formData.smoking_habits || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Recreational Drugs</span>
                        <span class="value">${formData.recreational_drugs || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Daily Screen Time</span>
                        <span class="value">${formData.screen_time_hours || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Work Environment Stress (1-10)</span>
                        <span class="value">${formData.work_environment_stress || 'Not specified'}/10</span>
                    </div>
                    <div class="field">
                        <span class="label">Stress Management Techniques</span>
                        <span class="value">${formData.stress_management || 'None specified'}</span>
                    </div>
                </div>
            </div>
            
            <!-- Section 10: Nutrition -->
            <div class="section">
                <h2>Section 10: Nutrition</h2>
                <div class="info-grid">
                    <div class="field">
                        <span class="label">Typical Breakfast</span>
                        <span class="value">${formData.typical_breakfast || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Typical Lunch</span>
                        <span class="value">${formData.typical_lunch || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Typical Dinner</span>
                        <span class="value">${formData.typical_dinner || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Typical Snacks</span>
                        <span class="value">${formData.typical_snacks || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Water Intake (glasses/day)</span>
                        <span class="value">${formData.water_intake_glasses || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Meals Per Day</span>
                        <span class="value">${formData.meals_per_day || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Eating Out Frequency</span>
                        <span class="value">${formData.eating_out_habits || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Preferred Diet</span>
                        <span class="value">${formData.preferred_diet || 'Not specified'}</span>
                    </div>
                </div>
                
                <h3>Current Diet Struggles</h3>
                <div class="long-text">${formData.current_diet_struggles || 'None specified'}</div>
                
                <h3>Food Aversions or Intolerances</h3>
                <div class="long-text">${formData.food_aversions || 'None'}</div>
                
                <h3>Meal Prep Style</h3>
                <div class="long-text">${formData.meal_prep_style || 'Not specified'}</div>
            </div>
            
            <!-- Section 11: Fitness -->
            <div class="section">
                <h2>Section 11: Fitness</h2>
                <div class="info-grid">
                    <div class="field">
                        <span class="label">Current Exercise Frequency</span>
                        <span class="value">${formData.current_exercise_frequency || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Types of Exercise</span>
                        <span class="value">${formData.types_of_exercise || 'None specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Fitness Level (1-10)</span>
                        <span class="value">${formData.fitness_level || 'Not specified'}/10</span>
                    </div>
                    <div class="field">
                        <span class="label">Workout Location Preference</span>
                        <span class="value">${formData.workout_location || 'Not specified'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Fitness Equipment Access</span>
                        <span class="value">${formData.fitness_equipment_access || 'Not specified'}</span>
                    </div>
                </div>
                
                <h3>Exercise Goals</h3>
                <div class="long-text">${formData.exercise_goals || 'Not specified'}</div>
                
                <h3>Physical Limitations</h3>
                <div class="long-text">${formData.physical_limitations || 'None'}</div>
                
                <h3>Injuries or Movement Restrictions</h3>
                <div class="long-text">${formData.injuries_restrictions || 'None'}</div>
                
                <h3>How Active is Your Job?</h3>
                <div class="long-text">${formData.job_activity_level || 'Not specified'}</div>
            </div>
            
            <!-- Section 12: Hormone and Metabolic Function -->
            <div class="section">
                <h2>Section 12: Hormone and Metabolic Function</h2>
                <h3>Recent Symptoms (Last 3 Months)</h3>
                <div class="long-text">${formData.has_recent_symptoms === 'yes' ? (formData.recent_symptoms || 'Yes - details not provided') : 'No symptoms reported'}</div>
                
                <h3>Hormone Therapy or Birth Control</h3>
                <div class="long-text">${formData.has_hormone_therapy === 'yes' ? (formData.hormone_therapy || 'Yes - details not provided') : 'No'}</div>
                
                <h3>Suspected Thyroid or Adrenal Imbalances</h3>
                <div class="long-text">${formData.has_imbalance_suspicions === 'yes' ? (formData.imbalance_suspicions || 'Yes - details not provided') : 'No'}</div>
            </div>
            
            <!-- Section 13: Mental & Emotional Well-being -->
            <div class="section">
                <h2>Section 13: Mental & Emotional Well-being</h2>
                <div class="info-grid">
                    <div class="field">
                        <span class="label">Current Mental and Emotional Health</span>
                        <span class="value">${formData.mental_emotional_health || 'Not specified'}</span>
                    </div>
                </div>
                
                <h3>Significant Stressors</h3>
                <div class="long-text">${formData.significant_stressors || 'None specified'}</div>
                
                <h3>Support System</h3>
                <div class="long-text">${formData.support_system || 'Not described'}</div>
                
                <h3>Mental Health History</h3>
                <div class="long-text">${formData.has_mental_health_history === 'yes' ? (formData.mental_health_history || 'Yes - details not provided') : 'No history reported'}</div>
                
                <h3>Mindfulness or Meditation Practices</h3>
                <div class="long-text">${formData.mindfulness_practices || 'None'}</div>
            </div>
            
            <!-- Section 14: Logistics -->
            <div class="section">
                <h2>Section 14: Logistics</h2>
                <h3>Financial Constraints</h3>
                <div class="long-text">${formData.has_financial_constraints === 'yes' ? (formData.financial_constraints || 'Yes - details not provided') : 'No constraints'}</div>
                
                <h3>Accessibility or Special Needs</h3>
                <div class="long-text">${formData.has_accessibility_needs === 'yes' ? (formData.accessibility_needs || 'Yes - details not provided') : 'No special needs'}</div>
                
                <h3>Preferred Appointment Times</h3>
                <div class="long-text">${formData.preferred_appointment_times || 'Not specified'}</div>
                
                <h3>Travel Considerations</h3>
                <div class="long-text">${formData.travel_considerations || 'None'}</div>
            </div>
            
            <!-- Section 15: Anything Else -->
            <div class="section">
                <h2>Section 15: Additional Information</h2>
                <h3>Anything Else You'd Like Us to Know</h3>
                <div class="long-text">${formData.anything_else || 'Nothing additional'}</div>
            </div>
            
            <!-- Section 16: Signature -->
            <div class="section">
                <h2>Section 16: Agreement & Signature</h2>
                <div class="info-grid">
                    <div class="field">
                        <span class="label">Digital Signature</span>
                        <span class="value">${formData.full_legal_name || 'Not signed'}</span>
                    </div>
                    <div class="field">
                        <span class="label">Date Signed</span>
                        <span class="value">${formData.signature_timestamp ? new Date(formData.signature_timestamp).toLocaleString() : 'Not signed'}</span>
                    </div>
                </div>
            </div>
            
            <div class="section" style="background: #f8f9fa; text-align: center; font-size: 0.9rem; color: #666;">
                <p>This intake form was submitted on ${report.created_at ? new Date(report.created_at).toLocaleString() : (formData.timestamp ? new Date(formData.timestamp).toLocaleString() : 'Date not available')}</p>
                <p>Be Well LifeStyle Centers - Total Transformation Program</p>
            </div>
        </body>
        </html>
    `;
}