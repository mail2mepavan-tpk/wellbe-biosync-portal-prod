#!/bin/bash

# COMPLETE EMERGENCY RECOVERY SCRIPT - BE WELL WEBSITE
# This script provides full recovery options for the Be Well website
# Created: August 1, 2025

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Base paths
MAIN_WORKING="/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working"
MOBILE_APP="/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/bewell-mobile-app"
BACKUP_DIR="$MAIN_WORKING/critical-config-backups-aug-1-2025"

# Function to print colored output
print_header() {
    echo -e "\n${BLUE}===================================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}===================================================${NC}\n"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

# Function to prompt for yes/no
prompt_yes_no() {
    while true; do
        read -p "$1 (y/n): " yn
        case $yn in
            [Yy]* ) return 0;;
            [Nn]* ) return 1;;
            * ) echo "Please answer yes (y) or no (n).";;
        esac
    done
}

# Clear screen and show header
clear
echo -e "${BLUE}"
echo "╔═══════════════════════════════════════════════════════╗"
echo "║       COMPLETE EMERGENCY RECOVERY - BE WELL           ║"
echo "║                                                       ║"
echo "║  This script provides multiple recovery options       ║"
echo "║  for the Be Well website system                      ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Check if we're in the right directory
if [ ! -f "$MAIN_WORKING/index.html" ]; then
    print_error "Not in the Be Well main-working directory!"
    print_warning "Please run this script from: $MAIN_WORKING"
    exit 1
fi

