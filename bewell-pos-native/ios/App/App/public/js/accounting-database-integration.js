/**
 * Accounting Database Integration
 * Handles dual-save functionality for accounting data
 * Saves to both localStorage/bucket (existing) AND database (new)
 */

class AccountingDatabaseIntegration {
    constructor() {
        this.supabaseUrl = 'https://atkfcwdmmwayzyixlpum.supabase.co';
        this.supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
        this.supabase = window.supabase.createClient(this.supabaseUrl, this.supabaseAnonKey);
    }

    /**
     * Save accounting data to database (in addition to existing localStorage/bucket saves)
     * @param {object} exportData - The accounting export data
     * @returns {Promise<{success: boolean, dailyEntryId?: string, error?: string}>}
     */
    async saveToDatabase(exportData) {
        try {
            console.log('📊 Saving accounting data to database...');
            
            // Calculate totals
            let totalRevenue = 0;
            let totalTips = 0;
            let totalServices = 0;
            
            exportData.checkins.forEach(checkin => {
                checkin.services.forEach(service => {
                    totalRevenue += checkin.service_amounts?.[service] || 0;
                    totalTips += checkin.service_tips?.[service] || 0;
                    totalServices++;
                });
            });
            
            // 1. Create or update daily entry
            const { data: dailyEntry, error: dailyError } = await this.supabase
                .from('accounting_daily_entries')
                .upsert({
                    entry_date: exportData.date,
                    location_id: exportData.location_id || '1',
                    location_name: exportData.location_name || 'Birmingham',
                    total_patients: exportData.checkins.length,
                    new_patients: exportData.checkins.filter(c => c.is_new_patient).length,
                    returning_patients: exportData.checkins.filter(c => !c.is_new_patient).length,
                    total_services: totalServices,
                    total_service_revenue: totalRevenue,
                    total_tips: totalTips,
                    total_cafe_sales: exportData.cafe_sales || 0,
                    total_retail_sales: exportData.retail_sales || 0,
                    grand_total: totalRevenue + totalTips + (exportData.cafe_sales || 0) + (exportData.retail_sales || 0),
                    daily_notes: exportData.daily_notes,
                    created_by: localStorage.getItem('currentUser') || localStorage.getItem('currentStaffName') || 'system',
                    exported_by: exportData.exported_by || localStorage.getItem('currentUser') || 'system',
                    export_timestamp: new Date().toISOString()
                }, {
                    onConflict: 'entry_date,location_id'
                })
                .select()
                .single();
            
            if (dailyError) {
                console.error('Daily entry error:', dailyError);
                // If it's a schema error, the database might not be set up yet
                if (dailyError.message.includes('does not exist')) {
                    console.warn('⚠️ Accounting database not set up yet. Skipping database save.');
                    return { success: true, skipped: true };
                }
                throw dailyError;
            }
            
            // Delete existing patient entries for this daily entry (for updates)
            await this.supabase
                .from('accounting_patient_entries')
                .delete()
                .eq('daily_entry_id', dailyEntry.id);
            
            // 2. Insert patient and service entries
            for (const checkin of exportData.checkins) {
                // Insert patient entry
                const { data: patientEntry, error: patientError } = await this.supabase
                    .from('accounting_patient_entries')
                    .insert({
                        daily_entry_id: dailyEntry.id,
                        patient_name: checkin.patient_name,
                        patient_phone: checkin.phone,
                        check_in_time: checkin.check_in_time,
                        is_new_patient: checkin.is_new_patient || false,
                        front_desk_comment: checkin.comment,
                        cardholder_name: checkin.cardholder_name,
                        location_id: exportData.location_id || '1',
                        location_name: exportData.location_name || 'Birmingham',
                        entry_date: exportData.date
                    })
                    .select()
                    .single();
                
                if (patientError) {
                    console.error('Patient entry error:', patientError);
                    continue; // Skip this patient but continue with others
                }
                
                // Insert service entries
                for (const service of checkin.services) {
                    const practitionerId = checkin.practitioner_assignments?.[service];
                    const practitionerName = await this.getPractitionerName(practitionerId);
                    
                    const { error: serviceError } = await this.supabase
                        .from('accounting_service_entries')
                        .insert({
                            patient_entry_id: patientEntry.id,
                            daily_entry_id: dailyEntry.id,
                            service_name: service,
                            service_category: this.getServiceCategory(service),
                            practitioner_id: practitionerId,
                            practitioner_name: practitionerName,
                            treatment_time_minutes: checkin.treatment_times?.[service],
                            treatment_date: checkin.payment_dates?.[service] || exportData.date,
                            payment_method: checkin.service_payments?.[service] || checkin.payment_method,
                            payment_date: checkin.payment_dates?.[service] || exportData.date,
                            service_amount: checkin.service_amounts?.[service] || 0,
                            tip_amount: checkin.service_tips?.[service] || 0,
                            payer_name: checkin.payer_name,
                            accounting_notes: checkin.accounting_notes?.[service],
                            entry_date: exportData.date
                        });
                    
                    if (serviceError) {
                        console.error('Service entry error:', serviceError);
                    }
                }
            }
            
            // 3. Create summaries
            await this.createSummaries(dailyEntry.id, exportData);
            
            // 4. Log export history
            await this.logExportHistory(exportData, dailyEntry.id);
            
            console.log('✅ Successfully saved accounting data to database');
            return { success: true, dailyEntryId: dailyEntry.id };
            
        } catch (error) {
            console.error('Database save error:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get practitioner display name from ID
     */
    async getPractitionerName(practitionerId) {
        if (!practitionerId) return null;
        
        // Try database first
        try {
            const { data, error } = await this.supabase
                .from('accounting_practitioners')
                .select('display_name')
                .eq('id', practitionerId)
                .single();
            
            if (data) return data.display_name;
        } catch (err) {
            // Fallback to local mapping
        }
        
        // Fallback mapping
        const practitionerMap = {
            'dr_silvio': 'Dr. Silvio Cozzetto',
            'dr_kenneth': 'Dr. Kenneth Bahoora',
            'dr_melanie': 'Dr. Melanie',
            'pontip': 'PONTIP',
            'dim': 'DIM',
            'supranee': 'SUPRANEE',
            'noi': 'NOI',
            'marisa': 'Marisa (Nurse)'
        };
        
        return practitionerMap[practitionerId] || practitionerId;
    }

    /**
     * Get service category
     */
    getServiceCategory(serviceName) {
        const categories = {
            'Chiropractic': 'Chiropractic',
            'Massage': 'Massage Therapy',
            'Missed Massage - Filled': 'Massage Therapy',
            'Missed Massage - Not Filled': 'Massage Therapy',
            'Dry Needling': 'Chiropractic',
            'Cupping': 'Therapy',
            'IV Therapy': 'Medical',
            'NAD+ IV': 'Medical',
            'Vitamin Injections': 'Medical',
            'Blood Labs': 'Medical',
            'Blood Work': 'Medical',
            'Colon Hydrotherapy': 'Therapy',
            'Consultation': 'Consultation',
            'BioSync Consultation': 'Consultation',
            'Total Transformation Visit': 'Consultation'
        };
        return categories[serviceName] || 'Other';
    }

    /**
     * Create summary records for reporting
     */
    async createSummaries(dailyEntryId, exportData) {
        const serviceSummary = {};
        const practitionerSummary = {};
        const paymentSummary = {};
        
        // Calculate summaries
        exportData.checkins.forEach(checkin => {
            checkin.services.forEach(service => {
                const amount = checkin.service_amounts?.[service] || 0;
                const tip = checkin.service_tips?.[service] || 0;
                const practitioner = checkin.practitioner_assignments?.[service] || 'Unassigned';
                const payment = checkin.service_payments?.[service] || 'Not Specified';
                
                // Service summary
                if (!serviceSummary[service]) {
                    serviceSummary[service] = { count: 0, revenue: 0, tips: 0 };
                }
                serviceSummary[service].count++;
                serviceSummary[service].revenue += amount;
                serviceSummary[service].tips += tip;
                
                // Practitioner summary
                if (!practitionerSummary[practitioner]) {
                    practitionerSummary[practitioner] = { count: 0, revenue: 0, tips: 0, services: new Set() };
                }
                practitionerSummary[practitioner].count++;
                practitionerSummary[practitioner].revenue += amount;
                practitionerSummary[practitioner].tips += tip;
                practitionerSummary[practitioner].services.add(service);
                
                // Payment summary
                if (!paymentSummary[payment]) {
                    paymentSummary[payment] = { count: 0, amount: 0 };
                }
                paymentSummary[payment].count++;
                paymentSummary[payment].amount += (amount + tip);
            });
        });
        
        // Delete existing summaries for this entry
        await this.supabase
            .from('accounting_service_summaries')
            .delete()
            .eq('daily_entry_id', dailyEntryId);
        
        // Insert new summaries
        const summaryInserts = [];
        
        // Service summaries
        for (const [service, data] of Object.entries(serviceSummary)) {
            summaryInserts.push({
                daily_entry_id: dailyEntryId,
                summary_type: 'service',
                summary_key: service,
                patient_count: data.count,
                service_count: data.count,
                total_revenue: data.revenue,
                total_tips: data.tips,
                total_amount: data.revenue + data.tips,
                entry_date: exportData.date,
                location_id: exportData.location_id || '1',
                metadata: { category: this.getServiceCategory(service) }
            });
        }
        
        // Practitioner summaries
        for (const [practitioner, data] of Object.entries(practitionerSummary)) {
            const practitionerName = await this.getPractitionerName(practitioner);
            summaryInserts.push({
                daily_entry_id: dailyEntryId,
                summary_type: 'practitioner',
                summary_key: practitioner,
                patient_count: data.count,
                service_count: data.count,
                total_revenue: data.revenue,
                total_tips: data.tips,
                total_amount: data.revenue + data.tips,
                entry_date: exportData.date,
                location_id: exportData.location_id || '1',
                metadata: { 
                    display_name: practitionerName,
                    services: Array.from(data.services) 
                }
            });
        }
        
        // Payment method summaries
        for (const [payment, data] of Object.entries(paymentSummary)) {
            summaryInserts.push({
                daily_entry_id: dailyEntryId,
                summary_type: 'payment_method',
                summary_key: payment,
                patient_count: data.count,
                service_count: data.count,
                total_revenue: data.amount,
                total_tips: 0,
                total_amount: data.amount,
                entry_date: exportData.date,
                location_id: exportData.location_id || '1'
            });
        }
        
        // Batch insert summaries
        if (summaryInserts.length > 0) {
            const { error } = await this.supabase
                .from('accounting_service_summaries')
                .insert(summaryInserts);
            
            if (error) {
                console.error('Summary insert error:', error);
            }
        }
    }

    /**
     * Log export history for audit trail
     */
    async logExportHistory(exportData, dailyEntryId) {
        try {
            await this.supabase
                .from('accounting_export_history')
                .insert({
                    export_date: exportData.date,
                    location_id: exportData.location_id || '1',
                    location_name: exportData.location_name || 'Birmingham',
                    export_type: 'database',
                    exported_by: localStorage.getItem('currentUser') || localStorage.getItem('currentStaffName') || 'system',
                    exported_at: new Date().toISOString()
                });
        } catch (error) {
            console.error('Export history error:', error);
        }
    }

    /**
     * Query accounting data from database
     */
    async queryDailyEntry(date, locationId) {
        try {
            const { data, error } = await this.supabase
                .from('accounting_daily_entries')
                .select(`
                    *,
                    patient_entries (
                        *,
                        service_entries (*)
                    ),
                    service_summaries (*)
                `)
                .eq('entry_date', date)
                .eq('location_id', locationId)
                .single();
            
            if (error) throw error;
            return { success: true, data };
            
        } catch (error) {
            console.error('Query error:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get practitioner summary for a date range
     */
    async getPractitionerSummary(startDate, endDate, locationId) {
        try {
            const { data, error } = await this.supabase
                .from('accounting_practitioner_summary_view')
                .select('*')
                .gte('entry_date', startDate)
                .lte('entry_date', endDate)
                .eq('location_name', locationId)
                .order('entry_date', { ascending: false })
                .order('total_amount', { ascending: false });
            
            if (error) throw error;
            return { success: true, data };
            
        } catch (error) {
            console.error('Summary query error:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Enhanced export function that saves to both systems
     */
    async dualSaveAccountingData(exportData) {
        console.log('🔄 Starting dual save process...');
        
        const results = {
            localStorage: false,
            database: false,
            bucket: false,
            errors: []
        };
        
        try {
            // 1. Save to localStorage (existing functionality)
            const date = exportData.date;
            localStorage.setItem(`accounting_export_${date}`, JSON.stringify(exportData));
            localStorage.setItem(`accounting_review_${date}`, JSON.stringify(exportData));
            localStorage.setItem(`accounting_final_${date}`, JSON.stringify(exportData));
            
            // Update accounting_archive_ with complete financial data
            const archiveData = {
                ...exportData,
                archivedAt: new Date().toISOString(),
                source: 'accounting_export',
                exported_by: localStorage.getItem('currentStaffName') || 'Unknown',
                export_timestamp: new Date().toISOString(),
                includes_assignments: true
            };
            localStorage.setItem(`accounting_archive_${date}`, JSON.stringify(archiveData));
            
            results.localStorage = true;
            console.log('✅ Saved to localStorage');
            
        } catch (error) {
            console.error('localStorage save error:', error);
            results.errors.push(`localStorage: ${error.message}`);
        }
        
        try {
            // 2. Save to database (new functionality)
            const dbResult = await this.saveToDatabase(exportData);
            if (dbResult.success && !dbResult.skipped) {
                results.database = true;
                results.databaseId = dbResult.dailyEntryId;
                console.log('✅ Saved to database');
            } else if (dbResult.skipped) {
                console.log('⏭️ Database save skipped (not set up yet)');
            } else {
                throw new Error(dbResult.error);
            }
            
        } catch (error) {
            console.error('Database save error:', error);
            results.errors.push(`Database: ${error.message}`);
        }
        
        try {
            // 3. Save to Supabase bucket (existing functionality)
            if (window.archiveBucketManager) {
                const bucketResult = await window.archiveBucketManager.saveArchive(
                    exportData.date,
                    exportData.location_name || 'Birmingham',
                    'accounting_final',
                    exportData
                );
                if (bucketResult.success) {
                    results.bucket = true;
                    console.log('✅ Saved to Supabase bucket');
                } else {
                    throw new Error(bucketResult.error);
                }
            }
            
        } catch (error) {
            console.error('Bucket save error:', error);
            results.errors.push(`Bucket: ${error.message}`);
        }
        
        // Summary
        console.log('📊 Dual save complete:', results);
        
        // Return success if at least localStorage worked (backward compatibility)
        return {
            success: results.localStorage,
            results: results
        };
    }
}

// Create global instance
window.accountingDatabase = new AccountingDatabaseIntegration();

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AccountingDatabaseIntegration;
}