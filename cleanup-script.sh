#!/bin/bash

# BE WELL WEBSITE CLEANUP SCRIPT
# Created: July 17, 2025
# Recovery Tag: v2.9.9-pre-cleanup-20250717-143505

echo "BE WELL WEBSITE CLEANUP SCRIPT"
echo "=============================="
echo "This script will remove 87 unnecessary files"
echo "Recovery command: git checkout v2.9.9-pre-cleanup-20250717-143505"
echo ""

# Function to delete files with confirmation
delete_files() {
    local category=$1
    shift
    local files=("$@")
    
    echo ""
    echo "Category: $category"
    echo "Files to delete: ${#files[@]}"
    echo "---"
    
    for file in "${files[@]}"; do
        if [ -f "$file" ]; then
            echo "  - $file"
        fi
    done
    
    read -p "Delete these files? (y/n): " confirm
    if [ "$confirm" == "y" ]; then
        for file in "${files[@]}"; do
            if [ -f "$file" ]; then
                rm -f "$file"
                echo "  ✓ Deleted: $file"
            fi
        done
    else
        echo "  ⏭ Skipped this category"
    fi
}

# OLD AUTHENTICATION SYSTEM FILES
OLD_AUTH_FILES=(
    "admin-dashboard.html"
    "admin-settings.html"
    "admin-simple.html"
    "admin.html"
    "member-portal.html"
    "patient-retention-analytics-legacy.html"
    "patient-retention-analytics-secure.html"
    "staff-admin-dashboard.html"
    "staff-auth.html"
    "staff-portal-clean.html"
    "front-desk-dashboard-uwm.html"
    "patient-checkin-uwm.html"
)

# SANDBOX TEST FILES
SANDBOX_FILES=(
    "sandbox-auth-portal/admin-dashboard.html"
    "sandbox-auth-portal/admin-settings.html"
    "sandbox-auth-portal/member-portal.html"
    "sandbox-auth-portal/secure-login.html"
    "sandbox-auth-portal/staff-portal-clean.html"
)

# BIOSYNC VARIATIONS
BIOSYNC_FILES=(
    "biosync.html"
    "biosync-complete.html"
    "biosync-enhanced.html"
    "biosync-form.html"
    "biosync-working.html"
)

# TEST AND DEBUG FILES
TEST_FILES=(
    "check-env-vars.html"
    "check-local-users.html"
    "check-notes-data.html"
    "debug-notes.html"
    "diagnose-notes-issue.html"
    "supabase-diagnostics.html"
    "test-api-direct.html"
    "test-create-note.html"
    "test-key-validation.html"
    "test-notes-connection.html"
    "test-sjc543-login.html"
    "test-supabase-connection.html"
    "test-supabase-direct.html"
    "verify-complete-backup-status.html"
    "verify-notes-working.html"
    "fix-notes-now.html"
    "fix-supabase-now.html"
    "force-cache-clear.html"
    "notes-temp-fix.html"
    "notes-direct.html"
    "notes-fresh.html"
    "notes-no-auth.html"
    "patient-checkin-supabase.html"
    "EMERGENCY-BACKUP-NOW.html"
    "SECURITY-AUDIT-REPORT.html"
    "jwt-decoder.html"
    "cloud-notes.html"
    "notes-broken-backup.html"
    "checkout-backup.html"
)

# Execute deletions
echo "Starting cleanup process..."
echo ""

delete_files "OLD AUTHENTICATION SYSTEM" "${OLD_AUTH_FILES[@]}"
delete_files "SANDBOX TEST DIRECTORY" "${SANDBOX_FILES[@]}"
delete_files "BIOSYNC VARIATIONS" "${BIOSYNC_FILES[@]}"
delete_files "TEST AND DEBUG FILES" "${TEST_FILES[@]}"

# Handle bewell-website-final directory separately
echo ""
echo "Category: BEWELL-WEBSITE-FINAL DIRECTORY"
if [ -d "bewell-website-final" ]; then
    echo "This will delete the entire bewell-website-final directory and all its contents"
    read -p "Delete bewell-website-final directory? (y/n): " confirm
    if [ "$confirm" == "y" ]; then
        rm -rf bewell-website-final
        echo "  ✓ Deleted: bewell-website-final directory"
    else
        echo "  ⏭ Skipped bewell-website-final directory"
    fi
else
    echo "  Directory not found: bewell-website-final"
fi

# Clean up empty sandbox directory if all files were deleted
if [ -d "sandbox-auth-portal" ] && [ -z "$(ls -A sandbox-auth-portal)" ]; then
    echo ""
    echo "Removing empty sandbox-auth-portal directory..."
    rmdir sandbox-auth-portal
    echo "  ✓ Removed empty directory: sandbox-auth-portal"
fi

echo ""
echo "Cleanup complete!"
echo ""
echo "Remember: You can recover all deleted files with:"
echo "git checkout v2.9.9-pre-cleanup-20250717-143505"