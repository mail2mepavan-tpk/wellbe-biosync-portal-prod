// tt-next-week-from-checkin.js - Generate next week's plan based on check-in feedback
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

// Analyze check-in responses to determine adjustments
function analyzeCheckinForAdjustments(checkinData) {
    const adjustments = {
        increaseIntensity: false,
        decreaseIntensity: false,
        modifyDiet: false,
        adjustSupplement: false,
        changeWorkout: false,
        improveAdherence: false,
        addressChallenges: [],
        specificRequests: []
    };
    
    if (!checkinData || !checkinData.responses) {
        return adjustments;
    }
    
    const responses = checkinData.responses;
    
    // Check adherence (scale 1-5)
    if (responses.adherence) {
        if (responses.adherence <= 2) {
            adjustments.improveAdherence = true;
            adjustments.decreaseIntensity = true;
        } else if (responses.adherence >= 4) {
            adjustments.increaseIntensity = true;
        }
    }
    
    // Check energy levels (scale 1-5)
    if (responses.energy) {
        if (responses.energy <= 2) {
            adjustments.decreaseIntensity = true;
            adjustments.adjustSupplement = true;
        } else if (responses.energy >= 4) {
            adjustments.increaseIntensity = true;
        }
    }
    
    // Check sleep quality (scale 1-5)
    if (responses.sleep_quality) {
        if (responses.sleep_quality <= 2) {
            adjustments.adjustSupplement = true; // May need sleep support
        }
    }
    
    // Parse challenges text
    if (responses.challenges) {
        const challenges = responses.challenges.toLowerCase();
        
        if (challenges.includes('meal prep') || challenges.includes('cooking')) {
            adjustments.modifyDiet = true;
            adjustments.addressChallenges.push('meal_prep_difficulty');
        }
        
        if (challenges.includes('workout') || challenges.includes('exercise')) {
            adjustments.changeWorkout = true;
            adjustments.addressChallenges.push('workout_difficulty');
        }
        
        if (challenges.includes('time') || challenges.includes('schedule')) {
            adjustments.addressChallenges.push('time_constraints');
        }
        
        if (challenges.includes('hunger') || challenges.includes('hungry')) {
            adjustments.modifyDiet = true;
            adjustments.addressChallenges.push('hunger_issues');
        }
    }
    
    // Parse specific adjustment requests
    if (responses.adjustments) {
        adjustments.specificRequests = responses.adjustments
            .split(/[,;.]/)
            .map(req => req.trim())
            .filter(req => req.length > 0);
    }
    
    return adjustments;
}

