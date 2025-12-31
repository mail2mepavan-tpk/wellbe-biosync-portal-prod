// tt-render-week.js - Serve cached HTML plans or regenerate if needed
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

// Standard disclaimer text
const DISCLAIMER_TEXT = `The information provided in this program is for educational and informational purposes only and is not intended as medical advice. It is not a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition. Never disregard professional medical advice or delay in seeking it because of something you have read in this program.

Individual results may vary. The Total Transformation program is designed to support your health goals but does not guarantee specific outcomes. Your success depends on many factors including but not limited to your starting point, adherence to the program, genetics, and overall health status.

Before beginning any new diet, exercise, or supplementation program, consult with your healthcare provider, especially if you have any pre-existing medical conditions or are taking any medications.`;

// In-office services blurb
const IN_OFFICE_BLURB = `<div class="in-office-notice">
    <strong>To be administered in-office. Please see the Front Desk to schedule your appointment.</strong>
</div>`;

// Generate full HTML from plan data
function generateHTML(plan, patient) {
    const {
        week_number,
        lab_date,
        bloodwork_insights,
        daily_structure,
        peptide_rotation,
        meal_structure,
        supplement_schedule,
        workout_plan,
        evening_routine,
        grocery_list,
        supplement_glossary,
        weekly_assessment_form
    } = plan;

    // Format date helper
    const formatDate = (dateStr) => {
        if (!dateStr) return 'Not available';
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    // Check if any items need in-office administration
    const hasInOfficeItems = () => {
        // Check peptides
        if (peptide_rotation?.days) {
            for (const day of peptide_rotation.days) {
                if (day.am?.some(p => p.in_office) || day.pm?.some(p => p.in_office)) {
                    return true;
                }
            }
        }
        // Check supplements
        if (supplement_schedule?.items?.some(s => s.in_office)) {
            return true;
        }
        return false;
    };

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Total Transformation - Week ${week_number} - ${patient.first_name} ${patient.last_name}</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            background: #f5f5f5;
            padding: 20px;
        }
        
        .container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            padding: 40px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        
        h1 {
            color: #A47C5B;
            margin-bottom: 10px;
            font-size: 2.5em;
        }
        
        h2 {
            color: #8B3A7C;
            margin-top: 30px;
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 2px solid #f0f0f0;
        }
        
        h3 {
            color: #666;
            margin-top: 20px;
            margin-bottom: 10px;
        }
        
        .jump-nav {
            background: #f8f9fa;
            padding: 15px;
            border-radius: 5px;
            margin-bottom: 30px;
        }
        
        .jump-nav a {
            color: #A47C5B;
            text-decoration: none;
            margin-right: 15px;
            font-weight: 500;
        }
        
        .jump-nav a:hover {
            text-decoration: underline;
        }
        
        .summary-box {
            background: linear-gradient(135deg, #A47C5B 0%, #8B3A7C 100%);
            color: white;
            padding: 25px;
            border-radius: 8px;
            margin-bottom: 30px;
        }
        
        .summary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
            margin-top: 15px;
        }
        
        .summary-item {
            background: rgba(255,255,255,0.1);
            padding: 10px;
            border-radius: 5px;
        }
        
        .summary-item strong {
            display: block;
            font-size: 0.9em;
            opacity: 0.8;
        }
        
        .insights-section {
            background: #fff9f0;
            padding: 20px;
            border-radius: 8px;
            border-left: 4px solid #ff9800;
            margin-bottom: 20px;
        }
        
        .insight-item {
            margin-bottom: 15px;
            padding-bottom: 15px;
            border-bottom: 1px solid #ffe0b2;
        }
        
        .insight-item:last-child {
            border-bottom: none;
            margin-bottom: 0;
            padding-bottom: 0;
        }
        
        .severity-high {
            color: #d32f2f;
        }
        
        .severity-moderate {
            color: #ff9800;
        }
        
        .severity-low {
            color: #4caf50;
        }
        
        .schedule-grid {
            display: grid;
            grid-template-columns: repeat(7, 1fr);
            gap: 10px;
            margin-top: 20px;
        }
        
        .day-card {
            background: #f5f5f5;
            padding: 15px;
            border-radius: 8px;
            text-align: center;
        }
        
        .day-card h4 {
            color: #8B3A7C;
            margin-bottom: 10px;
        }
        
        .am-section, .pm-section {
            margin-top: 10px;
            padding: 10px;
            background: white;
            border-radius: 5px;
        }
        
        .meal-card {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 15px;
        }
        
        .meal-time {
            color: #A47C5B;
            font-weight: bold;
            font-size: 1.2em;
        }
        
        .ingredients-list {
            margin-top: 10px;
            padding-left: 20px;
        }
        
        .workout-day {
            background: #e8f5e9;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 15px;
        }
        
        .exercise-list {
            margin-top: 15px;
        }
        
        .exercise-item {
            display: grid;
            grid-template-columns: 2fr 1fr 1fr 1fr;
            gap: 10px;
            padding: 10px;
            background: white;
            border-radius: 5px;
            margin-bottom: 5px;
        }
        
        .grocery-section {
            margin-bottom: 20px;
        }
        
        .grocery-category {
            background: #f5f5f5;
            padding: 15px;
            border-radius: 8px;
            margin-bottom: 10px;
        }
        
        .grocery-category h4 {
            color: #A47C5B;
            margin-bottom: 10px;
        }
        
        .grocery-item {
            display: flex;
            align-items: center;
            padding: 5px 0;
        }
        
        .grocery-item input[type="checkbox"] {
            margin-right: 10px;
        }
        
        .glossary-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 15px;
        }
        
        .glossary-item {
            background: #f8f9fa;
            padding: 15px;
            border-radius: 5px;
        }
        
        .glossary-term {
            font-weight: bold;
            color: #8B3A7C;
            margin-bottom: 5px;
        }
        
        .assessment-form {
            background: #f8f9fa;
            padding: 25px;
            border-radius: 8px;
        }
        
        .form-group {
            margin-bottom: 20px;
        }
        
        .form-group label {
            display: block;
            margin-bottom: 5px;
            font-weight: bold;
        }
        
        .scale-options {
            display: flex;
            gap: 15px;
            margin-top: 10px;
        }
        
        .scale-option {
            display: flex;
            align-items: center;
            gap: 5px;
        }
        
        textarea {
            width: 100%;
            padding: 10px;
            border: 1px solid #ddd;
            border-radius: 5px;
            resize: vertical;
            min-height: 80px;
        }
        
        .in-office-notice {
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            color: #856404;
            padding: 15px;
            border-radius: 5px;
            margin: 20px 0;
            text-align: center;
        }
        
        .disclaimer {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin-top: 40px;
            font-size: 0.9em;
            color: #666;
        }
        
        .disclaimer h3 {
            color: #333;
            margin-bottom: 15px;
        }
        
        @media print {
            body {
                background: white;
                padding: 0;
            }
            
            .container {
                box-shadow: none;
                padding: 20px;
            }
            
            .jump-nav {
                display: none;
            }
            
            .page-break {
                page-break-before: always;
            }
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>Total Transformation - Week ${week_number}</h1>
        
        <!-- Jump Navigation -->
        <div class="jump-nav">
            <strong>Jump To:</strong>
            <a href="#summary">Summary</a> •
            <a href="#overview">Overview</a> •
            <a href="#peptides">Peptides</a> •
            <a href="#meals">Meals</a> •
            <a href="#supplements">Supplements</a> •
            <a href="#workouts">Workouts</a> •
            <a href="#evening">Evening</a> •
            <a href="#grocery">Grocery</a> •
            <a href="#glossary">Glossary</a> •
            <a href="#bloodwork">Bloodwork</a> •
            <a href="#feedback">Feedback</a> •
            <a href="#disclaimer">Disclaimer</a>
        </div>
        
        <!-- Summary Box -->
        <div id="summary" class="summary-box">
            <h2 style="color: white; border: none;">Your Week ${week_number} Transformation Plan</h2>
            <div class="summary-grid">
                <div class="summary-item">
                    <strong>Patient</strong>
                    ${patient.first_name} ${patient.last_name}
                </div>
                <div class="summary-item">
                    <strong>Diet Type</strong>
                    ${meal_structure?.diet || 'Not specified'}
                </div>
                <div class="summary-item">
                    <strong>Prep Level</strong>
                    ${meal_structure?.prep || 'Not specified'}
                </div>
                <div class="summary-item">
                    <strong>Lab Date</strong>
                    ${formatDate(lab_date)}
                </div>
            </div>
        </div>
        
        <!-- Bloodwork Insights -->
        ${bloodwork_insights ? `
        <section id="bloodwork">
            <h2>Bloodwork Insights</h2>
            <div class="insights-section">
                <p><strong>Lab Date:</strong> ${formatDate(bloodwork_insights.lab_date)}</p>
                
                ${bloodwork_insights.insights?.length ? `
                <h3>Key Findings</h3>
                ${bloodwork_insights.insights.map(insight => `
                <div class="insight-item">
                    <h4 class="severity-${insight.severity}">${insight.title}</h4>
                    <p>${insight.why_it_matters}</p>
                </div>
                `).join('')}
                ` : ''}
                
                ${bloodwork_insights.recommendations?.length ? `
                <h3>Recommendations</h3>
                <ul>
                ${bloodwork_insights.recommendations.map(rec => `
                    <li>
                        <strong>${rec.action}</strong>
                        ${rec.follow_up_labs?.length ? `<br>Follow-up labs: ${rec.follow_up_labs.join(', ')}` : ''}
                    </li>
                `).join('')}
                </ul>
                ` : ''}
            </div>
        </section>
        ` : ''}
        
        <!-- Daily Structure Overview -->
        <section id="overview">
            <h2>Daily Structure Overview</h2>
            <div class="meal-card">
                <p><strong>Wake Time:</strong> ${daily_structure?.wake || 'Not specified'}</p>
                <p><strong>Bedtime:</strong> ${daily_structure?.bed || 'Not specified'}</p>
                <p><strong>Meal Times:</strong> ${daily_structure?.meals?.join(', ') || 'Not specified'}</p>
                <p><strong>Workout Days:</strong> ${daily_structure?.workout?.days?.join(', ') || 'Not specified'}</p>
                <p><strong>Preferred Workout Times:</strong> ${daily_structure?.workout?.preferred_times?.join(', ') || 'Flexible'}</p>
                ${daily_structure?.notes?.length ? `
                <p><strong>Notes:</strong></p>
                <ul>
                ${daily_structure.notes.map(note => `<li>${note}</li>`).join('')}
                </ul>
                ` : ''}
            </div>
        </section>
        
        <!-- Peptide & Injectable Rotation -->
        ${peptide_rotation?.days?.length ? `
        <section id="peptides" class="page-break">
            <h2>Peptide & Injectable Rotation (Week ${week_number})</h2>
            
            ${hasInOfficeItems() ? IN_OFFICE_BLURB : ''}
            
            <div class="schedule-grid">
                ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => {
                    const dayData = peptide_rotation.days.find(d => d.day === day);
                    return `
                    <div class="day-card">
                        <h4>${day}</h4>
                        ${dayData ? `
                            ${dayData.am?.length ? `
                            <div class="am-section">
                                <strong>AM</strong>
                                ${dayData.am.map(p => `
                                    <div>${p.name}<br>${p.dose_mg}mg (${p.draw_ml}mL)</div>
                                `).join('')}
                            </div>
                            ` : ''}
                            ${dayData.pm?.length ? `
                            <div class="pm-section">
                                <strong>PM</strong>
                                ${dayData.pm.map(p => `
                                    <div>${p.name}<br>${p.dose_mg}mg (${p.draw_ml}mL)</div>
                                `).join('')}
                            </div>
                            ` : ''}
                        ` : '<div style="color: #999;">Rest Day</div>'}
                    </div>
                    `;
                }).join('')}
            </div>
            
            ${peptide_rotation.rotation_notes?.length ? `
            <h3>Rotation Notes</h3>
            <ul>
            ${peptide_rotation.rotation_notes.map(note => `<li>${note}</li>`).join('')}
            </ul>
            ` : ''}
        </section>
        ` : ''}
        
        <!-- Daily Meal Structure -->
        <section id="meals" class="page-break">
            <h2>Daily Meal Structure</h2>
            <p><strong>Diet Type:</strong> ${meal_structure?.diet || 'Not specified'}</p>
            <p><strong>Prep Preference:</strong> ${meal_structure?.prep || 'Not specified'}</p>
            
            ${meal_structure?.meals?.map(meal => `
            <div class="meal-card">
                <div class="meal-time">${meal.label} - ${meal.time}</div>
                <h4>${meal.recipe}</h4>
                ${meal.ingredients?.length ? `
                <div class="ingredients-list">
                    <strong>Ingredients:</strong>
                    <ul>
                    ${meal.ingredients.map(ing => `<li>${ing.item} - ${ing.qty}</li>`).join('')}
                    </ul>
                </div>
                ` : ''}
                ${meal.prep_notes ? `<p><em>Prep: ${meal.prep_notes}</em></p>` : ''}
            </div>
            `).join('') || '<p>No meals specified</p>'}
            
            ${meal_structure?.snack_optional ? `
            <div class="meal-card">
                <div class="meal-time">Optional Snack - ${meal_structure.snack_optional.time}</div>
                <p><strong>Ideas:</strong> ${meal_structure.snack_optional.ideas?.join(', ') || 'None specified'}</p>
            </div>
            ` : ''}
        </section>
        
        <!-- Supplement & Medication Schedule -->
        <section id="supplements">
            <h2>Supplement & Medication Schedule</h2>
            ${supplement_schedule?.items?.length ? `
            <table style="width: 100%; border-collapse: collapse;">
                <thead>
                    <tr style="background: #f5f5f5;">
                        <th style="padding: 10px; text-align: left;">Time</th>
                        <th style="padding: 10px; text-align: left;">Supplement</th>
                        <th style="padding: 10px; text-align: left;">Dose</th>
                        <th style="padding: 10px; text-align: left;">Notes</th>
                    </tr>
                </thead>
                <tbody>
                ${supplement_schedule.items.map(item => `
                    <tr style="border-bottom: 1px solid #eee;">
                        <td style="padding: 10px;">${item.time}</td>
                        <td style="padding: 10px;"><strong>${item.name}</strong></td>
                        <td style="padding: 10px;">${item.dose}</td>
                        <td style="padding: 10px;">${item.notes || ''}</td>
                    </tr>
                `).join('')}
                </tbody>
            </table>
            ` : '<p>No supplements scheduled</p>'}
        </section>
        
        <!-- Workout Plan -->
        <section id="workouts" class="page-break">
            <h2>Workout Plan</h2>
            <p><strong>Location:</strong> ${workout_plan?.location || 'Not specified'}</p>
            <p><strong>Session Length:</strong> ${workout_plan?.session_length_min || '30'} minutes</p>
            
            ${workout_plan?.split?.map(day => `
            <div class="workout-day">
                <h3>${day.day} - ${day.focus}</h3>
                <p><strong>Style:</strong> ${day.style}</p>
                
                ${day.exercises?.length ? `
                <div class="exercise-list">
                    <div class="exercise-item" style="font-weight: bold;">
                        <div>Exercise</div>
                        <div>Sets</div>
                        <div>Reps</div>
                        <div>Rest</div>
                    </div>
                    ${day.exercises.map(ex => `
                    <div class="exercise-item">
                        <div>${ex.name}</div>
                        <div>${ex.sets}</div>
                        <div>${ex.reps}</div>
                        <div>${ex.rest_sec}s</div>
                    </div>
                    `).join('')}
                </div>
                ` : ''}
            </div>
            `).join('') || '<p>No workouts scheduled</p>'}
            
            ${workout_plan?.constraints?.length ? `
            <h3>Schedule Constraints</h3>
            <ul>
            ${workout_plan.constraints.map(c => `<li>${c}</li>`).join('')}
            </ul>
            ` : ''}
        </section>
        
        <!-- Evening Routine -->
        <section id="evening">
            <h2>Evening Routine</h2>
            <div class="meal-card">
                <p><strong>Red Light Glasses:</strong> Start at ${evening_routine?.red_glasses_start || 'Not specified'}</p>
                <p><strong>Screen Cutoff:</strong> ${evening_routine?.screen_cutoff || 'Not specified'}</p>
                <p><strong>Breathwork:</strong> ${evening_routine?.breathwork?.duration_min || '5'} minutes of ${evening_routine?.breathwork?.protocol || '4-7-8'} breathing</p>
                <p><strong>Lights Out:</strong> ${evening_routine?.lights_out || 'Not specified'}</p>
                
                ${evening_routine?.extras?.length ? `
                <h3>Additional Tips</h3>
                <ul>
                ${evening_routine.extras.map(extra => `<li>${extra}</li>`).join('')}
                </ul>
                ` : ''}
            </div>
        </section>
        
        <!-- Grocery List -->
        <section id="grocery" class="page-break">
            <h2>Grocery List</h2>
            ${grocery_list?.sections ? Object.entries(grocery_list.sections).map(([category, items]) => `
            <div class="grocery-section">
                <div class="grocery-category">
                    <h4>${category}</h4>
                    ${items.map(item => `
                    <div class="grocery-item">
                        <input type="checkbox">
                        <span>${item.item} - ${item.qty}</span>
                    </div>
                    `).join('')}
                </div>
            </div>
            `).join('') : '<p>No grocery items listed</p>'}
        </section>
        
        <!-- Supplement Glossary -->
        <section id="glossary">
            <h2>Supplement Glossary</h2>
            <div class="glossary-grid">
                ${supplement_glossary ? Object.entries(supplement_glossary).map(([term, definition]) => `
                <div class="glossary-item">
                    <div class="glossary-term">${term}</div>
                    <div>${definition}</div>
                </div>
                `).join('') : '<p>No glossary items</p>'}
            </div>
        </section>
        
        <!-- Weekly Self-Assessment -->
        <section id="feedback" class="page-break">
            <h2>Weekly Self-Assessment</h2>
            <div class="assessment-form">
                <p>Please complete this assessment at the end of Week ${week_number}:</p>
                
                ${weekly_assessment_form?.questions?.map(q => `
                <div class="form-group">
                    <label>${q.prompt}</label>
                    ${q.type === 'scale' ? `
                    <div class="scale-options">
                        ${Array.from({length: q.max - q.min + 1}, (_, i) => q.min + i).map(val => `
                        <div class="scale-option">
                            <input type="radio" name="${q.id}" value="${val}" id="${q.id}_${val}">
                            <label for="${q.id}_${val}">${val}</label>
                        </div>
                        `).join('')}
                    </div>
                    ` : `
                    <textarea name="${q.id}" placeholder="Your response..."></textarea>
                    `}
                </div>
                `).join('') || '<p>No assessment questions</p>'}
            </div>
        </section>
        
        <!-- Disclaimer -->
        <section id="disclaimer" class="disclaimer">
            <h3>Important Disclaimer</h3>
            <p>${DISCLAIMER_TEXT}</p>
        </section>
    </div>
</body>
</html>`;
}

// Main handler
exports.handler = async (event) => {
    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const plan_id = event.queryStringParameters?.plan_id;
        
        if (!plan_id) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Missing plan_id parameter' })
            };
        }

        // Fetch plan from database
        const { data: plan, error: planError } = await supabase
            .from('tt_structured_plans')
            .select('*, patient:patient_id(first_name, last_name, date_of_birth)')
            .eq('id', plan_id)
            .single();

        if (planError || !plan) {
            return {
                statusCode: 404,
                body: JSON.stringify({ error: 'Plan not found' })
            };
        }

        // Check if HTML is cached and up to date
        let html = plan.html_render;
        
        if (!html || html.includes('JSON.stringify')) {
            // Regenerate HTML
            html = generateHTML(plan, plan.patient);
            
            // Update cache
            await supabase
                .from('tt_structured_plans')
                .update({ html_render: html })
                .eq('id', plan_id);
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'text/html',
                'Cache-Control': 'private, max-age=3600'
            },
            body: html
        };

    } catch (error) {
        console.error('Error rendering week plan:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message })
        };
    }
};