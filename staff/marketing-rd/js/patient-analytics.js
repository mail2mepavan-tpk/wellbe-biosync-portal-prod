// Patient Analytics Module - READ-ONLY
// This module provides read-only access to patient data for analytics purposes
// NO WRITES, NO UPDATES, NO DELETES - SELECT QUERIES ONLY

// Patient analytics will use the supabase client initialized in analytics-production.js
// This prevents duplicate declaration errors

// Helper function to get supabase client
function getSupabase() {
    return window.supabaseClient;
}

// Analytics queries configuration
const PATIENT_ANALYTICS = {
    // Query timeout for performance protection
    QUERY_TIMEOUT: 5000, // 5 seconds
    
    // Cache duration for expensive queries
    CACHE_DURATION: 300000, // 5 minutes
    
    // Service categories for analytics
    SERVICE_CATEGORIES: {
        'Chiropractic': 'Chiropractic',
        'Massage': 'Massage',
        'Missed Massage - Filled': 'Missed Massage - Filled',
        'Missed Massage - Not Filled': 'Missed Massage - Not Filled',
        'Dry Needling': 'Dry Needling',
        'Cupping': 'Cupping',
        'IV Therapy': 'IV Therapy',
        'Vitamin Injections': 'Vitamin Injections',
        'Blood Labs': 'Blood Labs',
        'Consultations': 'Consultations',
        'BioSync Consultation': 'BioSync Consultation',
        'Total Transformation': 'Total Transformation',
        'Colon Hydrotherapy': 'Colon Hydrotherapy',
        'Other': 'Other',
        // Legacy mappings for backward compatibility
        'chiro': 'Chiropractic',
        'massage': 'Massage',
        'colon': 'Colon Hydrotherapy',
        'iv': 'IV Therapy',
        'dry': 'Dry Needling',
        'cupping': 'Cupping',
        'lab': 'Blood Labs',
        'injections': 'Vitamin Injections',
        'biosync': 'BioSync Consultation',
        'totaltransformation': 'Total Transformation'
    },
    
    // Location mapping
    LOCATIONS: {
        'Birmingham': 'BHAM',
        'Berkley': 'BERK',
        'UWM': 'UWM'
    }
};

// Query cache for performance
const queryCache = new Map();

// Get cached query result or execute new query
async function getCachedQuery(queryKey, queryFunction) {
    const cached = queryCache.get(queryKey);
    if (cached && Date.now() - cached.timestamp < PATIENT_ANALYTICS.CACHE_DURATION) {
        console.log(`[Analytics] Using cached result for: ${queryKey}`);
        return cached.data;
    }
    
    console.log(`[Analytics] Executing query: ${queryKey}`);
    const data = await queryFunction();
    
    queryCache.set(queryKey, {
        data,
        timestamp: Date.now()
    });
    
    return data;
}

// READ-ONLY: Get new patients by date range
async function getNewPatients(startDate, endDate, location = 'all', service = 'all') {
    const queryKey = `new-patients-${startDate}-${endDate}-${location}-${service}`;
    
    return getCachedQuery(queryKey, async () => {
        try {
            const supabase = getSupabase();
            if (!supabase) {
                console.error('[PatientAnalytics] Supabase client not initialized');
                return [];
            }
            
            let query = getSupabase()
                .from('patient_checkins')
                .select('id, name, date_in, time_in, reason, sub_reason, location, first_visit')
                .eq('first_visit', 'YES')
                .gte('date_in', startDate)
                .lte('date_in', endDate)
                .order('date_in', { ascending: false });
            
            if (location !== 'all') {
                query = query.eq('location', location);
            }
            
            if (service !== 'all') {
                query = query.or(`reason.eq.${service},sub_reason.eq.${service}`);
            }
            
            const { data, error } = await query;
            
            if (error) {
                console.error('[Analytics] Error fetching new patients:', error);
                return [];
            }
            
            // Log for debugging
            console.log(`[Analytics] New patients for ${startDate} to ${endDate}, location: ${location}, service: ${service}`);
            console.log('[Analytics] Found records:', data?.length || 0);
            if (data && data.length > 0) {
                // Group by name to see unique patients
                const uniquePatients = [...new Set(data.map(p => p.name))];
                console.log('[Analytics] Unique new patients:', uniquePatients.length);
                console.log('[Analytics] First few records:', data.slice(0, 5));
            }
            
            return data || [];
        } catch (err) {
            console.error('[Analytics] Query error:', err);
            return [];
        }
    });
}