// Create adjustment context for AI
function createAdjustmentContext(adjustments, previousPlan, weekNumber) {
    const context = {
        week_number: weekNumber,
        previous_week_number: weekNumber - 1,
        adjustments_needed: []
    };
    
    if (adjustments.increaseIntensity) {
        context.adjustments_needed.push({
            type: 'increase_intensity',
            description: 'Patient handled previous week well, increase workout intensity and/or volume'
        });
    }
    
    if (adjustments.decreaseIntensity) {
        context.adjustments_needed.push({
            type: 'decrease_intensity',
            description: 'Patient struggled with adherence or energy, reduce intensity'
        });
    }
    
    if (adjustments.modifyDiet) {
        context.adjustments_needed.push({
            type: 'modify_diet',
            description: 'Adjust meal plans based on challenges or preferences'
        });
    }
    
    if (adjustments.adjustSupplement) {
        context.adjustments_needed.push({
            type: 'adjust_supplements',
            description: 'Review and modify supplement protocol based on energy/sleep feedback'
        });
    }
    
    if (adjustments.changeWorkout) {
        context.adjustments_needed.push({
            type: 'change_workout',
            description: 'Modify workout plan based on feedback'
        });
    }
    
    if (adjustments.improveAdherence) {
        context.adjustments_needed.push({
            type: 'improve_adherence',
            description: 'Simplify plan to improve compliance'
        });
    }
    
    // Add specific challenges
    adjustments.addressChallenges.forEach(challenge => {
        switch (challenge) {
            case 'meal_prep_difficulty':
                context.adjustments_needed.push({
                    type: 'simplify_meals',
                    description: 'Provide simpler meal options with less prep time'
                });
                break;
            case 'workout_difficulty':
                context.adjustments_needed.push({
                    type: 'modify_exercises',
                    description: 'Adjust exercise selection or provide alternatives'
                });
                break;
            case 'time_constraints':
                context.adjustments_needed.push({
                    type: 'shorten_sessions',
                    description: 'Reduce time commitment for workouts and meal prep'
                });
                break;
            case 'hunger_issues':
                context.adjustments_needed.push({
                    type: 'increase_calories',
                    description: 'Add more satiating foods or increase portion sizes'
                });
                break;
        }
    });
    
    // Add specific requests
    adjustments.specificRequests.forEach(request => {
        context.adjustments_needed.push({
            type: 'specific_request',
            description: request
        });
    });
    
    return context;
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
        const { patient_id, current_week_number } = JSON.parse(event.body);
        
        if (!patient_id || !current_week_number) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Missing patient_id or current_week_number' })
            };
        }
        
        const next_week_number = current_week_number + 1;
        
        // Validate week number
        if (next_week_number > 12) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Maximum 12 weeks allowed' })
            };
        }

        // 1. Fetch latest check-in for current week
        const { data: checkin, error: checkinError } = await supabase
            .from('tt_checkins')
            .select('*')
            .eq('patient_id', patient_id)
            .eq('week_number', current_week_number)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();

        if (checkinError || !checkin) {
            return {
                statusCode: 400,
                body: JSON.stringify({ 
                    error: 'No check-in found for current week. Patient must complete week assessment first.' 
                })
            };
        }

        // 2. Fetch current week's plan
        const { data: currentPlan, error: currentPlanError } = await supabase
            .from('tt_structured_plans')
            .select('*')
            .eq('patient_id', patient_id)
            .eq('week_number', current_week_number)
            .eq('is_current', true)
            .single();

        if (currentPlanError || !currentPlan) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'No current week plan found' })
            };
        }

        // 3. Analyze check-in for needed adjustments
        const adjustments = analyzeCheckinForAdjustments(checkin);
        
        // 4. Create adjustment context
        const adjustmentContext = createAdjustmentContext(
            adjustments, 
            currentPlan, 
            next_week_number
        );

        // 5. Log the adjustment analysis
        await supabase
            .from('tt_plan_generation_log')
            .insert({
                patient_id,
                week_number: next_week_number,
                action: 'adjustment_analysis',
                details: {
                    checkin_id: checkin.id,
                    adjustments: adjustmentContext
                },
                created_by: 'system'
            });

        // 6. Call the main generation function with adjustment context
        const generateUrl = `${process.env.URL}/.netlify/functions/tt-generate-week`;
        
        const generateResponse = await fetch(generateUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                patient_id,
                week_number: next_week_number,
                adjustment_context: adjustmentContext,
                previous_plan_id: currentPlan.id
            })
        });

        if (!generateResponse.ok) {
            const error = await generateResponse.text();
            throw new Error(`Failed to generate next week: ${error}`);
        }

        const result = await generateResponse.json();

        // 7. Update check-in to mark it as processed
        await supabase
            .from('tt_checkins')
            .update({ 
                processed: true,
                next_week_plan_id: result.plan_id 
            })
            .eq('id', checkin.id);

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                plan_id: result.plan_id,
                week_number: next_week_number,
                adjustments_applied: adjustmentContext.adjustments_needed,
                preview_url: result.preview_url,
                status: 'ok'
            })
        };

    } catch (error) {
        console.error('Error generating next week from check-in:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: error.message })
        };
    }
};