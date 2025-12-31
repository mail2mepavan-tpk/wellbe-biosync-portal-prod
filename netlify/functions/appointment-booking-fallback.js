const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const appointmentData = JSON.parse(event.body);
        
        // Log the appointment for debugging
        console.log('Fallback booking - appointment data:', JSON.stringify(appointmentData, null, 2));
        
        // Initialize Supabase client
        const supabaseUrl = 'https://atkfcwdmmwayzyixlpum.supabase.co';
        const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
        const supabase = createClient(supabaseUrl, supabaseAnonKey);
        
        // Convert appointment_date + appointment_time to start_time + end_time (required by database)
        if (appointmentData.appointment_date && appointmentData.appointment_time && !appointmentData.start_time) {
            try {
                const dateStr = appointmentData.appointment_date;
                const timeStr = appointmentData.appointment_time;
                const appointmentDateTime = new Date(dateStr + ' ' + timeStr);
                
                if (!isNaN(appointmentDateTime.getTime())) {
                    const durationMatch = appointmentData.service_duration?.match(/(\d+)/);
                    const durationMinutes = durationMatch ? parseInt(durationMatch[1]) : 30;
                    const endDateTime = new Date(appointmentDateTime.getTime() + (durationMinutes * 60000));
                    
                    appointmentData.start_time = appointmentDateTime.toISOString();
                    appointmentData.end_time = endDateTime.toISOString();
                    
                    console.log('Fallback: Converted to start_time:', appointmentData.start_time);
                }
            } catch (error) {
                console.error('Fallback: Date conversion error:', error);
                const now = new Date();
                appointmentData.start_time = now.toISOString();
                appointmentData.end_time = new Date(now.getTime() + 3600000).toISOString();
            }
        }

        // Ensure required fields
        if (!appointmentData.patient_id) {
            // Generate UUID for patient_id
            appointmentData.patient_id = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
                const r = Math.random() * 16 | 0;
                const v = c == 'x' ? r : (r & 0x3 | 0x8);
                return v.toString(16);
            });
        }
        
        // Try to save to database
        const { data, error } = await supabase
            .from('appointments')
            .insert([appointmentData])
            .select();
        
        if (error) {
            console.error('Fallback booking database error:', error);
            throw error;
        }
        
        console.log('Fallback booking successful - saved to database:', data[0].id);
        
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                success: true,
                message: 'Appointment saved successfully via fallback',
                appointment_id: data[0].id,
                patient_id: data[0].patient_id
            })
        };

    } catch (error) {
        console.error('Error processing appointment:', error);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};