// READ-ONLY: Get returning patients by date range
async function getReturningPatients(startDate, endDate, location = 'all', service = 'all') {
    const queryKey = `returning-patients-${startDate}-${endDate}-${location}-${service}`;
    
    return getCachedQuery(queryKey, async () => {
        try {
            let query = getSupabase()
                .from('patient_checkins')
                .select('id, name, date_in, time_in, reason, sub_reason, location, first_visit')
                .neq('first_visit', 'YES')
                .gte('date_in', startDate)
                .lte('date_in', endDate)
                .order('date_in', { ascending: false });
            
            if (location !== 'all') {
                query = query.eq('location', location);
            }
            
            if (service !== 'all') {
                query = query.or(`reason.eq.${service},sub_reason.eq.${service}`);
            }
            
            const { data, error } = await query;
            
            if (error) {
                console.error('[Analytics] Error fetching returning patients:', error);
                return [];
            }
            
            return data || [];
        } catch (err) {
            console.error('[Analytics] Query error:', err);
            return [];
        }
    });
}

// READ-ONLY: Get patient visit counts by service
async function getVisitsByService(startDate, endDate, location = 'all') {
    const queryKey = `visits-by-service-${startDate}-${endDate}-${location}`;
    
    return getCachedQuery(queryKey, async () => {
        try {
            let query = getSupabase()
                .from('patient_checkins')
                .select('reason, sub_reason')
                .gte('date_in', startDate)
                .lte('date_in', endDate);
            
            if (location !== 'all') {
                query = query.eq('location', location);
            }
            
            const { data, error } = await query;
            
            if (error) {
                console.error('[Analytics] Error fetching visits by service:', error);
                return {};
            }
            
            // Count visits by service
            const serviceCounts = {};
            
            (data || []).forEach(visit => {
                // Count primary service
                if (visit.reason) {
                    serviceCounts[visit.reason] = (serviceCounts[visit.reason] || 0) + 1;
                }
                // Count secondary service
                if (visit.sub_reason && visit.sub_reason !== visit.reason) {
                    serviceCounts[visit.sub_reason] = (serviceCounts[visit.sub_reason] || 0) + 1;
                }
            });
            
            return serviceCounts;
        } catch (err) {
            console.error('[Analytics] Query error:', err);
            return {};
        }
    });
}

// READ-ONLY: Calculate retention rate
async function getRetentionRate(startDate, endDate, location = 'all') {
    const queryKey = `retention-rate-${startDate}-${endDate}-${location}`;
    
    return getCachedQuery(queryKey, async () => {
        try {
            // Get unique patients in the period
            let query = getSupabase()
                .from('patient_checkins')
                .select('name, phone, date_in')
                .gte('date_in', startDate)
                .lte('date_in', endDate)
                .order('date_in', { ascending: true });
            
            if (location !== 'all') {
                query = query.eq('location', location);
            }
            
            const { data, error } = await query;
            
            if (error) {
                console.error('[Analytics] Error calculating retention:', error);
                return { rate: 0, details: {} };
            }
            
            // Group visits by patient
            const patientVisits = {};
            (data || []).forEach(visit => {
                const patientKey = `${visit.name}-${visit.phone}`;
                if (!patientVisits[patientKey]) {
                    patientVisits[patientKey] = [];
                }
                patientVisits[patientKey].push(visit.date_in);
            });
            
            // Calculate retention metrics
            const totalPatients = Object.keys(patientVisits).length;
            const returningPatients = Object.values(patientVisits).filter(visits => visits.length > 1).length;
            const retentionRate = totalPatients > 0 ? (returningPatients / totalPatients) * 100 : 0;
            
            return {
                rate: retentionRate.toFixed(1),
                totalPatients,
                returningPatients,
                singleVisitPatients: totalPatients - returningPatients
            };
        } catch (err) {
            console.error('[Analytics] Query error:', err);
            return { rate: 0, details: {} };
        }
    });
}

