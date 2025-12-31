/**
 * Migration Script for 5-Tier Permission System
 * Includes dry-run mode and rollback capability
 */

class Migration5Tier {
    constructor() {
        this.backupKey = 'bewell_5tier_migration_backup';
        this.migrationLogKey = 'bewell_5tier_migration_log';
        
        // Role mapping from 3-tier to 5-tier
        this.roleMapping = {
            'management': 'administrative',    // Full access
            'admin': 'management',             // Operational control
            'staff': 'general_employee',       // Basic access
            'custom': null                     // Evaluate case-by-case
        };
    }
    
    /**
     * Run migration with dry-run option
     */
    async runMigration(options = { dryRun: true }) {
        console.log(`Starting 5-tier migration ${options.dryRun ? '(DRY RUN)' : '(LIVE)'}`);
        
        const migrationLog = {
            id: this.generateId(),
            timestamp: new Date().toISOString(),
            mode: options.dryRun ? 'dry_run' : 'live',
            status: 'started',
            stats: {
                total_users: 0,
                migrated: 0,
                skipped: 0,
                errors: 0
            },
            changes: []
        };
        
        try {
            // Step 1: Create backup
            const backup = await this.createBackup();
            console.log('✓ Backup created:', backup.id);
            
            // Step 2: Get all users
            const users = await this.getAllUsers();
            migrationLog.stats.total_users = users.length;
            console.log(`Found ${users.length} users to migrate`);
            
            // Step 3: Process each user
            for (const user of users) {
                try {
                    const result = await this.migrateUser(user, options.dryRun);
                    migrationLog.changes.push(result);
                    
                    if (result.status === 'migrated') {
                        migrationLog.stats.migrated++;
                    } else if (result.status === 'skipped') {
                        migrationLog.stats.skipped++;
                    }
                    
                    console.log(`${result.status}: ${user.username} (${user.role} → ${result.new_role})`);
                } catch (error) {
                    migrationLog.stats.errors++;
                    migrationLog.changes.push({
                        username: user.username,
                        status: 'error',
                        error: error.message
                    });
                    console.error(`Error migrating ${user.username}:`, error);
                }
            }
            
            // Step 4: Verify migration
            if (!options.dryRun) {
                const verification = await this.verifyMigration();
                migrationLog.verification = verification;
            }
            
            migrationLog.status = 'completed';
            
        } catch (error) {
            migrationLog.status = 'failed';
            migrationLog.error = error.message;
            console.error('Migration failed:', error);
        }
        
        // Save migration log
        this.saveMigrationLog(migrationLog);
        
        // Display summary
        this.displaySummary(migrationLog);
        
        return migrationLog;
    }
    
    /**
     * Migrate individual user
     */
    async migrateUser(user, dryRun = true) {
        const result = {
            username: user.username,
            old_role: user.role,
            new_role: null,
            status: 'pending',
            changes: []
        };
        
        // Check if already migrated
        if (user.tier !== undefined) {
            result.status = 'skipped';
            result.reason = 'Already migrated';
            return result;
        }
        
        // Determine new role
        if (this.roleMapping[user.role]) {
            result.new_role = this.roleMapping[user.role];
        } else if (user.role === 'custom') {
            // Analyze custom permissions to determine best tier
            result.new_role = this.analyzeCustomRole(user);
            result.changes.push('Analyzed custom permissions');
        } else {
            // Unknown role - keep as is
            result.new_role = user.role;
            result.changes.push('Unknown role - kept as is');
        }
        
        // Apply changes if not dry run
        if (!dryRun) {
            user.legacy_role = user.role;
            user.role = result.new_role;
            user.migration_date = new Date().toISOString();
            user.migrated_by = 'migration_script_v1';
            
            // Determine tier
            const tierMap = {
                'administrative': 5,
                'management': 4,
                'general_employee': 3,
                'accounting': 2,
                'it': 1
            };
            user.tier = tierMap[result.new_role] || 3;
            
            // Save user
            await this.updateUser(user);
            result.changes.push('User updated in database');
        }
        
        result.status = 'migrated';
        return result;
    }
    
    /**
     * Analyze custom role permissions
     */
    analyzeCustomRole(user) {
        if (!user.permissions) return 'general_employee';
        
        const perms = user.permissions;
        
        // Check for admin-level permissions
        if (perms.user_management || perms.system_settings) {
            return 'administrative';
        }
        
        // Check for management permissions
        if (perms.reports?.edit || perms.inventory?.delete) {
            return 'management';
        }
        
        // Check for accounting permissions
        if (perms.accounting && !perms.patients) {
            return 'accounting';
        }
        
        // Default to general employee
        return 'general_employee';
    }
    
