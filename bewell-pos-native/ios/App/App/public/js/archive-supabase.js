// Archive Management with Supabase
// Handles saving and retrieving archives from Supabase for 2+ years retention

class ArchiveManager {
    constructor() {
        this.supabase = window.supabaseClient || window.supabase?.createClient(
            window.BEWELL_CONFIG.SUPABASE_URL,
            window.BEWELL_CONFIG.SUPABASE_ANON_KEY
        );
        
        if (!this.supabase) {
            console.error('[ArchiveManager] Supabase client not initialized');
        }
    }

    // Save archive to Supabase
    async saveArchive(date, location, data, type = 'accounting_archive') {
        try {
            console.log(`[ArchiveManager] Saving ${type} for ${date} - ${location}`);
            
            // Calculate metadata
            const metadata = {
                patientCount: Array.isArray(data) ? data.length : (data.checkins?.length || 0),
                createdAt: new Date().toISOString(),
                version: '2.0',
                source: 'front-desk-dashboard'
            };

            // Prepare the archive record
            const archiveRecord = {
                archive_date: date,
                location: location || 'ALL_LOCATIONS',
                archive_type: type,
                data: data,
                metadata: metadata,
                created_by: localStorage.getItem('userEmail') || 'system'
            };

            // Try to upsert (insert or update if exists)
            const { data: savedArchive, error } = await this.supabase
                .from('archives')
                .upsert(archiveRecord, {
                    onConflict: 'archive_date,location,archive_type'
                })
                .select()
                .single();

            if (error) {
                console.error('[ArchiveManager] Error saving archive:', error);
                
                // If it's a unique constraint error, try to update instead
                if (error.code === '23505') {
                    const { data: updatedArchive, error: updateError } = await this.supabase
                        .from('archives')
                        .update({
                            data: data,
                            metadata: metadata,
                            created_at: new Date().toISOString()
                        })
                        .eq('archive_date', date)
                        .eq('location', location || 'ALL_LOCATIONS')
                        .eq('archive_type', type)
                        .select()
                        .single();
                    
                    if (updateError) {
                        throw updateError;
                    }
                    
                    console.log('[ArchiveManager] Archive updated successfully');
                    return updatedArchive;
                }
                
                throw error;
            }

            console.log('[ArchiveManager] Archive saved successfully:', savedArchive.id);
            
            // Also save to localStorage as backup (will be cleaned after 2 years)
            const localKey = `${type}_${location}_${date}`;
            try {
                localStorage.setItem(localKey, JSON.stringify(data));
            } catch (e) {
                console.warn('[ArchiveManager] Could not save to localStorage:', e);
            }

            return savedArchive;
        } catch (error) {
            console.error('[ArchiveManager] Failed to save archive:', error);
            throw error;
        }
    }

    // Retrieve archive from Supabase
    async getArchive(date, location = 'ALL_LOCATIONS', type = 'accounting_archive') {
        try {
            console.log(`[ArchiveManager] Retrieving ${type} for ${date} - ${location}`);

            const { data: archive, error } = await this.supabase
                .from('archives')
                .select('*')
                .eq('archive_date', date)
                .eq('location', location)
                .eq('archive_type', type)
                .single();

            if (error) {
                if (error.code === 'PGRST116') {
                    console.log('[ArchiveManager] No archive found');
                    return null;
                }
                throw error;
            }

            console.log('[ArchiveManager] Archive retrieved successfully');
            return archive;
        } catch (error) {
            console.error('[ArchiveManager] Failed to retrieve archive:', error);
            
            // Fallback to localStorage if available
            const localKey = `${type}_${location}_${date}`;
            const localData = localStorage.getItem(localKey);
            if (localData) {
                console.log('[ArchiveManager] Using localStorage fallback');
                return {
                    data: JSON.parse(localData),
                    metadata: { source: 'localStorage' }
                };
            }
            
            return null;
        }
    }

