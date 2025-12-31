/**
 * Enhanced Permissions Configuration for 5-Tier System
 * Extends existing permissions with new tiers
 */

const PERMISSIONS_5TIER = {
    // Tier 1: IT Support
    it: {
        name: 'IT Support',
        tier: 1,
        description: 'Technical support and code management',
        permissions: {
            // Core permissions
            dashboard: { view: true, edit: false },
            
            // IT-specific permissions
            it_tools: { 
                view: true, 
                edit: true,
                code_viewer: true,
                submit_proposals: true,
                view_own_proposals: true
            },
            
            // Restricted from financial/patient data
            patient_checkin: { view: false, edit: false },
            accounting: { view: false, edit: false },
            patient_data: { view: false, edit: false },
            financial_reports: { view: false, edit: false },
            
            // Can view technical documentation
            knowledge_base: { 
                view: true, 
                edit: false,
                technical_docs_only: true
            },
            
            // Audit logs - limited view
            audit_logs: { 
                view: false, 
                edit: false,
                view_own_actions: true
            },
            
            // No user management
            user_management: { view: false, edit: false },
            
            // System monitoring
            system_status: { view: true, edit: false },
            error_logs: { view: true, edit: false },
            
            // No sensitive operations
            data_export: false,
            bulk_operations: false,
            system_settings: false
        }
    },

    // Tier 2: Accounting
    accounting: {
        name: 'Accounting',
        tier: 2,
        description: 'Financial data access and reporting',
        permissions: {
            // Core permissions
            dashboard: { view: true, edit: false },
            
            // Accounting-specific
            accounting: { 
                view: true, 
                edit: false,
                export_reports: true,
                view_all_transactions: true
            },
            
            // Financial access
            financial_reports: { 
                view: true, 
                edit: false,
                generate_reports: true,
                export_data: true
            },
            
            // Limited patient data (for billing)
            patient_data: { 
                view: true, 
                edit: false,
                billing_info_only: true
            },
            
            // No technical access
            it_tools: { view: false, edit: false },
            
            // Can't manage users
            user_management: { view: false, edit: false },
            
            // Audit logs - financial only
            audit_logs: { 
                view: true, 
                edit: false,
                financial_logs_only: true
            },
            
            // Knowledge base - accounting sections
            knowledge_base: { 
                view: true, 
                edit: false,
                accounting_docs_only: true
            },
            
            // Reports and exports
            reports: {
                daily_accounting: true,
                monthly_summaries: true,
                export_csv: true,
                export_pdf: true
            }
        }
    },

    // Tier 3: General Employee
    general_employee: {
        name: 'General Employee',
        tier: 3,
        description: 'Standard staff access',
        permissions: {
            // Core permissions
            dashboard: { view: true, edit: false },
            
            // Patient interaction
            patient_checkin: { 
                view: true, 
                edit: true,
                add_patients: true,
                edit_basic_info: true
            },
            
            // Limited financial view
            accounting: { 
                view: false, 
                edit: false,
                view_own_transactions: true
            },
            
            // Knowledge base access
            knowledge_base: { 
                view: true, 
                edit: false,
                general_procedures: true
            },
            
            // Inventory access
            inventory: { 
                view: true, 
                edit: true,
                submit_orders: true
            },
            
            // Task management
            tasks: {
                view: true,
                edit: true,
                own_tasks_only: false,
                assign_tasks: false
            },
            
            // Notes system
            notes: {
                view: true,
                edit: true,
                delete_own: true
            },
            
            // No administrative functions
            user_management: { view: false, edit: false },
            audit_logs: { view: false, edit: false },
            it_tools: { view: false, edit: false },
            system_settings: false
        }
    },

    // Tier 4: Management
    management: {
        name: 'Management',
        tier: 4,
        description: 'Operational oversight and reporting',
        permissions: {
            // Core permissions
            dashboard: { view: true, edit: true },
            
            // Full patient access
            patient_checkin: { 
                view: true, 
                edit: true,
                delete: true,
                export: true
            },
            
            // Financial oversight
            accounting: { 
                view: true, 
                edit: true,
                approve_transactions: true,
                generate_reports: true
            },
            
            // Staff oversight
            user_management: { 
                view: true, 
                edit: true,
                create_users: true,
                assign_roles: true,
                limited_to_tier_3: true // Can only manage tier 3 and below
            },
            
            // IT proposal review
            it_tools: { 
                view: false, 
                edit: false,
                review_proposals: true,
                approve_proposals: true
            },
            
            // Full knowledge base
            knowledge_base: { 
                view: true, 
                edit: true,
                approve_changes: true
            },
            
            // Audit access
            audit_logs: { 
                view: true, 
                edit: false,
                all_logs: true,
                generate_reports: true
            },
            
            // Reports and analytics
            reports: {
                all_reports: true,
                custom_reports: true,
                export_all_formats: true,
                schedule_reports: true
            },
            
            // Task management
            tasks: {
                view: true,
                edit: true,
                assign_to_anyone: true,
                priority_override: true
            },
            
            // Limited system access
            system_settings: {
                view: true,
                edit: false,
                business_settings_only: true
            }
        }
    },

    // Tier 5: Administrative (Super Admin)
    administrative: {
        name: 'Administrative',
        tier: 5,
        description: 'Full system access and control',
        permissions: {
            // All permissions
            all_permissions: true,
            
            // Override for clarity
            dashboard: { view: true, edit: true, delete: true },
            patient_checkin: { view: true, edit: true, delete: true },
            accounting: { view: true, edit: true, delete: true },
            patient_data: { view: true, edit: true, delete: true },
            financial_reports: { view: true, edit: true, delete: true },
            
            // Full user management
            user_management: { 
                view: true, 
                edit: true, 
                delete: true,
                create_any_role: true,
                modify_permissions: true,
                reset_passwords: true,
                lock_accounts: true
            },
            
            // System administration
            system_settings: {
                view: true,
                edit: true,
                database_management: true,
                backup_restore: true,
                security_settings: true,
                integration_settings: true
            },
            
            // Full IT access
            it_tools: { 
                view: true, 
                edit: true,
                override_proposals: true,
                direct_code_edit: true,
                deploy_changes: true
            },
            
            // Complete audit control
            audit_logs: { 
                view: true, 
                edit: true,
                delete: true,
                export_all: true,
                compliance_reports: true
            },
            
            // Advanced operations
            advanced: {
                bulk_data_operations: true,
                system_maintenance: true,
                api_access: true,
                webhook_management: true,
                custom_integrations: true
            },
            
            // Migration tools
            migration: {
                user_migration: true,
                data_migration: true,
                permission_migration: true,
                rollback_access: true
            }
        }
    }
};

