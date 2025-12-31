#!/bin/bash

# Emergency Notes Recovery Script
# This script helps restore the notes system to a known working state

# Colors for better visibility
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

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
echo "║          EMERGENCY NOTES RECOVERY SCRIPT              ║"
echo "║                                                       ║"
echo "║  This script will help restore the notes system       ║"
echo "║  to a known working state.                            ║"
echo "╚═══════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Step 1: Show current git status
print_header "Step 1: Current Git Status"
echo "Checking current repository status..."
echo

if [ -d .git ]; then
    echo -e "${YELLOW}Recent commits:${NC}"
    git log --oneline -10
    echo
    echo -e "${YELLOW}Current status:${NC}"
    git status --short
else
    print_warning "This directory is not a git repository"
    print_warning "Git operations will not be available"
fi

echo
read -p "Press Enter to continue..."

# Step 2: Offer to revert notes.html
print_header "Step 2: Revert notes.html"
echo "The known working version of notes.html is at commit 1aeca49"
echo "This version has the correct Firebase configuration."
echo

if [ -f "notes.html" ]; then
    if [ -d .git ] && prompt_yes_no "Do you want to revert notes.html to commit 1aeca49?"; then
        echo "Creating backup of current notes.html..."
        cp notes.html notes.html.backup.$(date +%Y%m%d_%H%M%S)
        print_success "Backup created"
        
        echo "Reverting notes.html..."
        if git checkout 1aeca49 -- notes.html 2>/dev/null; then
            print_success "notes.html reverted to working version"
        else
            print_error "Failed to revert notes.html via git"
            print_warning "You may need to manually restore this file"
        fi
    else
        print_warning "Skipping notes.html reversion"
    fi
else
    print_error "notes.html not found in current directory"
fi

echo
read -p "Press Enter to continue..."

# Step 3: Offer to revert mobile app index.html
print_header "Step 3: Revert Mobile App index.html"
echo "The known working version of notes-mobile-app/index.html is at commit d19d75a"
echo "This version has the correct configuration for the mobile app."
echo

if [ -f "notes-mobile-app/index.html" ]; then
    if [ -d .git ] && prompt_yes_no "Do you want to revert notes-mobile-app/index.html to commit d19d75a?"; then
        echo "Creating backup of current index.html..."
        cp notes-mobile-app/index.html notes-mobile-app/index.html.backup.$(date +%Y%m%d_%H%M%S)
        print_success "Backup created"
        
        echo "Reverting notes-mobile-app/index.html..."
        if git checkout d19d75a -- notes-mobile-app/index.html 2>/dev/null; then
            print_success "notes-mobile-app/index.html reverted to working version"
        else
            print_error "Failed to revert index.html via git"
            print_warning "You may need to manually restore this file"
        fi
    else
        print_warning "Skipping mobile app index.html reversion"
    fi
else
    print_error "notes-mobile-app/index.html not found"
fi

echo
read -p "Press Enter to continue..."

# Step 4: Display working configuration values
print_header "Step 4: Working Configuration Values"
echo "The following Firebase configuration should be used:"
echo
echo -e "${GREEN}Firebase Config:${NC}"
echo "  apiKey: \"AIzaSyD8Gp_bfCNLFEqnfQPTTix5HdL1VFl6T8k\""
echo "  authDomain: \"silvio-be-well-website.firebaseapp.com\""
echo "  projectId: \"silvio-be-well-website\""
echo "  storageBucket: \"silvio-be-well-website.appspot.com\""
echo "  messagingSenderId: \"901725398156\""
echo "  appId: \"1:901725398156:web:9ac2c4c088f8e16ea2c8d0\""
echo
echo -e "${GREEN}Database Reference:${NC}"
echo "  const notesRef = ref(database, 'notes');"
echo
echo -e "${GREEN}Important URLs:${NC}"
echo "  Main Notes Page: https://silviomarino.com/notes.html"
echo "  Mobile App: https://silviomarino.com/notes-mobile-app/"

echo
read -p "Press Enter to continue..."

# Step 5: Verification steps
print_header "Step 5: Test URLs"
echo "Please test the following URLs to verify the fix worked:"
echo
echo -e "${YELLOW}1. Main Notes Application:${NC}"
echo "   https://silviomarino.com/notes.html"
echo "   - Should load without errors"
echo "   - Should be able to add/edit/delete notes"
echo "   - Check browser console for any Firebase errors"
echo
echo -e "${YELLOW}2. Mobile Notes Application:${NC}"
echo "   https://silviomarino.com/notes-mobile-app/"
echo "   - Should load the mobile-optimized interface"
echo "   - Should sync with the same notes database"
echo "   - Test on mobile device if possible"
echo
echo -e "${YELLOW}3. Check Browser Console:${NC}"
echo "   - Press F12 to open Developer Tools"
echo "   - Look for any red error messages"
echo "   - Particularly check for Firebase authentication errors"

echo
print_header "Recovery Complete"

# Show summary
echo -e "${GREEN}Summary of actions:${NC}"
echo
if [ -f "notes.html.backup."* ]; then
    echo "✓ Created backup of notes.html"
fi
if [ -f "notes-mobile-app/index.html.backup."* ]; then
    echo "✓ Created backup of mobile app index.html"
fi
echo

if [ -d .git ]; then
    echo -e "${YELLOW}Current git status:${NC}"
    git status --short
    echo
    echo -e "${YELLOW}If everything is working correctly, you may want to:${NC}"
    echo "1. Commit these changes: git add -A && git commit -m 'Emergency recovery: restore working notes configuration'"
    echo "2. Push to remote: git push origin main"
else
    echo -e "${YELLOW}Manual verification required:${NC}"
    echo "Please check that the files have been properly restored"
fi

echo
echo -e "${GREEN}Script completed successfully!${NC}"
echo "If issues persist, check the backup files created in the current directory."
echo