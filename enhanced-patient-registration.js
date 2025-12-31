// Enhanced Patient Registration System v1.0
// Automatically creates new patients during kiosk check-in when they don't exist
// Designed to fix the 0% patient linking rate issue

console.log('🚀 Enhanced Patient Registration System v1.0 - Loading...');
console.log('📅 Cache buster: 2025-10-15-PATIENT-REGISTRATION-FIX');

window.enhancedPatientRegistration = {
    
    // Main function to create a new patient
    async createNewPatient(checkinData) {
        console.log('🆕 Creating new patient from check-in data:', checkinData);
        
        try {
            // Get Supabase client
            const supabaseClient = window.supabaseClient || window.supabase;
            if (!supabaseClient) {
                throw new Error('Supabase client not available');
            }
            
            // Parse name into first and last
            const nameParts = this.parseName(checkinData.name);
            
            // Clean and format phone number
            const cleanPhone = this.formatPhone(checkinData.phone);
            
            // Create patient data object
            const newPatientData = {
                first_name: nameParts.firstName,
                last_name: nameParts.lastName,
                phone: cleanPhone,
                email: '', // Will be collected later during intake forms
                preferred_location: checkinData.location || 'Birmingham',
                date_of_birth: null, // Will be collected during intake
                address_1: '',
                city: '',
                state: '',
                zip_code: '',
                emergency_contact_name: '',
                emergency_contact_phone: '',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
                source: 'Kiosk Check-in',
                status: 'active',
                notes: `Auto-created from kiosk check-in on ${new Date().toLocaleDateString()}`
            };
            
            console.log('📝 New patient data prepared:', newPatientData);
            
            // Insert into master_patients table
            const { data: newPatient, error: insertError } = await supabaseClient
                .from('master_patients')
                .insert([newPatientData])
                .select('id, first_name, last_name, phone')
                .single();
            
            if (insertError) {
                console.error('❌ Failed to create new patient:', insertError);
                throw insertError;
            }
            
            console.log('✅ New patient created successfully:', newPatient);
            
            // Log the activity
            this.logPatientCreation(newPatient, checkinData);
            
            return newPatient.id;
            
        } catch (error) {
            console.error('🚨 Error creating new patient:', error);
            return null;
        }
    },
    
    // Parse full name into first and last name
    parseName(fullName) {
        if (!fullName || typeof fullName !== 'string') {
            return { firstName: 'Unknown', lastName: 'Patient' };
        }
        
        // Clean and split the name
        const cleanName = fullName.trim().toUpperCase();
        const parts = cleanName.split(' ').filter(part => part.length > 0);
        
        if (parts.length === 0) {
            return { firstName: 'Unknown', lastName: 'Patient' };
        } else if (parts.length === 1) {
            return { firstName: parts[0], lastName: '' };
        } else {
            // First part is first name, rest is last name
            const firstName = parts[0];
            const lastName = parts.slice(1).join(' ');
            return { firstName, lastName };
        }
    },
    
    // Clean and format phone number
    formatPhone(phone) {
        if (!phone) return '';
        
        // Remove all non-digits
        const digits = phone.replace(/\D/g, '');
        
        // Handle different phone number formats
        if (digits.length === 10) {
            // Format as XXX-XXX-XXXX
            return `${digits.slice(0,3)}-${digits.slice(3,6)}-${digits.slice(6)}`;
        } else if (digits.length === 11 && digits.startsWith('1')) {
            // Remove leading 1 and format
            const cleaned = digits.slice(1);
            return `${cleaned.slice(0,3)}-${cleaned.slice(3,6)}-${cleaned.slice(6)}`;
        } else {
            // Return as-is if it doesn't match expected format
            return phone;
        }
    },
    
    // Log patient creation activity
    async logPatientCreation(newPatient, checkinData) {
        try {
            console.log('📋 Logging patient creation activity...');
            
            const supabaseClient = window.supabaseClient || window.supabase;
            if (!supabaseClient) return;
            
            // Log to activity_logs table if it exists
            const activityData = {
                activity_type: 'patient_registration',
                activity_description: `New patient auto-registered from kiosk check-in: ${newPatient.first_name} ${newPatient.last_name}`,
                metadata: {
                    patient_id: newPatient.id,
                    phone: newPatient.phone,
                    location: checkinData.location,
                    source: 'Kiosk Check-in Auto-Registration',
                    services: [checkinData.reason, checkinData.subReason].filter(Boolean),
                    timestamp: new Date().toISOString()
                },
                created_at: new Date().toISOString()
            };
            
            await supabaseClient
                .from('activity_logs')
                .insert([activityData]);
                
            console.log('✅ Patient creation logged to activity logs');
            
        } catch (error) {
            console.warn('⚠️ Failed to log patient creation (non-critical):', error);
        }
    },
    
    // Enhanced lookup with automatic registration
    async enhancedLookupWithRegistration(checkinData) {
        console.log('🔍 Enhanced lookup with auto-registration starting...');
        console.log('📱 Phone:', checkinData.phone, '👤 Name:', checkinData.name);
        
        try {
            // First try the existing enhanced lookup
            let masterPatientId = null;
            let patientMatchDetails = null;
            
            // Try multiple lookup strategies
            if (window.patientLookup) {
                try {
                    // Strategy 1: Phone lookup
                    console.log('🔍 Strategy 1: Phone lookup');
                    const phonePatientData = await window.patientLookup.lookupPatient(checkinData.phone);
                    if (phonePatientData && phonePatientData.id) {
                        masterPatientId = phonePatientData.id;
                        patientMatchDetails = { method: 'phone', data: phonePatientData };
                        console.log('✅ Found existing patient by phone:', phonePatientData.first_name, phonePatientData.last_name);
                    }
                    
                    // Strategy 2: Name lookup
                    if (!masterPatientId && checkinData.name && checkinData.name.trim().length > 2) {
                        console.log('🔍 Strategy 2: Name lookup');
                        const namePatientData = await window.patientLookup.lookupPatient(checkinData.name);
                        if (namePatientData && namePatientData.id) {
                            masterPatientId = namePatientData.id;
                            patientMatchDetails = { method: 'name', data: namePatientData };
                            console.log('✅ Found existing patient by name:', namePatientData.first_name, namePatientData.last_name);
                        }
                    }
                    
                    // Strategy 3: Direct database query
                    if (!masterPatientId && (window.supabaseClient || window.supabase)) {
                        console.log('🔍 Strategy 3: Direct database lookup');
                        const cleanPhone = checkinData.phone.replace(/\D/g, '');
                        if (cleanPhone.length === 10) {
                            const supabaseClient = window.supabaseClient || window.supabase;
                            const { data: directPatientData, error } = await supabaseClient
                                .from('master_patients')
                                .select('id, first_name, last_name, phone, email')
                                .ilike('phone', `%${cleanPhone}%`)
                                .limit(1)
                                .single();
                            
                            if (!error && directPatientData) {
                                masterPatientId = directPatientData.id;
                                patientMatchDetails = { method: 'direct', data: directPatientData };
                                console.log('✅ Found existing patient by direct query:', directPatientData.first_name, directPatientData.last_name);
                            }
                        }
                    }
                    
                } catch (lookupError) {
                    console.error('🚨 Patient lookup failed:', lookupError);
                }
            }
            
            // Strategy 4: NEW - Create patient if not found
            if (!masterPatientId) {
                console.log('🆕 Strategy 4: Auto-create new patient (ENHANCED WORKFLOW)');
                masterPatientId = await this.createNewPatient(checkinData);
                
                if (masterPatientId) {
                    patientMatchDetails = { 
                        method: 'auto-created', 
                        data: { 
                            id: masterPatientId,
                            first_name: this.parseName(checkinData.name).firstName,
                            last_name: this.parseName(checkinData.name).lastName
                        }
                    };
                    console.log('✅ New patient created with ID:', masterPatientId);
                }
            }
            
            // Return results
            if (masterPatientId) {
                console.log('🎯 PATIENT LINKING SUCCESS:', {
                    method: patientMatchDetails.method,
                    patientId: masterPatientId,
                    patientName: `${patientMatchDetails.data.first_name} ${patientMatchDetails.data.last_name}`,
                    checkinName: checkinData.name
                });
                
                return {
                    success: true,
                    masterPatientId: masterPatientId,
                    method: patientMatchDetails.method,
                    patientData: patientMatchDetails.data,
                    isNewPatient: patientMatchDetails.method === 'auto-created'
                };
            } else {
                console.error('🚨 CRITICAL: Complete patient lookup/creation failure');
                return {
                    success: false,
                    masterPatientId: null,
                    method: 'failed',
                    error: 'Could not find or create patient'
                };
            }
            
        } catch (error) {
            console.error('🚨 Enhanced lookup with registration failed:', error);
            return {
                success: false,
                masterPatientId: null,
                method: 'error',
                error: error.message
            };
        }
    }
};

console.log('✅ Enhanced Patient Registration System loaded successfully');
console.log('🔧 Usage: window.enhancedPatientRegistration.enhancedLookupWithRegistration(checkinData)');