# Main menu
while true; do
    print_header "RECOVERY OPTIONS"
    echo "1. Quick Status Check - Verify all systems"
    echo "2. Restore from August 1 Backup - Restore critical files"
    echo "3. Git Recovery - Revert to specific commits"
    echo "4. Database Connection Test - Verify Supabase access"
    echo "5. Fix Notes System - Apply known working configuration"
    echo "6. Full System Reset - Complete restoration"
    echo "7. Exit"
    echo
    read -p "Select option (1-7): " option

    case $option in
        1)
            print_header "SYSTEM STATUS CHECK"
            
            # Check critical files
            echo -e "${YELLOW}Checking critical files...${NC}"
            files=(
                "$MAIN_WORKING/notes.html"
                "$MAIN_WORKING/task-management-v2.html"
                "$MAIN_WORKING/secure-staff-portal.html"
                "$MOBILE_APP/index.html"
            )
            
            for file in "${files[@]}"; do
                if [ -f "$file" ]; then
                    print_success "Found: $(basename $file)"
                else
                    print_error "Missing: $(basename $file)"
                fi
            done
            
            # Check backup directory
            echo
            if [ -d "$BACKUP_DIR" ]; then
                print_success "Backup directory exists"
                echo "  Contents: $(ls -1 $BACKUP_DIR | wc -l) files"
            else
                print_warning "No backup directory found"
            fi
            
            # Check git status
            echo
            if [ -d "$MAIN_WORKING/.git" ]; then
                print_success "Git repository found"
                echo -e "${YELLOW}Recent commits:${NC}"
                cd "$MAIN_WORKING" && git log --oneline -5
            else
                print_warning "Not a git repository"
            fi
            ;;
            
        2)
            print_header "RESTORE FROM AUGUST 1 BACKUP"
            
            if [ ! -d "$BACKUP_DIR" ]; then
                print_error "Backup directory not found!"
                print_warning "Expected at: $BACKUP_DIR"
                continue
            fi
            
            echo "Available backup files:"
            ls -la "$BACKUP_DIR"
            echo
            
            if prompt_yes_no "Restore all files from backup?"; then
                # Restore desktop notes
                if [ -f "$BACKUP_DIR/notes.html" ]; then
                    cp "$BACKUP_DIR/notes.html" "$MAIN_WORKING/notes.html"
                    print_success "Restored notes.html"
                fi
                
                # Restore task management
                if [ -f "$BACKUP_DIR/task-management-v2.html" ]; then
                    cp "$BACKUP_DIR/task-management-v2.html" "$MAIN_WORKING/task-management-v2.html"
                    print_success "Restored task-management-v2.html"
                fi
                
                # Restore staff portal
                if [ -f "$BACKUP_DIR/secure-staff-portal.html" ]; then
                    cp "$BACKUP_DIR/secure-staff-portal.html" "$MAIN_WORKING/secure-staff-portal.html"
                    print_success "Restored secure-staff-portal.html"
                fi
                
                # Restore mobile app
                if [ -f "$BACKUP_DIR/index.html" ]; then
                    cp "$BACKUP_DIR/index.html" "$MOBILE_APP/index.html"
                    print_success "Restored mobile app index.html"
                fi
                
                # Restore sync script
                if [ -f "$BACKUP_DIR/checkin-cloud-sync.js" ]; then
                    cp "$BACKUP_DIR/checkin-cloud-sync.js" "$MAIN_WORKING/checkin-cloud-sync.js"
                    print_success "Restored checkin-cloud-sync.js"
                fi
                
                print_success "All files restored from backup!"
            fi
            ;;
            
        3)
            print_header "GIT RECOVERY"
            
            if [ ! -d "$MAIN_WORKING/.git" ]; then
                print_error "Not a git repository!"
                continue
            fi
            
            echo "Known working commits:"
            echo "- 1aeca49: Fixed desktop notes (notes.html)"
            echo "- d19d75a: Fixed mobile app (index.html)"
            echo
            echo "Recent commits:"
            cd "$MAIN_WORKING" && git log --oneline -10
            echo
            
            echo "Recovery options:"
            echo "1. Revert notes.html to commit 1aeca49"
            echo "2. Revert mobile app to commit d19d75a"
            echo "3. Reset entire repository to specific commit"
            echo "4. Back to main menu"
            echo
            read -p "Select option (1-4): " git_option
            
            case $git_option in
                1)
                    cd "$MAIN_WORKING"
                    git checkout 1aeca49 -- notes.html
                    print_success "Reverted notes.html to working version"
                    ;;
                2)
                    cd "$MOBILE_APP"
                    git checkout d19d75a -- index.html
                    print_success "Reverted mobile app to working version"
                    ;;
                3)
                    read -p "Enter commit hash: " commit_hash
                    if prompt_yes_no "Reset to commit $commit_hash?"; then
                        cd "$MAIN_WORKING"
                        git reset --hard $commit_hash
                        print_success "Reset to commit $commit_hash"
                    fi
                    ;;
            esac
            ;;
            
        4)
            print_header "DATABASE CONNECTION TEST"
            
            echo "Testing connection to main database..."
            echo
            
            # Create temporary test file
            cat > /tmp/test-supabase.html << 'EOF'
<!DOCTYPE html>
<html>
<head>
    <title>Database Test</title>
</head>
<body>
    <h1>Testing Supabase Connection</h1>
    <pre id="result">Testing...</pre>
    <script>
        const SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co';
        const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
        
        async function testConnection() {
            try {
                const response = await fetch(`${SUPABASE_URL}/rest/v1/notes?user_id=eq.admin&is_deleted=eq.false`, {
                    headers: {
                        'apikey': SUPABASE_KEY,
                        'Authorization': `Bearer ${SUPABASE_KEY}`
                    }
                });
                
                if (response.ok) {
                    const data = await response.json();
                    document.getElementById('result').textContent = 
                        `✓ Connection successful!\nFound ${data.length} notes for admin user`;
                } else {
                    document.getElementById('result').textContent = 
                        `✗ Connection failed: ${response.status} ${response.statusText}`;
                }
            } catch (error) {
                document.getElementById('result').textContent = 
                    `✗ Connection error: ${error.message}`;
            }
        }
        
        testConnection();
    </script>
