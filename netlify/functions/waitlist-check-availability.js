/**
 * Netlify Function: waitlist-check-availability
 * 
 * This function checks for available appointment slots that match
 * waitlist preferences and sends notifications to patients
 */

const { createClient } = require('@supabase/supabase-js');

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

exports.handler = async (event, context) => {
    // Enable CORS
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    try {
        const { date, time, service_id, staff_id, location, duration } = JSON.parse(event.body);

        if (!date || !time || !service_id || !location) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({
                    success: false,
                    error: 'Missing required parameters'
                })
            };
        }

        console.log(`Checking waitlist matches for ${date} ${time} at ${location}`);

        // Get the day of week (0=Sunday, 6=Saturday)
        const dayOfWeek = new Date(date).getDay();

        // Query active waitlist entries that might match
        const { data: waitlistEntries, error: waitlistError } = await supabase
            .from('appointment_waitlist')
            .select(`
                *,
                waitlist_preferences (*)
            `)
            .eq('status', 'active')
            .eq('location', location)
            .eq('service_id', service_id)
            .or(`staff_preference.eq.any,staff_preference.eq.${staff_id}`)
            .gt('expires_at', new Date().toISOString());

        if (waitlistError) throw waitlistError;

        const matches = [];

        // Check each waitlist entry for preference matches
        for (const entry of waitlistEntries) {
            let bestMatchScore = 0;
            let matchedPreference = null;

            for (const pref of entry.waitlist_preferences || []) {
                let score = 0;

                // Check if day of week matches
                if (!pref.preferred_days || pref.preferred_days.includes(dayOfWeek)) {
                    
                    // Check date preference
                    if (pref.date_preference_type === 'specific_date' && pref.specific_date === date) {
                        score += 100; // Perfect date match
                    } else if (pref.date_preference_type === 'date_range') {
                        if (date >= pref.date_range_start && date <= pref.date_range_end) {
                            score += 80; // Date range match
                        }
                    } else if (pref.date_preference_type === 'any_date') {
                        score += 60; // Any date match
                    }

                    // Check time preference
                    if (score > 0) { // Only check time if date matches
                        const appointmentTime = parseTime(time);
                        
                        if (pref.time_preference_type === 'any_time') {
                            score += 20;
                        } else if (pref.time_preference_type === 'morning' && appointmentTime < 12) {
                            score += 40;
                        } else if (pref.time_preference_type === 'afternoon' && appointmentTime >= 12 && appointmentTime < 17) {
                            score += 40;
                        } else if (pref.time_preference_type === 'evening' && appointmentTime >= 17) {
                            score += 40;
                        } else if (pref.time_preference_type === 'before_time' && time <= pref.specific_time) {
                            score += 40;
                        } else if (pref.time_preference_type === 'after_time' && time >= pref.specific_time) {
                            score += 40;
                        } else if (pref.time_preference_type === 'time_range') {
                            if (time >= pref.time_range_start && time <= pref.time_range_end) {
                                score += 50; // Perfect time range match
                            }
                        }
                    }
                }

                // Add priority bonus
                score += entry.priority * 10;
                score += (10 - pref.preference_priority) * 5; // Higher priority preferences get more points

                if (score > bestMatchScore) {
                    bestMatchScore = score;
                    matchedPreference = pref;
                }
            }

            if (bestMatchScore > 0) {
                matches.push({
                    waitlist_id: entry.waitlist_id,
                    patient_name: entry.patient_name,
                    patient_email: entry.patient_email,
                    patient_phone: entry.patient_phone,
                    match_score: bestMatchScore,
                    preference_details: {
                        matched_date: date,
                        matched_time: time,
                        preference_type: matchedPreference.date_preference_type + ' / ' + matchedPreference.time_preference_type
                    },
                    entry: entry
                });
            }
        }

        // Sort by match score
        matches.sort((a, b) => b.match_score - a.match_score);

        // Log matches for notification processing
        if (matches.length > 0) {
            console.log(`Found ${matches.length} waitlist matches for ${date} ${time}`);
            
            // Create notification records for top matches
            const notifications = matches.slice(0, 5).map(match => ({
                waitlist_id: match.waitlist_id,
                notification_type: 'email',
                notification_status: 'pending',
                available_date: date,
                available_time: time,
                available_staff: staff_id,
                metadata: {
                    match_score: match.match_score,
                    service_id: service_id,
                    location: location,
                    preference_details: match.preference_details
                }
            }));

            const { error: notifError } = await supabase
                .from('waitlist_notifications')
                .insert(notifications);

            if (notifError) {
                console.error('Error creating notifications:', notifError);
            }
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                matches: matches.length,
                topMatches: matches.slice(0, 5)
            })
        };

    } catch (error) {
        console.error('Error checking waitlist:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};

// Helper function to parse time to hour
function parseTime(timeString) {
    const [hours, minutes] = timeString.split(':').map(Number);
    return hours + (minutes / 60);
}