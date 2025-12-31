/**
 * Archive LocalStorage Manager
 * A localStorage-only implementation for archive management
 * Prevents 400 errors while cloud storage is being populated
 * Maintains compatibility with future cloud storage integration
 */

class ArchiveLocalStorageManager {
    constructor() {
        this.storagePrefix = 'archive_';
        this.isCloudEnabled = false; // Will be set to true when cloud storage is ready
    }

    /**
     * Get all possible archive keys for a given date
     * @param {string} date - Date in YYYY-MM-DD format
     * @returns {Array<string>} Array of possible localStorage keys
     */
    getPossibleKeys(date) {
        return [
            `accounting_archive_${date}`,
            `accounting_final_${date}`,
            `accounting_export_${date}`,
            `archive_${date}`,
            `daily_summary_${date}`,
            `front_desk_archive_${date}`,
            `${this.storagePrefix}${date}`
        ];
    }

    /**
     * Load archive data from localStorage only
     * @param {string} date - Date in YYYY-MM-DD format
     * @param {string} location - Location filter
     * @returns {Object} Archive data with checkins array
     */
    loadArchiveForDate(date, location) {
        const keys = this.getPossibleKeys(date);
        let archiveData = null;
        
        for (const key of keys) {
            const localData = localStorage.getItem(key);
            if (localData) {
                try {
                    const parsed = JSON.parse(localData);
                    const checkins = parsed.checkins || [];
                    
                    // Filter by location
                    const filteredCheckins = checkins.filter(c => {
                        const checkInLoc = parsed.location_name || parsed.location || 'Unknown';
                        return checkInLoc === location;
                    });
                    
                    if (filteredCheckins.length > 0) {
                        archiveData = {
                            checkins: filteredCheckins,
                            location: parsed.location_name || parsed.location || location,
                            date: date,
                            source: 'localStorage',
                            key: key
                        };
                        break;
                    }
                } catch (e) {
                    console.error(`Error parsing data for key ${key}:`, e);
                }
            }
        }
        
        return archiveData;
    }

    /**
     * Load archives for a date range
     * @param {string} startDate - Start date YYYY-MM-DD
     * @param {string} endDate - End date YYYY-MM-DD
     * @param {string} location - Location filter
     * @returns {Promise<Object>} Result object with data array
     */
    async loadArchiveRange(startDate, endDate, location) {
        const allData = [];
        const dates = this.getDateRange(startDate, endDate);
        
        for (const date of dates) {
            const archiveData = this.loadArchiveForDate(date, location);
            if (archiveData && archiveData.checkins) {
                // Add metadata to each checkin
                archiveData.checkins.forEach(checkin => {
                    checkin.archive_location = archiveData.location;
                    checkin.archive_date = date;
                    checkin.archive_source = 'localStorage';
                });
                allData.push(...archiveData.checkins);
            }
        }
        
        return {
            success: true,
            data: allData,
            count: allData.length,
            source: 'localStorage',
            cloudEnabled: this.isCloudEnabled
        };
    }

    /**
     * Get date range as array of date strings
     * @param {string} startDate - Start date YYYY-MM-DD
     * @param {string} endDate - End date YYYY-MM-DD
     * @returns {Array<string>} Array of dates in YYYY-MM-DD format
     */
    getDateRange(startDate, endDate) {
        const dates = [];
        const current = new Date(startDate);
        const end = new Date(endDate);
        
        while (current <= end) {
            dates.push(current.toISOString().split('T')[0]);
            current.setDate(current.getDate() + 1);
        }
        
        return dates;
    }

    /**
     * Check if any archive data exists for a date
     * @param {string} date - Date in YYYY-MM-DD format
     * @returns {boolean} True if any archive exists
     */
    hasArchiveForDate(date) {
        const keys = this.getPossibleKeys(date);
        return keys.some(key => localStorage.getItem(key) !== null);
    }

    /**
     * Get summary of available archives
     * @returns {Object} Summary with counts and date ranges
     */
    getArchiveSummary() {
        const keys = Object.keys(localStorage);
        const archiveKeys = keys.filter(key => 
            key.includes('archive_') || 
            key.includes('accounting_')
        );
        
        const dates = new Set();
        const locations = new Set();
        
        archiveKeys.forEach(key => {
            const dateMatch = key.match(/(\d{4}-\d{2}-\d{2})/);
            if (dateMatch) {
                dates.add(dateMatch[1]);
                
                try {
                    const data = JSON.parse(localStorage.getItem(key));
                    if (data.location || data.location_name) {
                        locations.add(data.location || data.location_name);
                    }
                } catch (e) {
                    // Skip invalid JSON
                }
            }
        });
        
        const sortedDates = Array.from(dates).sort();
        
        return {
            totalArchives: archiveKeys.length,
            uniqueDates: sortedDates.length,
            dateRange: sortedDates.length > 0 ? {
                earliest: sortedDates[0],
                latest: sortedDates[sortedDates.length - 1]
            } : null,
            locations: Array.from(locations),
            storageType: 'localStorage',
            cloudEnabled: this.isCloudEnabled
        };
    }

    /**
     * Enable cloud storage (for future use)
     * @param {boolean} enable - Whether to enable cloud storage
     */
    setCloudEnabled(enable) {
        this.isCloudEnabled = enable;
        console.log(`Cloud storage ${enable ? 'enabled' : 'disabled'}`);
    }
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ArchiveLocalStorageManager;
}