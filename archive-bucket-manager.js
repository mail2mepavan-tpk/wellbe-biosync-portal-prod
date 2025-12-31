/**
 * Archive Bucket Manager for Supabase Storage
 * Handles saving and retrieving archives from Supabase bucket instead of localStorage
 */

class ArchiveBucketManager {
    constructor() {
        this.supabaseUrl = 'https://atkfcwdmmwayzyixlpum.supabase.co';
        this.supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
        this.supabase = window.supabase.createClient(this.supabaseUrl, this.supabaseAnonKey);
        this.bucketName = 'archives';
    }

    /**
     * Save archive to Supabase bucket
     * @param {string} date - Date in YYYY-MM-DD format
     * @param {string} location - Birmingham, Berkley, UWM, or All
     * @param {string} type - daily_summary, accounting_export, accounting_final, front_desk_archive
     * @param {object} data - Archive data to save
     * @returns {Promise<{success: boolean, error?: string}>}
     */
    async saveArchive(date, location, type, data) {
        try {
            // Create file path: location/YYYY/MM/type_YYYY-MM-DD.json
            const dateParts = date.split('-');
            const year = dateParts[0];
            const month = dateParts[1];
            const fileName = `${type}_${date}.json`;
            const filePath = `${location}/${year}/${month}/${fileName}`;

            // Convert data to JSON string
            const jsonData = JSON.stringify(data, null, 2);
            const blob = new Blob([jsonData], { type: 'application/json' });

            // Upload to bucket
            const { data: uploadData, error: uploadError } = await this.supabase.storage
                .from(this.bucketName)
                .upload(filePath, blob, {
                    upsert: true, // Overwrite if exists
                    contentType: 'application/json'
                });

            if (uploadError) {
                console.error('Upload error:', uploadError);
                return { success: false, error: uploadError.message };
            }

            // Calculate file size and extract metadata
            const fileSize = blob.size;
            const patientCount = data.checkins ? data.checkins.length : 0;
            const totalRevenue = this.calculateTotalRevenue(data);

            // Save metadata to database
            const { error: metadataError } = await this.supabase
                .from('archive_metadata')
                .upsert({
                    archive_date: date,
                    location: location,
                    archive_type: type,
                    file_path: filePath,
                    file_size: fileSize,
                    patient_count: patientCount,
                    total_revenue: totalRevenue,
                    created_by: localStorage.getItem('currentUser') || 'Unknown',
                    metadata: {
                        version: data.version || '1.0',
                        export_timestamp: data.export_timestamp || new Date().toISOString(),
                        stats: data.stats || {}
                    }
                });

            if (metadataError) {
                console.error('Metadata error:', metadataError);
                // Don't fail the whole operation if metadata fails
            }

            // Also save to localStorage for immediate access
            const localKey = `${type}_${date}`;
            localStorage.setItem(localKey, JSON.stringify(data));

            console.log(`✅ Archive saved to bucket: ${filePath}`);
            return { success: true, path: filePath };

        } catch (error) {
            console.error('Error saving archive:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Retrieve archive from Supabase bucket
     * @param {string} date - Date in YYYY-MM-DD format
     * @param {string} location - Birmingham, Berkley, UWM, or All
     * @param {string} type - Archive type
     * @returns {Promise<{success: boolean, data?: object, error?: string}>}
     */
    async getArchive(date, location, type) {
        try {
            // Build file path
            const dateParts = date.split('-');
            const year = dateParts[0];
            const month = dateParts[1];
            const fileName = `${type}_${date}.json`;
            const filePath = `${location}/${year}/${month}/${fileName}`;

            // Download from bucket
            const { data: fileData, error: downloadError } = await this.supabase.storage
                .from(this.bucketName)
                .download(filePath);

            if (downloadError) {
                // Don't log 404 errors - just means file doesn't exist in cloud yet
                if (!downloadError.message || !downloadError.message.includes('not found')) {
                    console.error('Download error:', downloadError);
                }
                // Fall back to localStorage
                const localKey = `${type}_${date}`;
                const localData = localStorage.getItem(localKey);
                if (localData) {
                    console.log('📁 Using localStorage fallback');
                    return { success: true, data: JSON.parse(localData) };
                }
                return { success: false, error: downloadError.message };
            }

            // Parse JSON from blob
            const text = await fileData.text();
            const data = JSON.parse(text);

            console.log(`✅ Archive retrieved from bucket: ${filePath}`);
            return { success: true, data };

        } catch (error) {
            console.error('Error retrieving archive:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * List all archives for a date range
     * @param {string} startDate - Start date YYYY-MM-DD
     * @param {string} endDate - End date YYYY-MM-DD
     * @param {string} location - Optional location filter
     * @returns {Promise<{success: boolean, archives?: array, error?: string}>}
     */
    async listArchives(startDate, endDate, location = null) {
        try {
            let query = this.supabase
                .from('archive_list')
                .select('*')
                .gte('archive_date', startDate)
                .lte('archive_date', endDate)
                .order('archive_date', { ascending: false });

            if (location && location !== 'All') {
                query = query.eq('location', location);
            }

            const { data, error } = await query;

            if (error) {
                console.error('List error:', error);
                return { success: false, error: error.message };
            }

            return { success: true, archives: data };

        } catch (error) {
            console.error('Error listing archives:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Get available archive dates for a location
     * @param {string} location - Location to check
     * @returns {Promise<{success: boolean, dates?: array, error?: string}>}
     */
    async getAvailableDates(location) {
        try {
            const { data, error } = await this.supabase
                .from('archive_metadata')
                .select('archive_date')
                .eq('location', location)
                .order('archive_date', { ascending: false });

            if (error) {
                console.error('Error getting dates:', error);
                return { success: false, error: error.message };
            }

            // Extract unique dates
            const uniqueDates = [...new Set(data.map(item => item.archive_date))];
            return { success: true, dates: uniqueDates };

        } catch (error) {
            console.error('Error getting available dates:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Migrate existing localStorage archives to bucket
     * @returns {Promise<{success: boolean, migrated: number, errors: array}>}
     */
    async migrateLocalArchives() {
        const results = {
            success: true,
            migrated: 0,
            errors: []
        };

        try {
            // Get all localStorage keys
            const keys = Object.keys(localStorage);
            const archiveKeys = keys.filter(key => 
                key.includes('accounting_archive_') || 
                key.includes('accounting_final_') ||
                key.includes('accounting_export_') ||
                key.includes('archive_')
            );

            console.log(`Found ${archiveKeys.length} archives to migrate`);

            for (const key of archiveKeys) {
                try {
                    const data = JSON.parse(localStorage.getItem(key));
                    
                    // Extract date from key
                    const dateMatch = key.match(/(\d{4}-\d{2}-\d{2})/);
                    if (!dateMatch) continue;
                    
                    const date = dateMatch[1];
                    const location = data.location || 'Birmingham';
                    let type = 'front_desk_archive';
                    
                    if (key.includes('accounting_archive')) type = 'accounting_export';
                    else if (key.includes('accounting_final')) type = 'accounting_final';
                    else if (key.includes('accounting_export')) type = 'daily_summary';

                    const result = await this.saveArchive(date, location, type, data);
                    
                    if (result.success) {
                        results.migrated++;
                        console.log(`✅ Migrated: ${key}`);
                    } else {
                        results.errors.push({ key, error: result.error });
                    }

                } catch (error) {
                    results.errors.push({ key, error: error.message });
                }
            }

        } catch (error) {
            results.success = false;
            results.errors.push({ key: 'general', error: error.message });
        }

        console.log(`Migration complete: ${results.migrated} archives migrated, ${results.errors.length} errors`);
        return results;
    }

    /**
     * Calculate total revenue from archive data
     * @param {object} data - Archive data
     * @returns {number} Total revenue
     */
    calculateTotalRevenue(data) {
        let total = 0;

        if (data.checkins) {
            data.checkins.forEach(checkin => {
                if (checkin.service_amounts) {
                    Object.values(checkin.service_amounts).forEach(amount => {
                        total += parseFloat(amount) || 0;
                    });
                }
                if (checkin.service_tips) {
                    Object.values(checkin.service_tips).forEach(tip => {
                        total += parseFloat(tip) || 0;
                    });
                }
            });
        }

        // Add cafe and retail sales
        total += parseFloat(data.cafe_sales) || 0;
        total += parseFloat(data.retail_sales) || 0;

        return total;
    }
}

// Global instance creation disabled to prevent 400 errors
// Will be re-enabled once cloud storage is populated
// window.archiveBucketManager = new ArchiveBucketManager();