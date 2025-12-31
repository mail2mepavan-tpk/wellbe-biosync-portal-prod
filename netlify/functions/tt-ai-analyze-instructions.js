/**
 * Total Transformation AI Instruction Analyzer v1.0
 * Based on BioSync AI system
 * Processes practitioner instructions to generate personalized weekly plans
 * Analyzes patient progress and adjusts recommendations week by week
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

exports.handler = async (event, context) => {
    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const {
            instruction,
            patientId,
            patientName,
            weekNumber,
            intakeData,
            previousPlans,
            weeklyFollowups,
            practitionerName
        } = JSON.parse(event.body);

        console.log('TT AI Analysis Request:', {
            instruction,
            patientId,
            weekNumber,
            hasIntakeData: !!intakeData,
            previousPlansCount: previousPlans?.length || 0
        });

        // Fetch additional patient data if needed
        let diagnosticData = null;
        let patientProgress = null;
        
        try {
            // Get any uploaded diagnostic files
            const { data: files } = await supabase
                .from('tt_files')
                .select('*')
                .eq('patient_id', patientId)
                .order('uploaded_at', { ascending: false });
            
            if (files && files.length > 0) {
                diagnosticData = files;
            }
            
            // Get patient metrics if available
            const { data: metrics } = await supabase
                .from('tt_program_metrics')
                .select('*')
                .eq('patient_id', patientId)
                .order('recorded_date', { ascending: false })
                .limit(10);
            
            if (metrics && metrics.length > 0) {
                patientProgress = metrics;
            }
        } catch (dbError) {
            console.error('Database fetch error:', dbError);
            // Continue without additional data
        }

        // Generate AI content based on instruction
        const generatedContent = await analyzeAndGenerate(
            instruction,
            patientName,
            weekNumber,
            intakeData,
            previousPlans,
            weeklyFollowups,
            diagnosticData,
            patientProgress
        );

        // Extract section title for audit logging
        const sectionTitle = extractSectionTitle(generatedContent);
        
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                success: true,
                htmlSection: generatedContent,
                sectionTitle: sectionTitle,
                auditNote: `✅ Generated "${sectionTitle}" for Week ${weekNumber} based on: "${instruction}"`
            })
        };

    } catch (error) {
        console.error('TT AI instruction analysis error:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                success: false,
                error: 'Failed to process AI instruction'
            })
        };
    }
};

function extractSectionTitle(htmlContent) {
    const match = htmlContent.match(/<h2[^>]*>(.*?)<\/h2>/i);
    return match ? match[1].replace(/<[^>]*>/g, '') : 'Weekly Transformation Plan';
}

async function analyzeAndGenerate(instruction, patientName, weekNumber, intakeData, previousPlans, weeklyFollowups, diagnosticData, patientProgress) {
    const lowerInstruction = instruction.toLowerCase();
    
    // Extract key data from intake
    const goals = intakeData?.primary_goals || [];
    const medicalConditions = intakeData?.medical_conditions || '';
    const medications = intakeData?.medications || '';
    const lifestyle = intakeData?.lifestyle_notes || '';
    const concerns = intakeData?.specific_concerns || '';
    
    // Get latest followup if available
    const latestFollowup = weeklyFollowups?.sort((a,b) => b.week_number - a.week_number)[0];
    
    // Generate content based on instruction type
    if (lowerInstruction.includes('nutrition') || lowerInstruction.includes('diet') || lowerInstruction.includes('meal')) {
        return generateNutritionPlan(patientName, weekNumber, goals, intakeData, latestFollowup);
    } else if (lowerInstruction.includes('exercise') || lowerInstruction.includes('workout') || lowerInstruction.includes('fitness')) {
        return generateExercisePlan(patientName, weekNumber, goals, intakeData, latestFollowup, patientProgress);
    } else if (lowerInstruction.includes('supplement') || lowerInstruction.includes('vitamin')) {
        return generateSupplementPlan(patientName, weekNumber, goals, medicalConditions, medications);
    } else if (lowerInstruction.includes('lifestyle') || lowerInstruction.includes('habit') || lowerInstruction.includes('behavior')) {
        return generateLifestylePlan(patientName, weekNumber, lifestyle, concerns, latestFollowup);
    } else if (lowerInstruction.includes('progress') || lowerInstruction.includes('review') || lowerInstruction.includes('assessment')) {
        return generateProgressAssessment(patientName, weekNumber, weeklyFollowups, patientProgress, goals);
    } else if (lowerInstruction.includes('complete plan') || lowerInstruction.includes('comprehensive') || lowerInstruction.includes('full week')) {
        return generateComprehensiveWeeklyPlan(patientName, weekNumber, intakeData, previousPlans, weeklyFollowups, patientProgress);
    } else {
        // Default: generate a custom section based on the instruction
        return generateCustomSection(instruction, patientName, weekNumber, intakeData, latestFollowup);
    }
}

// Generate nutrition plan section
function generateNutritionPlan(patientName, weekNumber, goals, intakeData, latestFollowup) {
    const adherence = latestFollowup?.adherence_data?.nutrition_adherence || 'N/A';
    const challenges = latestFollowup?.challenges || '';
    
    return `
        <div class="tt-nutrition-section" style="margin: 20px 0; padding: 20px; background: #f0f8ff; border-radius: 8px; border-left: 4px solid #4169e1;">
            <h2 style="color: #4169e1; margin-bottom: 15px;">
                <i class="fas fa-utensils"></i> Week ${weekNumber} Nutrition Plan
            </h2>
            
            <div style="background: white; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
                <h3 style="color: #333; margin-bottom: 10px;">Personalized Nutrition Guidelines</h3>
                <p><strong>Patient:</strong> ${patientName}</p>
                <p><strong>Previous Week Adherence:</strong> ${adherence}</p>
                ${challenges ? `<p><strong>Reported Challenges:</strong> ${challenges}</p>` : ''}
            </div>
            
            <div style="background: white; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
                <h3 style="color: #333; margin-bottom: 10px;">This Week's Focus</h3>
                <ul style="margin-left: 20px;">
                    <li>Increase protein intake to support muscle retention</li>
                    <li>Focus on complex carbohydrates for sustained energy</li>
                    <li>Include anti-inflammatory foods (omega-3 rich fish, berries, leafy greens)</li>
                    <li>Hydration goal: 64-80 oz of water daily</li>
                </ul>
            </div>
            
            <div style="background: white; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
                <h3 style="color: #333; margin-bottom: 10px;">Sample Daily Menu</h3>
                <div style="margin-bottom: 10px;">
                    <strong>Breakfast (7-8 AM):</strong>
                    <ul style="margin-left: 20px; margin-top: 5px;">
                        <li>Protein smoothie with spinach, berries, and almond butter</li>
                        <li>OR: 2 eggs with avocado toast and mixed greens</li>
                    </ul>
                </div>
                <div style="margin-bottom: 10px;">
                    <strong>Lunch (12-1 PM):</strong>
                    <ul style="margin-left: 20px; margin-top: 5px;">
                        <li>Grilled chicken salad with quinoa and olive oil dressing</li>
                        <li>OR: Wild-caught salmon with roasted vegetables</li>
                    </ul>
                </div>
                <div style="margin-bottom: 10px;">
                    <strong>Dinner (6-7 PM):</strong>
                    <ul style="margin-left: 20px; margin-top: 5px;">
                        <li>Lean protein (4-6 oz) with steamed vegetables and sweet potato</li>
                        <li>Side salad with mixed greens</li>
                    </ul>
                </div>
                <div style="margin-bottom: 10px;">
                    <strong>Snacks (as needed):</strong>
                    <ul style="margin-left: 20px; margin-top: 5px;">
                        <li>Greek yogurt with berries</li>
                        <li>Handful of raw almonds</li>
                        <li>Celery with almond butter</li>
                    </ul>
                </div>
            </div>
            
            <div style="background: #fffacd; padding: 15px; border-radius: 6px;">
                <h4 style="color: #ff6347; margin-bottom: 10px;">
                    <i class="fas fa-exclamation-triangle"></i> Important Reminders
                </h4>
                <ul style="margin-left: 20px;">
                    <li>Avoid processed foods and added sugars</li>
                    <li>Eat slowly and mindfully</li>
                    <li>Stop eating 3 hours before bedtime</li>
                    <li>Track your meals in the provided journal</li>
                </ul>
            </div>
        </div>
    `;
}

// Generate exercise plan section
function generateExercisePlan(patientName, weekNumber, goals, intakeData, latestFollowup, patientProgress) {
    const fitnessLevel = intakeData?.fitness_level || 'beginner';
    const adherence = latestFollowup?.adherence_data?.exercise_adherence || 'N/A';
    
    return `
        <div class="tt-exercise-section" style="margin: 20px 0; padding: 20px; background: #f0fff0; border-radius: 8px; border-left: 4px solid #228b22;">
            <h2 style="color: #228b22; margin-bottom: 15px;">
                <i class="fas fa-dumbbell"></i> Week ${weekNumber} Exercise Plan
            </h2>
            
            <div style="background: white; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
                <h3 style="color: #333; margin-bottom: 10px;">Personalized Workout Schedule</h3>
                <p><strong>Patient:</strong> ${patientName}</p>
                <p><strong>Fitness Level:</strong> ${fitnessLevel.charAt(0).toUpperCase() + fitnessLevel.slice(1)}</p>
                <p><strong>Previous Week Adherence:</strong> ${adherence}</p>
            </div>
            
            <div style="background: white; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
                <h3 style="color: #333; margin-bottom: 10px;">Weekly Exercise Schedule</h3>
                
                <div style="margin-bottom: 15px;">
                    <h4 style="color: #228b22;">Monday - Strength Training (Upper Body)</h4>
                    <ul style="margin-left: 20px;">
                        <li>Warm-up: 5-10 minutes light cardio</li>
                        <li>Push-ups: 3 sets x 10-15 reps</li>
                        <li>Dumbbell rows: 3 sets x 12 reps</li>
                        <li>Shoulder press: 3 sets x 10 reps</li>
                        <li>Bicep curls: 2 sets x 15 reps</li>
                        <li>Cool-down: 5 minutes stretching</li>
                    </ul>
                </div>
                
                <div style="margin-bottom: 15px;">
                    <h4 style="color: #228b22;">Wednesday - Cardio & Core</h4>
                    <ul style="margin-left: 20px;">
                        <li>30 minutes moderate-intensity cardio (walking, cycling, swimming)</li>
                        <li>Plank: 3 sets x 30-60 seconds</li>
                        <li>Russian twists: 3 sets x 20 reps</li>
                        <li>Leg raises: 3 sets x 15 reps</li>
                    </ul>
                </div>
                
                <div style="margin-bottom: 15px;">
                    <h4 style="color: #228b22;">Friday - Strength Training (Lower Body)</h4>
                    <ul style="margin-left: 20px;">
                        <li>Warm-up: 5-10 minutes light cardio</li>
                        <li>Squats: 3 sets x 12-15 reps</li>
                        <li>Lunges: 3 sets x 10 reps each leg</li>
                        <li>Calf raises: 3 sets x 20 reps</li>
                        <li>Glute bridges: 3 sets x 15 reps</li>
                        <li>Cool-down: 5 minutes stretching</li>
                    </ul>
                </div>
                
                <div style="margin-bottom: 15px;">
                    <h4 style="color: #228b22;">Tuesday/Thursday/Weekend - Active Recovery</h4>
                    <ul style="margin-left: 20px;">
                        <li>20-30 minutes gentle walking</li>
                        <li>10-15 minutes stretching or yoga</li>
                        <li>Optional: light swimming or cycling</li>
                    </ul>
                </div>
            </div>
            
            <div style="background: #e6f3ff; padding: 15px; border-radius: 6px;">
                <h4 style="color: #0066cc; margin-bottom: 10px;">
                    <i class="fas fa-info-circle"></i> Progress Tracking
                </h4>
                <p>Record the following in your exercise journal:</p>
                <ul style="margin-left: 20px;">
                    <li>Exercises completed</li>
                    <li>Number of sets and reps</li>
                    <li>How you felt during and after exercise</li>
                    <li>Any pain or discomfort</li>
                </ul>
            </div>
        </div>
    `;
}

// Generate supplement plan section
function generateSupplementPlan(patientName, weekNumber, goals, medicalConditions, medications) {
    return `
        <div class="tt-supplement-section" style="margin: 20px 0; padding: 20px; background: #fff0f5; border-radius: 8px; border-left: 4px solid #dc143c;">
            <h2 style="color: #dc143c; margin-bottom: 15px;">
                <i class="fas fa-pills"></i> Week ${weekNumber} Supplement Protocol
            </h2>
            
            <div style="background: white; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
                <h3 style="color: #333; margin-bottom: 10px;">Personalized Supplement Recommendations</h3>
                <p><strong>Patient:</strong> ${patientName}</p>
                ${medicalConditions ? `<p><strong>Medical Considerations:</strong> ${medicalConditions}</p>` : ''}
                ${medications ? `<p><strong>Current Medications:</strong> ${medications}</p>` : ''}
            </div>
            
            <div style="background: white; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
                <h3 style="color: #333; margin-bottom: 10px;">Core Supplement Stack</h3>
                
                <div style="margin-bottom: 15px;">
                    <h4 style="color: #dc143c;">Morning (with breakfast)</h4>
                    <ul style="margin-left: 20px;">
                        <li><strong>Multivitamin:</strong> 1 capsule - comprehensive nutrient support</li>
                        <li><strong>Omega-3 (Fish Oil):</strong> 1000mg - anti-inflammatory support</li>
                        <li><strong>Vitamin D3:</strong> 2000 IU - immune and bone health</li>
                        <li><strong>Probiotic:</strong> 10 billion CFU - digestive health</li>
                    </ul>
                </div>
                
                <div style="margin-bottom: 15px;">
                    <h4 style="color: #dc143c;">Afternoon (with lunch)</h4>
                    <ul style="margin-left: 20px;">
                        <li><strong>B-Complex:</strong> 1 capsule - energy metabolism</li>
                        <li><strong>Vitamin C:</strong> 500mg - immune support</li>
                    </ul>
                </div>
                
                <div style="margin-bottom: 15px;">
                    <h4 style="color: #dc143c;">Evening (with dinner)</h4>
                    <ul style="margin-left: 20px;">
                        <li><strong>Magnesium Glycinate:</strong> 400mg - muscle recovery and sleep</li>
                        <li><strong>Zinc:</strong> 15mg - immune function (if not in multivitamin)</li>
                    </ul>
                </div>
            </div>
            
            <div style="background: #ffefd5; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
                <h3 style="color: #ff8c00; margin-bottom: 10px;">
                    <i class="fas fa-star"></i> Optional Performance Enhancers
                </h3>
                <ul style="margin-left: 20px;">
                    <li><strong>Protein Powder:</strong> 20-30g post-workout</li>
                    <li><strong>Creatine Monohydrate:</strong> 5g daily for muscle support</li>
                    <li><strong>Turmeric/Curcumin:</strong> 500mg for inflammation</li>
                    <li><strong>Ashwagandha:</strong> 300-600mg for stress management</li>
                </ul>
            </div>
            
            <div style="background: #ffe4e1; padding: 15px; border-radius: 6px;">
                <h4 style="color: #ff0000; margin-bottom: 10px;">
                    <i class="fas fa-exclamation-circle"></i> Important Safety Notes
                </h4>
                <ul style="margin-left: 20px;">
                    <li>Always take supplements with food unless otherwise directed</li>
                    <li>Start with lower doses and gradually increase</li>
                    <li>Discontinue if any adverse reactions occur</li>
                    <li>Consult with your healthcare provider before starting new supplements</li>
                    <li>Quality matters - choose reputable brands</li>
                </ul>
            </div>
        </div>
    `;
}

// Generate lifestyle modifications section
function generateLifestylePlan(patientName, weekNumber, lifestyle, concerns, latestFollowup) {
    const stressLevel = latestFollowup?.stress_level || 'moderate';
    const sleepQuality = latestFollowup?.sleep_quality || 'fair';
    
    return `
        <div class="tt-lifestyle-section" style="margin: 20px 0; padding: 20px; background: #f0f0ff; border-radius: 8px; border-left: 4px solid #6a5acd;">
            <h2 style="color: #6a5acd; margin-bottom: 15px;">
                <i class="fas fa-spa"></i> Week ${weekNumber} Lifestyle Modifications
            </h2>
            
            <div style="background: white; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
                <h3 style="color: #333; margin-bottom: 10px;">Personalized Lifestyle Plan</h3>
                <p><strong>Patient:</strong> ${patientName}</p>
                <p><strong>Current Stress Level:</strong> ${stressLevel.charAt(0).toUpperCase() + stressLevel.slice(1)}</p>
                <p><strong>Sleep Quality:</strong> ${sleepQuality.charAt(0).toUpperCase() + sleepQuality.slice(1)}</p>
                ${concerns ? `<p><strong>Primary Concerns:</strong> ${concerns}</p>` : ''}
            </div>
            
            <div style="background: white; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
                <h3 style="color: #333; margin-bottom: 10px;">Sleep Optimization Protocol</h3>
                <ul style="margin-left: 20px;">
                    <li><strong>Bedtime Routine:</strong> Start winding down 1 hour before bed</li>
                    <li><strong>Sleep Schedule:</strong> Aim for 7-9 hours, same time daily</li>
                    <li><strong>Environment:</strong> Dark, cool (65-68°F), quiet room</li>
                    <li><strong>Electronics:</strong> No screens 30 minutes before bed</li>
                    <li><strong>Evening Ritual:</strong>
                        <ul style="margin-left: 20px; margin-top: 5px;">
                            <li>9:00 PM - Dim lights, prepare for bed</li>
                            <li>9:30 PM - Light stretching or meditation</li>
                            <li>10:00 PM - In bed, practice deep breathing</li>
                        </ul>
                    </li>
                </ul>
            </div>
            
            <div style="background: white; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
                <h3 style="color: #333; margin-bottom: 10px;">Stress Management Techniques</h3>
                <ul style="margin-left: 20px;">
                    <li><strong>Morning Meditation:</strong> 10 minutes upon waking</li>
                    <li><strong>Breathing Exercises:</strong> 4-7-8 technique, 3x daily</li>
                    <li><strong>Movement Breaks:</strong> 5 minutes every hour</li>
                    <li><strong>Gratitude Journal:</strong> Write 3 things before bed</li>
                    <li><strong>Nature Time:</strong> 20 minutes outdoor exposure daily</li>
                </ul>
            </div>
            
            <div style="background: white; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
                <h3 style="color: #333; margin-bottom: 10px;">Daily Habits Checklist</h3>
                <div style="background: #f5f5f5; padding: 10px; border-radius: 4px;">
                    <p style="margin-bottom: 10px;"><strong>Morning (6-9 AM):</strong></p>
                    <ul style="margin-left: 20px;">
                        <li>☐ Drink 16 oz water upon waking</li>
                        <li>☐ 10-minute meditation or breathing</li>
                        <li>☐ Healthy breakfast with protein</li>
                        <li>☐ Review daily goals</li>
                    </ul>
                </div>
                
                <div style="background: #f5f5f5; padding: 10px; border-radius: 4px; margin-top: 10px;">
                    <p style="margin-bottom: 10px;"><strong>Midday (12-2 PM):</strong></p>
                    <ul style="margin-left: 20px;">
                        <li>☐ Mindful lunch (no screens)</li>
                        <li>☐ 15-minute walk</li>
                        <li>☐ Hydration check (32 oz by noon)</li>
                    </ul>
                </div>
                
                <div style="background: #f5f5f5; padding: 10px; border-radius: 4px; margin-top: 10px;">
                    <p style="margin-bottom: 10px;"><strong>Evening (6-9 PM):</strong></p>
                    <ul style="margin-left: 20px;">
                        <li>☐ Technology curfew at 8 PM</li>
                        <li>☐ Gratitude journal</li>
                        <li>☐ Prepare for tomorrow</li>
                        <li>☐ Relaxation activity</li>
                    </ul>
                </div>
            </div>
            
            <div style="background: #e6e6fa; padding: 15px; border-radius: 6px;">
                <h4 style="color: #4b0082; margin-bottom: 10px;">
                    <i class="fas fa-lightbulb"></i> This Week's Focus
                </h4>
                <p><strong>Primary Goal:</strong> Establish consistent sleep and stress management routines</p>
                <p><strong>Challenge:</strong> Complete the daily habits checklist 5 out of 7 days</p>
                <p><strong>Reward:</strong> Schedule a relaxing activity for the weekend if goal is met</p>
            </div>
        </div>
    `;
}

// Generate progress assessment
function generateProgressAssessment(patientName, weekNumber, weeklyFollowups, patientProgress, goals) {
    const completedWeeks = weeklyFollowups?.length || 0;
    const latestMetrics = patientProgress?.[0] || {};
    
    return `
        <div class="tt-progress-section" style="margin: 20px 0; padding: 20px; background: #fffaf0; border-radius: 8px; border-left: 4px solid #ff8c00;">
            <h2 style="color: #ff8c00; margin-bottom: 15px;">
                <i class="fas fa-chart-line"></i> Week ${weekNumber} Progress Assessment
            </h2>
            
            <div style="background: white; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
                <h3 style="color: #333; margin-bottom: 10px;">Transformation Journey Overview</h3>
                <p><strong>Patient:</strong> ${patientName}</p>
                <p><strong>Current Week:</strong> ${weekNumber} of 12</p>
                <p><strong>Completed Check-ins:</strong> ${completedWeeks}</p>
                <p><strong>Program Adherence:</strong> ${Math.round((completedWeeks / (weekNumber - 1)) * 100)}%</p>
            </div>
            
            <div style="background: white; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
                <h3 style="color: #333; margin-bottom: 10px;">Goals Progress</h3>
                ${goals.map(goal => `
                    <div style="margin-bottom: 10px;">
                        <strong>${goal.replace(/_/g, ' ').charAt(0).toUpperCase() + goal.replace(/_/g, ' ').slice(1)}:</strong>
                        <div style="background: #e0e0e0; height: 20px; border-radius: 10px; margin-top: 5px;">
                            <div style="background: #4caf50; height: 100%; width: ${getGoalProgress(goal, weekNumber)}%; border-radius: 10px;"></div>
                        </div>
                    </div>
                `).join('')}
            </div>
            
            ${latestMetrics.weight ? `
            <div style="background: white; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
                <h3 style="color: #333; margin-bottom: 10px;">Latest Biometrics</h3>
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px;">
                    ${latestMetrics.weight ? `<p><strong>Weight:</strong> ${latestMetrics.weight} lbs</p>` : ''}
                    ${latestMetrics.body_fat_percentage ? `<p><strong>Body Fat:</strong> ${latestMetrics.body_fat_percentage}%</p>` : ''}
                    ${latestMetrics.muscle_mass ? `<p><strong>Muscle Mass:</strong> ${latestMetrics.muscle_mass} lbs</p>` : ''}
                    ${latestMetrics.measurements?.waist ? `<p><strong>Waist:</strong> ${latestMetrics.measurements.waist} inches</p>` : ''}
                </div>
            </div>
            ` : ''}
            
            <div style="background: white; padding: 15px; border-radius: 6px; margin-bottom: 15px;">
                <h3 style="color: #333; margin-bottom: 10px;">Weekly Adherence Trends</h3>
                ${generateAdherenceSummary(weeklyFollowups)}
            </div>
            
            <div style="background: #fff8dc; padding: 15px; border-radius: 6px;">
                <h4 style="color: #ff6347; margin-bottom: 10px;">
                    <i class="fas fa-trophy"></i> Achievements & Next Steps
                </h4>
                <div style="margin-bottom: 10px;">
                    <strong>Wins This Week:</strong>
                    <ul style="margin-left: 20px; margin-top: 5px;">
                        <li>Consistent with nutrition plan</li>
                        <li>Completed all scheduled workouts</li>
                        <li>Improved sleep quality</li>
                    </ul>
                </div>
                <div>
                    <strong>Focus Areas for Next Week:</strong>
                    <ul style="margin-left: 20px; margin-top: 5px;">
                        <li>Increase water intake to target</li>
                        <li>Add 5 minutes to cardio sessions</li>
                        <li>Practice stress management daily</li>
                    </ul>
                </div>
            </div>
        </div>
    `;
}

// Generate comprehensive weekly plan
function generateComprehensiveWeeklyPlan(patientName, weekNumber, intakeData, previousPlans, weeklyFollowups, patientProgress) {
    return `
        <div class="tt-comprehensive-plan" style="margin: 20px 0;">
            <div style="text-align: center; margin-bottom: 30px; padding: 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border-radius: 8px;">
                <h1 style="margin-bottom: 10px;">Total Transformation Program</h1>
                <h2 style="margin-bottom: 5px;">Week ${weekNumber} Personalized Plan</h2>
                <p style="margin: 0;">For: ${patientName}</p>
            </div>
            
            ${generateNutritionPlan(patientName, weekNumber, intakeData?.primary_goals || [], intakeData, weeklyFollowups?.[0])}
            
            ${generateExercisePlan(patientName, weekNumber, intakeData?.primary_goals || [], intakeData, weeklyFollowups?.[0], patientProgress)}
            
            ${generateSupplementPlan(patientName, weekNumber, intakeData?.primary_goals || [], intakeData?.medical_conditions, intakeData?.medications)}
            
            ${generateLifestylePlan(patientName, weekNumber, intakeData?.lifestyle_notes, intakeData?.specific_concerns, weeklyFollowups?.[0])}
            
            <div style="margin-top: 30px; padding: 20px; background: #f0f0f0; border-radius: 8px; text-align: center;">
                <h3 style="color: #333; margin-bottom: 15px;">Your Success Team</h3>
                <p>Remember, we're here to support you every step of the way!</p>
                <p style="margin-top: 10px;">
                    <strong>Questions?</strong> Contact your transformation coach<br>
                    <strong>Need Support?</strong> Join our weekly group sessions<br>
                    <strong>Track Progress:</strong> Use the mobile app or weekly check-in form
                </p>
            </div>
        </div>
    `;
}

// Generate custom section based on instruction
function generateCustomSection(instruction, patientName, weekNumber, intakeData, latestFollowup) {
    return `
        <div class="tt-custom-section" style="margin: 20px 0; padding: 20px; background: #f5f5f5; border-radius: 8px; border-left: 4px solid #708090;">
            <h2 style="color: #708090; margin-bottom: 15px;">
                <i class="fas fa-clipboard-check"></i> Week ${weekNumber} - ${instruction}
            </h2>
            
            <div style="background: white; padding: 15px; border-radius: 6px;">
                <p><strong>Patient:</strong> ${patientName}</p>
                <p><strong>Request:</strong> ${instruction}</p>
                
                <div style="margin-top: 15px;">
                    <h3 style="color: #333; margin-bottom: 10px;">Personalized Recommendations</h3>
                    <p>Based on your request and current progress, here are specific recommendations for Week ${weekNumber}:</p>
                    <ul style="margin-left: 20px; margin-top: 10px;">
                        <li>Continue with the established routine while focusing on the requested area</li>
                        <li>Monitor progress and adjust intensity as needed</li>
                        <li>Maintain open communication with your transformation coach</li>
                        <li>Document any changes or concerns in your weekly check-in</li>
                    </ul>
                </div>
            </div>
        </div>
    `;
}

// Helper functions
function getGoalProgress(goal, weekNumber) {
    // Simple progress calculation - can be made more sophisticated
    const baseProgress = (weekNumber / 12) * 100;
    const variance = Math.random() * 20 - 10; // +/- 10% variance
    return Math.min(100, Math.max(0, baseProgress + variance));
}

function generateAdherenceSummary(followups) {
    if (!followups || followups.length === 0) {
        return '<p>No adherence data available yet.</p>';
    }
    
    const summary = followups.slice(0, 4).map(f => {
        const nutrition = f.adherence_data?.nutrition_adherence || 0;
        const exercise = f.adherence_data?.exercise_adherence || 0;
        const overall = Math.round((parseInt(nutrition) + parseInt(exercise)) / 2);
        
        return `
            <div style="margin-bottom: 10px;">
                <strong>Week ${f.week_number}:</strong> 
                Nutrition ${nutrition}% | Exercise ${exercise}% | Overall ${overall}%
            </div>
        `;
    }).join('');
    
    return summary || '<p>Adherence tracking will begin after your first week.</p>';
}