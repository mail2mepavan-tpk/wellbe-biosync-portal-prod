/**
 * Unified Patient Lookup System
 * Phase 1: Non-breaking addition of master_patient_id
 * This provides a single interface for patient lookups across all systems
 */

class UnifiedPatientLookup {
    constructor(supabase) {
        this.supabase = supabase;
        this.cache = new Map();
        this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
    }

    /**
     * Get patient by any identifier
     * @param {string} searchId - Any patient identifier
     * @param {string} searchType - Optional: 'master_id', 'client_id', 'legacy_id', 'phone', 'email', 'auto'
     * @returns {Promise<Object|null>} Patient data with master_patient_id
     */
    async getPatientByAnyId(searchId, searchType = 'auto') {
        if (!searchId) return null;

        // Check cache first
        const cacheKey = `${searchType}:${searchId}`;
        const cached = this.cache.get(cacheKey);
        if (cached && cached.timestamp > Date.now() - this.cacheTimeout) {
            console.log('Patient lookup cache hit:', cacheKey);
            return cached.data;
        }

        try {
            let patient = null;

            if (searchType === 'auto') {
                // Try multiple lookup strategies
                
                // 1. Try as master_patient_id (UUID format)
                if (this.isUUID(searchId)) {
                    const { data } = await this.supabase
                        .from('master_patients')
                        .select('*')
                        .eq('id', searchId)
                        .single();
                    
                    if (data) patient = data;
                }

                // 2. Try as client_id or legacy_id
                if (!patient) {
                    const { data } = await this.supabase
                        .from('master_patients')
                        .select('*')
                        .or(`client_id.eq.${searchId},legacy_id.eq.${searchId}`)
                        .single();
                    
                    if (data) patient = data;
                }

                // 3. Try as email
                if (!patient && searchId.includes('@')) {
                    const { data } = await this.supabase
                        .from('master_patients')
                        .select('*')
                        .ilike('email', searchId)
                        .single();
                    
                    if (data) patient = data;
                }

                // 4. Try as phone
                if (!patient) {
                    const cleanPhone = this.cleanPhone(searchId);
                    if (cleanPhone.length >= 10) {
                        const { data } = await this.supabase
                            .from('master_patients')
                            .select('*')
                            .eq('phone', cleanPhone)
                            .single();
                        
                        if (data) patient = data;
                    }
                }
            } else {
                // Direct lookup by specified type
                switch (searchType) {
                    case 'master_id':
                        const { data: masterData } = await this.supabase
                            .from('master_patients')
                            .select('*')
                            .eq('id', searchId)
                            .single();
                        patient = masterData;
                        break;
                        
                    case 'client_id':
                        const { data: clientData } = await this.supabase
                            .from('master_patients')
                            .select('*')
                            .eq('client_id', searchId)
                            .single();
                        patient = clientData;
                        break;
                        
                    case 'legacy_id':
                        const { data: legacyData } = await this.supabase
                            .from('master_patients')
                            .select('*')
                            .eq('legacy_id', searchId)
                            .single();
                        patient = legacyData;
                        break;
                        
                    case 'phone':
                        const cleanPhone = this.cleanPhone(searchId);
                        const { data: phoneData } = await this.supabase
                            .from('master_patients')
                            .select('*')
                            .eq('phone', cleanPhone)
                            .single();
                        patient = phoneData;
                        break;
                        
                    case 'email':
                        const { data: emailData } = await this.supabase
                            .from('master_patients')
                            .select('*')
                            .ilike('email', searchId)
                            .single();
                        patient = emailData;
                        break;
                }
            }

            if (patient) {
                // Ensure we always have master_patient_id (it's the id field)
                patient.master_patient_id = patient.id;
                
                // Cache the result
                this.cache.set(cacheKey, {
                    data: patient,
                    timestamp: Date.now()
                });
                
                console.log('Patient found:', patient.client_id, 'Master ID:', patient.id);
                return patient;
            }

            return null;
        } catch (error) {
            console.error('Patient lookup error:', error);
            return null;
        }
    }

    /**
     * Get master patient ID only (lightweight lookup)
     * @param {string} identifier - Any patient identifier
     * @returns {Promise<string|null>} Master patient ID
     */
    async getMasterPatientId(identifier) {
        const patient = await this.getPatientByAnyId(identifier);
        return patient?.id || null;
    }

    /**
     * Create or update patient ID mapping
     * @param {string} masterPatientId - The master patient ID
     * @param {string} sourceSystem - System name ('appointments', 'square', etc)
     * @param {string} sourceId - The ID from that system
     */
    async createIdMapping(masterPatientId, sourceSystem, sourceId) {
        try {
            const { data, error } = await this.supabase
                .from('patient_id_mappings')
                .upsert({
                    master_patient_id: masterPatientId,
                    source_system: sourceSystem,
                    source_id: sourceId,
                    created_by: localStorage.getItem('currentUser') || 'system'
                }, {
                    onConflict: 'source_system,source_id'
                });

            if (error) throw error;
            console.log('ID mapping created/updated:', sourceSystem, sourceId, '->', masterPatientId);
            return true;
        } catch (error) {
            console.error('Error creating ID mapping:', error);
            return false;
        }
    }

    /**
     * Get patient by source system ID
     * @param {string} sourceSystem - System name
     * @param {string} sourceId - ID from that system
     * @returns {Promise<Object|null>} Patient data
     */
    async getPatientBySourceId(sourceSystem, sourceId) {
        try {
            // First check the mapping table
            const { data: mapping } = await this.supabase
                .from('patient_id_mappings')
                .select('master_patient_id')
                .eq('source_system', sourceSystem)
                .eq('source_id', sourceId)
                .single();

            if (mapping) {
                return await this.getPatientByAnyId(mapping.master_patient_id, 'master_id');
            }

            return null;
        } catch (error) {
            console.error('Error getting patient by source ID:', error);
            return null;
        }
    }

    /**
     * Helper: Check if string is UUID format
     */
    isUUID(str) {
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        return uuidRegex.test(str);
    }

    /**
     * Helper: Clean phone number
     */
    cleanPhone(phone) {
        return phone.replace(/\D/g, '');
    }

    /**
     * Helper: Format phone for display
     */
    formatPhone(phone) {
        const cleaned = this.cleanPhone(phone);
        if (cleaned.length === 10) {
            return `(${cleaned.slice(0,3)}) ${cleaned.slice(3,6)}-${cleaned.slice(6)}`;
        }
        return phone;
    }

    /**
     * Clear cache
     */
    clearCache() {
        this.cache.clear();
        console.log('Patient lookup cache cleared');
    }
}

// Initialize on window
if (typeof window !== 'undefined') {
    window.UnifiedPatientLookup = UnifiedPatientLookup;
    
    // Auto-initialize if Supabase is available
    if (window.supabase) {
        window.unifiedPatientLookup = new UnifiedPatientLookup(window.supabase);
        console.log('Unified Patient Lookup initialized');
    }
}