</body>
</html>
EOF
            
            print_success "Test file created"
            echo "Open this file in your browser to test the connection:"
            echo "file:///tmp/test-supabase.html"
            echo
            
            if command -v open &> /dev/null; then
                if prompt_yes_no "Open test file in browser?"; then
                    open /tmp/test-supabase.html
                fi
            fi
            ;;
            
        5)
            print_header "FIX NOTES SYSTEM"
            
            echo "This will apply the known working configuration for notes"
            echo
            
            if prompt_yes_no "Apply notes system fix?"; then
                # Create fixed notes.html if it doesn't exist or is broken
                if [ -f "$BACKUP_DIR/notes.html" ]; then
                    cp "$BACKUP_DIR/notes.html" "$MAIN_WORKING/notes.html"
                    print_success "Restored notes.html from backup"
                else
                    print_warning "No backup found, using git recovery"
                    cd "$MAIN_WORKING"
                    git checkout 1aeca49 -- notes.html
                fi
                
                # Fix mobile app
                if [ -f "$BACKUP_DIR/index.html" ]; then
                    cp "$BACKUP_DIR/index.html" "$MOBILE_APP/index.html"
                    print_success "Restored mobile app from backup"
                else
                    print_warning "No backup found, using git recovery"
                    cd "$MOBILE_APP"
                    git checkout d19d75a -- index.html
                fi
                
                echo
                print_success "Notes system fix applied!"
                echo
                echo "Test URLs:"
                echo "Desktop: https://bewelllifestylecenters.com/notes.html?direct=true"
                echo "Mobile: https://bewell-staff-mobile.netlify.app"
            fi
            ;;
            
        6)
            print_header "FULL SYSTEM RESET"
            
            print_warning "This will restore ALL files to the August 1, 2025 working state"
            echo
            
            if prompt_yes_no "Perform full system reset?"; then
                # Step 1: Backup current state
                timestamp=$(date +%Y%m%d_%H%M%S)
                backup_current="$MAIN_WORKING/pre-reset-backup-$timestamp"
                mkdir -p "$backup_current"
                
                echo "Creating backup of current state..."
                cp "$MAIN_WORKING/notes.html" "$backup_current/" 2>/dev/null
                cp "$MAIN_WORKING/task-management-v2.html" "$backup_current/" 2>/dev/null
                cp "$MAIN_WORKING/secure-staff-portal.html" "$backup_current/" 2>/dev/null
                cp "$MOBILE_APP/index.html" "$backup_current/mobile-index.html" 2>/dev/null
                print_success "Current state backed up to: $backup_current"
                
                # Step 2: Restore from backup
                if [ -d "$BACKUP_DIR" ]; then
                    cp "$BACKUP_DIR/"*.html "$MAIN_WORKING/" 2>/dev/null
                    cp "$BACKUP_DIR/"*.js "$MAIN_WORKING/" 2>/dev/null
                    cp "$BACKUP_DIR/index.html" "$MOBILE_APP/" 2>/dev/null
                    print_success "Restored all files from August 1 backup"
                else
                    print_error "Backup directory not found, using git recovery"
                    cd "$MAIN_WORKING"
                    git checkout 1aeca49 -- notes.html
                    cd "$MOBILE_APP"
                    git checkout d19d75a -- index.html
                fi
                
                # Step 3: Verify
                echo
                print_header "VERIFICATION"
                echo "Please test these URLs:"
                echo "1. Desktop Notes: https://bewelllifestylecenters.com/notes.html?direct=true"
                echo "2. Mobile App: https://bewell-staff-mobile.netlify.app"
                echo "3. Task Management: https://bewelllifestylecenters.com/task-management-v2.html"
                echo "4. Staff Portal: https://bewelllifestylecenters.com/secure-staff-portal.html"
                echo
                print_success "Full system reset complete!"
            fi
            ;;
            
        7)
            print_success "Exiting recovery script"
            exit 0
            ;;
            
        *)
            print_error "Invalid option"
            ;;
    esac
    
    echo
    read -p "Press Enter to continue..."
done