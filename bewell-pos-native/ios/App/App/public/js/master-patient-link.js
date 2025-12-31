/**
 * Master Patient Link System
 * Automatically links check-ins to master patient records
 * Version 1.0.0
 */

(function() {
    console.log('🔗 Master Patient Link System Loading...');

    /**
     * Find or create a master patient record based on phone number
     * @param {Object} patientData - Patient information from check-in
     * @returns {Promise<string|null>} - Master patient ID or null
     */
    window.findOrCreateMasterPatient = async function(patientData) {
        if (!patientData || !patientData.phone) {
            console.warn('No phone number provided for patient lookup');
            return null;
        }

        try {
            // Clean phone number for consistent matching
            const cleanPhone = patientData.phone.replace(/\D/g, '');
            if (cleanPhone.length < 10) {
                console.warn('Invalid phone number:', patientData.phone);
                return null;
            }

            // Format phone for database (last 10 digits)
            const formattedPhone = cleanPhone.slice(-10);
            
            console.log('🔍 Looking up patient by phone:', formattedPhone);

            // First, try to find existing patient by phone
            const { data: existingPatients, error: searchError } = await supabase
                .from('master_patients')
                .select('id, first_name, last_name, phone, mobile_phone')
                .or(`phone.eq.${formattedPhone},mobile_phone.eq.${formattedPhone},phone.eq.${cleanPhone},mobile_phone.eq.${cleanPhone}`);

            if (searchError) {
                console.error('Error searching for patient:', searchError);
                return null;
            }

            // If we found exactly one match, use it
            if (existingPatients && existingPatients.length === 1) {
                console.log('✅ Found existing patient:', existingPatients[0].first_name, existingPatients[0].last_name);
                return existingPatients[0].id;
            }

            // If multiple matches, try to narrow by name
            if (existingPatients && existingPatients.length > 1) {
                console.log('Multiple patients found, checking by name...');
                
                // Parse the name from check-in
                const nameParts = (patientData.name || '').trim().split(' ');
                const firstName = nameParts[0] || '';
                const lastName = nameParts.slice(1).join(' ') || '';

                // Try to find exact name match
                const exactMatch = existingPatients.find(p => 
                    p.first_name?.toLowerCase() === firstName.toLowerCase() &&
                    p.last_name?.toLowerCase() === lastName.toLowerCase()
                );

                if (exactMatch) {
                    console.log('✅ Found exact name match:', exactMatch.first_name, exactMatch.last_name);
                    return exactMatch.id;
                }

                // If no exact match, use the first one and log warning
                console.warn('⚠️ Multiple patients with same phone, using first match');
                return existingPatients[0].id;
            }

            // No existing patient found - create new one
            console.log('📝 Creating new master patient record...');

            // Parse name for new patient
            const nameParts = (patientData.name || '').trim().split(' ');
            const firstName = nameParts[0] || 'Unknown';
            const lastName = nameParts.slice(1).join(' ') || 'Patient';

            // Generate next patient ID
            const patientId = await generateNextPatientId();

            const newPatient = {
                legacy_id: patientId,
                first_name: firstName,
                last_name: lastName,
                mobile_phone: formattedPhone,
                phone: formattedPhone,
                email: patientData.email || null,
                type: 'active',
                preferred_location: patientData.location || null,
                created_at: new Date().toISOString(),
                // Set other fields to defaults
                opt_in_email: true,
                opt_in_sms: true,
                cancellation_list: false,
                archived: false
            };

            const { data: createdPatient, error: createError } = await supabase
                .from('master_patients')
                .insert([newPatient])
                .select()
                .single();

            if (createError) {
                console.error('Error creating master patient:', createError);
                return null;
            }

            console.log('✅ Created new master patient:', createdPatient.first_name, createdPatient.last_name, createdPatient.legacy_id);
            return createdPatient.id;

        } catch (error) {
            console.error('Error in findOrCreateMasterPatient:', error);
            return null;
        }
    };

    /**
     * Generate the next patient ID in sequence (BW-YYYY-NNNNN)
     * @returns {Promise<string>} Next patient ID
     */
    async function generateNextPatientId() {
        const currentYear = new Date().getFullYear();
        const prefix = `BW-${currentYear}-`;
        
        try {
            // Get the highest existing ID for this year
            const { data: maxPatient, error } = await supabase
                .from('master_patients')
                .select('legacy_id')
                .like('legacy_id', `${prefix}%`)
                .order('legacy_id', { ascending: false })
                .limit(1)
                .single();

            if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
                console.error('Error getting max patient ID:', error);
                // Fallback to timestamp-based ID
                return `${prefix}${Date.now().toString().slice(-5)}`;
            }

            let nextNumber = 1;
            if (maxPatient && maxPatient.legacy_id) {
                const currentNumber = parseInt(maxPatient.legacy_id.replace(prefix, ''), 10);
                if (!isNaN(currentNumber)) {
                    nextNumber = currentNumber + 1;
                }
            }

            return `${prefix}${nextNumber.toString().padStart(5, '0')}`;
        } catch (error) {
            console.error('Error generating patient ID:', error);
            // Fallback to timestamp-based ID
            return `${prefix}${Date.now().toString().slice(-5)}`;
        }
    }

    /**
     * Update a check-in with master patient ID
     * @param {string} checkinId - Check-in record ID
     * @param {string} masterPatientId - Master patient ID to link
     * @returns {Promise<boolean>} Success status
     */
    window.updateCheckinWithMasterPatient = async function(checkinId, masterPatientId) {
        if (!checkinId || !masterPatientId) {
            console.error('Missing required parameters for check-in update');
            return false;
        }

        try {
            const { error } = await supabase
                .from('patient_checkins')
                .update({ 
                    master_patient_id: masterPatientId,
                    updated_at: new Date().toISOString()
                })
                .eq('id', checkinId);

            if (error) {
                console.error('Error updating check-in with master patient ID:', error);
                return false;
            }

            console.log('✅ Updated check-in with master patient ID');
            return true;
        } catch (error) {
            console.error('Error in updateCheckinWithMasterPatient:', error);
            return false;
        }
    };

    /**
     * Process all unlinked check-ins (batch operation)
     * @returns {Promise<Object>} Results of the batch operation
     */
    window.linkAllUnlinkedCheckins = async function() {
        console.log('🔄 Starting batch link process...');
        
        const results = {
            processed: 0,
            linked: 0,
            created: 0,
            failed: 0
        };

        try {
            // Get all unlinked check-ins
            const { data: unlinkedCheckins, error } = await supabase
                .from('patient_checkins')
                .select('*')
                .is('master_patient_id', null)
                .order('created_at', { ascending: false })
                .limit(500); // Process up to 500 at a time

            if (error) {
                console.error('Error fetching unlinked check-ins:', error);
                return results;
            }

            console.log(`Found ${unlinkedCheckins.length} unlinked check-ins to process`);

            // Process each check-in
            for (const checkin of unlinkedCheckins) {
                results.processed++;
                
                // Find or create master patient
                const masterPatientId = await findOrCreateMasterPatient({
                    name: checkin.name,
                    phone: checkin.phone,
                    email: checkin.email,
                    location: checkin.location
                });

                if (masterPatientId) {
                    // Update the check-in
                    const success = await updateCheckinWithMasterPatient(checkin.id, masterPatientId);
                    if (success) {
                        results.linked++;
                    } else {
                        results.failed++;
                    }
                } else {
                    results.failed++;
                }

                // Add small delay to avoid rate limiting
                if (results.processed % 10 === 0) {
                    await new Promise(resolve => setTimeout(resolve, 100));
                }
            }

            console.log('✅ Batch link complete:', results);
            return results;

        } catch (error) {
            console.error('Error in batch link process:', error);
            return results;
        }
    };

    console.log('✅ Master Patient Link System Ready');
})();