// READ-ONLY: Get daily visit trends
async function getDailyVisitTrends(days = 30, location = 'all') {
    const queryKey = `daily-trends-${days}-${location}`;
    
    return getCachedQuery(queryKey, async () => {
        try {
            const endDate = new Date().toISOString().split('T')[0];
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - days);
            const startDateStr = startDate.toISOString().split('T')[0];
            
            let query = getSupabase()
                .from('patient_checkins')
                .select('date_in, first_visit')
                .gte('date_in', startDateStr)
                .lte('date_in', endDate);
            
            if (location !== 'all') {
                query = query.eq('location', location);
            }
            
            const { data, error } = await query;
            
            if (error) {
                console.error('[Analytics] Error fetching daily trends:', error);
                return { dates: [], newPatients: [], returningPatients: [] };
            }
            
            // Group by date
            const dailyCounts = {};
            (data || []).forEach(visit => {
                if (!dailyCounts[visit.date_in]) {
                    dailyCounts[visit.date_in] = { new: 0, returning: 0 };
                }
                
                if (visit.first_visit === 'YES') {
                    dailyCounts[visit.date_in].new++;
                } else {
                    dailyCounts[visit.date_in].returning++;
                }
            });
            
            // Create arrays for chart
            const dates = [];
            const newPatients = [];
            const returningPatients = [];
            
            for (let i = days - 1; i >= 0; i--) {
                const date = new Date();
                date.setDate(date.getDate() - i);
                const dateStr = date.toISOString().split('T')[0];
                
                dates.push(date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
                newPatients.push(dailyCounts[dateStr]?.new || 0);
                returningPatients.push(dailyCounts[dateStr]?.returning || 0);
            }
            
            return { dates, newPatients, returningPatients };
        } catch (err) {
            console.error('[Analytics] Query error:', err);
            return { dates: [], newPatients: [], returningPatients: [] };
        }
    });
}

// READ-ONLY: Get location comparison data
async function getLocationComparison(startDate, endDate) {
    const queryKey = `location-comparison-${startDate}-${endDate}`;
    
    return getCachedQuery(queryKey, async () => {
        try {
            const { data, error } = await getSupabase()
                .from('patient_checkins')
                .select('location, first_visit')
                .gte('date_in', startDate)
                .lte('date_in', endDate);
            
            if (error) {
                console.error('[Analytics] Error fetching location comparison:', error);
                return {};
            }
            
            // Group by location
            const locationStats = {};
            
            (data || []).forEach(visit => {
                if (!locationStats[visit.location]) {
                    locationStats[visit.location] = {
                        total: 0,
                        new: 0,
                        returning: 0
                    };
                }
                
                locationStats[visit.location].total++;
                if (visit.first_visit === 'YES') {
                    locationStats[visit.location].new++;
                } else {
                    locationStats[visit.location].returning++;
                }
            });
            
            return locationStats;
        } catch (err) {
            console.error('[Analytics] Query error:', err);
            return {};
        }
    });
}

// Export functions for use in analytics module
window.PatientAnalytics = {
    getNewPatients,
    getReturningPatients,
    getVisitsByService,
    getRetentionRate,
    getDailyVisitTrends,
    getLocationComparison,
    SERVICE_CATEGORIES: PATIENT_ANALYTICS.SERVICE_CATEGORIES,
    LOCATIONS: PATIENT_ANALYTICS.LOCATIONS,
    clearCache: () => queryCache.clear()
};