    /**
     * Create backup before migration
     */
    async createBackup() {
        const backup = {
            id: `backup_${Date.now()}`,
            timestamp: new Date().toISOString(),
            type: '5tier_migration',
            data: {
                users: await this.getAllUsers(),
                permissions: this.getPermissionsConfig(),
                feature_flags: window.featureFlags?.flags || {}
            }
        };
        
        // Store backup
        localStorage.setItem(this.backupKey, JSON.stringify(backup));
        
        // Also store in indexed list
        const backups = JSON.parse(localStorage.getItem('bewell_migration_backups') || '[]');
        backups.push({
            id: backup.id,
            timestamp: backup.timestamp,
            type: backup.type
        });
        localStorage.setItem('bewell_migration_backups', JSON.stringify(backups));
        
        return backup;
    }
    
    /**
     * Rollback migration
     */
    async rollbackMigration(backupId = null) {
        console.log('Starting rollback...');
        
        // Get backup
        let backup;
        if (backupId) {
            backup = this.getBackupById(backupId);
        } else {
            backup = JSON.parse(localStorage.getItem(this.backupKey));
        }
        
        if (!backup) {
            throw new Error('No backup found for rollback');
        }
        
        console.log(`Using backup from ${backup.timestamp}`);
        
        // Disable 5-tier feature flag immediately
        if (window.featureFlags) {
            window.featureFlags.setFlag('USE_5TIER_PERMISSIONS', { enabled: false });
        }
        
        // Restore users
        const users = backup.data.users;
        let restored = 0;
        
        for (const user of users) {
            try {
                await this.updateUser(user);
                restored++;
            } catch (error) {
                console.error(`Failed to restore user ${user.username}:`, error);
            }
        }
        
        console.log(`✓ Restored ${restored} of ${users.length} users`);
        
        // Log rollback
        const rollbackLog = {
            id: this.generateId(),
            timestamp: new Date().toISOString(),
            backup_used: backup.id,
            users_restored: restored,
            total_users: users.length
        };
        
        const logs = JSON.parse(localStorage.getItem('bewell_rollback_logs') || '[]');
        logs.push(rollbackLog);
        localStorage.setItem('bewell_rollback_logs', JSON.stringify(logs));
        
        return rollbackLog;
    }
    
    /**
     * Verify migration success
     */
    async verifyMigration() {
        const users = await this.getAllUsers();
        const verification = {
            total_users: users.length,
            migrated_users: 0,
            by_role: {},
            by_tier: {},
            issues: []
        };
        
        for (const user of users) {
            if (user.migration_date) {
                verification.migrated_users++;
            }
            
            // Count by role
            verification.by_role[user.role] = (verification.by_role[user.role] || 0) + 1;
            
            // Count by tier
            if (user.tier) {
                verification.by_tier[`tier_${user.tier}`] = (verification.by_tier[`tier_${user.tier}`] || 0) + 1;
            }
            
            // Check for issues
            if (!user.role) {
                verification.issues.push(`User ${user.username} has no role`);
            }
            if (user.role === 'custom' && !user.legacy_role) {
                verification.issues.push(`Custom user ${user.username} not migrated`);
            }
        }
        
        return verification;
    }
    
    /**
     * Display migration summary
     */
    displaySummary(log) {
        console.log('\n=== Migration Summary ===');
        console.log(`Status: ${log.status}`);
        console.log(`Mode: ${log.mode}`);
        console.log(`Total Users: ${log.stats.total_users}`);
        console.log(`Migrated: ${log.stats.migrated}`);
        console.log(`Skipped: ${log.stats.skipped}`);
        console.log(`Errors: ${log.stats.errors}`);
        
        if (log.verification) {
            console.log('\n=== Verification ===');
            console.log('By Role:', JSON.stringify(log.verification.by_role, null, 2));
            console.log('By Tier:', JSON.stringify(log.verification.by_tier, null, 2));
            if (log.verification.issues.length > 0) {
                console.log('Issues:', log.verification.issues);
            }
        }
    }
    
    /**
     * Helper methods
     */
    async getAllUsers() {
        // Get from localStorage first
        const localUsers = JSON.parse(localStorage.getItem('created_users') || '[]');
        
        // In production, would also fetch from Supabase
        // const supabaseUsers = await this.fetchSupabaseUsers();
        
        return localUsers;
    }
    
    async updateUser(user) {
        // Update in localStorage
        const users = await this.getAllUsers();
        const index = users.findIndex(u => u.username === user.username);
        if (index >= 0) {
            users[index] = user;
            localStorage.setItem('created_users', JSON.stringify(users));
        }
        
        // In production, would also update Supabase
        // await this.updateSupabaseUser(user);
    }
    
    getPermissionsConfig() {
        // Would load from permissions-config.js
        return {};
    }
    
    saveMigrationLog(log) {
        const logs = JSON.parse(localStorage.getItem(this.migrationLogKey) || '[]');
        logs.push(log);
        localStorage.setItem(this.migrationLogKey, JSON.stringify(logs));
    }
    
    generateId() {
        return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    
    getBackupById(backupId) {
        // Would retrieve specific backup
        return JSON.parse(localStorage.getItem(this.backupKey));
    }
}

// Make available globally
window.Migration5Tier = Migration5Tier;