// Permission inheritance helper
function resolvePermissions(role) {
    const roleConfig = PERMISSIONS_5TIER[role];
    if (!roleConfig) return {};

    // Administrative has all permissions
    if (roleConfig.permissions.all_permissions) {
        return {
            hasAllPermissions: true,
            ...roleConfig.permissions
        };
    }

    return roleConfig.permissions;
}

// Check specific permission
function hasPermission(userRole, resource, action = 'view') {
    const permissions = resolvePermissions(userRole);
    
    // Super admin check
    if (permissions.hasAllPermissions) return true;
    
    // Check specific resource
    if (!permissions[resource]) return false;
    
    // If resource is boolean
    if (typeof permissions[resource] === 'boolean') {
        return permissions[resource];
    }
    
    // If resource has actions
    if (typeof permissions[resource] === 'object') {
        return permissions[resource][action] === true;
    }
    
    return false;
}

// Get tier level
function getTierLevel(role) {
    const roleConfig = PERMISSIONS_5TIER[role];
    return roleConfig ? roleConfig.tier : 0;
}

// Can manage another role
function canManageRole(managerRole, targetRole) {
    const managerTier = getTierLevel(managerRole);
    const targetTier = getTierLevel(targetRole);
    
    // Administrative can manage anyone
    if (managerRole === 'administrative') return true;
    
    // Management can manage tier 3 and below
    if (managerRole === 'management' && targetTier <= 3) return true;
    
    // Others cannot manage roles
    return false;
}

// Get available features for role
function getAvailableFeatures(role) {
    const permissions = resolvePermissions(role);
    const features = [];
    
    // Map permissions to features
    const featureMap = {
        dashboard: 'Dashboard',
        patient_checkin: 'Patient Check-in',
        accounting: 'Accounting',
        financial_reports: 'Financial Reports',
        user_management: 'User Management',
        it_tools: 'IT Tools',
        knowledge_base: 'Knowledge Base',
        audit_logs: 'Audit Logs',
        inventory: 'Inventory Management',
        tasks: 'Task Management',
        notes: 'Notes System',
        reports: 'Reports & Analytics',
        system_settings: 'System Settings'
    };
    
    for (const [key, label] of Object.entries(featureMap)) {
        if (hasPermission(role, key, 'view')) {
            features.push({
                key,
                label,
                canEdit: hasPermission(role, key, 'edit'),
                canDelete: hasPermission(role, key, 'delete')
            });
        }
    }
    
    return features;
}

// Role comparison
function isHigherTier(role1, role2) {
    return getTierLevel(role1) > getTierLevel(role2);
}

// Get role display info
function getRoleInfo(role) {
    const config = PERMISSIONS_5TIER[role];
    if (!config) return null;
    
    return {
        name: config.name,
        tier: config.tier,
        description: config.description,
        color: getRoleColor(config.tier),
        icon: getRoleIcon(role)
    };
}

// Get role color based on tier
function getRoleColor(tier) {
    const colors = {
        1: '#8B4513', // IT - Brown
        2: '#4B0082', // Accounting - Indigo
        3: '#228B22', // General - Green
        4: '#FF8C00', // Management - Orange
        5: '#DC143C'  // Administrative - Red
    };
    return colors[tier] || '#666';
}

// Get role icon
function getRoleIcon(role) {
    const icons = {
        it: 'fa-code',
        accounting: 'fa-calculator',
        general_employee: 'fa-user',
        management: 'fa-user-tie',
        administrative: 'fa-crown'
    };
    return icons[role] || 'fa-user';
}

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        PERMISSIONS_5TIER,
        resolvePermissions,
        hasPermission,
        getTierLevel,
        canManageRole,
        getAvailableFeatures,
        isHigherTier,
        getRoleInfo,
        getRoleColor,
        getRoleIcon
    };
}