    // List all archives for a date range
    async listArchives(startDate, endDate, location = null) {
        try {
            let query = this.supabase
                .from('archives')
                .select('id, archive_date, location, archive_type, metadata, created_at')
                .gte('archive_date', startDate)
                .lte('archive_date', endDate)
                .order('archive_date', { ascending: false });

            if (location && location !== 'ALL_LOCATIONS') {
                query = query.or(`location.eq.${location},location.eq.ALL_LOCATIONS`);
            }

            const { data: archives, error } = await query;

            if (error) {
                throw error;
            }

            return archives || [];
        } catch (error) {
            console.error('[ArchiveManager] Failed to list archives:', error);
            return [];
        }
    }

    // Search archives by patient name
    async searchPatient(patientName, startDate, endDate) {
        try {
            const { data: archives, error } = await this.supabase
                .from('archives')
                .select('*')
                .gte('archive_date', startDate)
                .lte('archive_date', endDate)
                .or(`data->>'name'.ilike.%${patientName}%,data->'checkins'->>'name'.ilike.%${patientName}%`);

            if (error) {
                throw error;
            }

            // Filter results in JavaScript for more accurate search
            const results = [];
            archives.forEach(archive => {
                const checkins = archive.data.checkins || archive.data;
                const matches = checkins.filter(c => 
                    c.name && c.name.toLowerCase().includes(patientName.toLowerCase())
                );
                
                if (matches.length > 0) {
                    results.push({
                        ...archive,
                        matches: matches
                    });
                }
            });

            return results;
        } catch (error) {
            console.error('[ArchiveManager] Failed to search archives:', error);
            return [];
        }
    }

    // Migrate existing localStorage archives to Supabase
    async migrateLocalArchives() {
        console.log('[ArchiveManager] Starting migration of localStorage archives to Supabase');
        
        const migrated = [];
        const failed = [];

        // Find all archive keys in localStorage
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            
            // Match archive patterns
            if (key && (key.includes('archive_') || key.includes('accounting_'))) {
                const dateMatch = key.match(/\d{4}-\d{2}-\d{2}/);
                if (!dateMatch) continue;

                try {
                    const data = JSON.parse(localStorage.getItem(key));
                    const date = dateMatch[0];
                    
                    // Determine location from key
                    let location = 'ALL_LOCATIONS';
                    if (key.includes('Birmingham')) location = 'Birmingham';
                    else if (key.includes('Berkley')) location = 'Berkley';
                    else if (key.includes('UWM')) location = 'UWM';
                    
                    // Determine type
                    let type = 'accounting_archive';
                    if (key.includes('accounting_export')) type = 'accounting_export';
                    else if (key.includes('daily_report')) type = 'daily_report';
                    else if (key.includes('accounting_final')) type = 'accounting_final';

                    await this.saveArchive(date, location, data, type);
                    migrated.push(key);
                    
                } catch (error) {
                    console.error(`[ArchiveManager] Failed to migrate ${key}:`, error);
                    failed.push(key);
                }
            }
        }

        console.log(`[ArchiveManager] Migration complete. Migrated: ${migrated.length}, Failed: ${failed.length}`);
        return { migrated, failed };
    }

    // Get storage statistics
    async getStorageStats() {
        try {
            const { data, error } = await this.supabase
                .from('archives')
                .select('archive_date, location, archive_type')
                .order('archive_date', { ascending: false });

            if (error) throw error;

            const stats = {
                totalArchives: data.length,
                oldestArchive: data[data.length - 1]?.archive_date,
                newestArchive: data[0]?.archive_date,
                byLocation: {},
                byType: {}
            };

            data.forEach(archive => {
                // Count by location
                stats.byLocation[archive.location] = (stats.byLocation[archive.location] || 0) + 1;
                
                // Count by type
                stats.byType[archive.archive_type] = (stats.byType[archive.archive_type] || 0) + 1;
            });

            return stats;
        } catch (error) {
            console.error('[ArchiveManager] Failed to get storage stats:', error);
            return null;
        }
    }
}

// Export for use in other scripts
window.ArchiveManager = ArchiveManager;

// Auto-initialize if Supabase is available
if (window.supabaseClient || (window.supabase && window.BEWELL_CONFIG)) {
    window.archiveManager = new ArchiveManager();
}