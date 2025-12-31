#!/bin/bash

# Script to add rel="noopener" to all target="_blank" links
# PCI Compliance Fix - Reverse Tabnabbing Prevention

echo "Starting target='_blank' security fix..."
echo "Adding rel='noopener' to prevent reverse tabnabbing attacks"
echo ""

# Create backup directory with timestamp
BACKUP_DIR="pci-target-blank-backup-$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"
echo "Created backup directory: $BACKUP_DIR"

# List of production files to fix (excluding test/debug files)
FILES=(
    "index.html"
    "transformation-hub.html"
    "it-dashboard.html"
    "secure-staff-portal.html"
    "colon-hydrotherapy.html"
    "cupping.html"
    "dry-needling.html"
    "injections.html"
    "lab-analysis.html"
    "nad-iv.html"
    "peptides.html"
    "biosync.html"
    "chiropractic.html"
    "iv-therapy.html"
    "massage.html"
    "physiotherapy.html"
    "booking-screening.html"
    "total-transformation.html"
    "secure-staff-admin-dashboard.html"
    "password-reset.html"
    "mobile-viewer.html"
    "thank-you.html"
    "membership-success.html"
    "formassembly.html"
    "accounting/export-review.html"
)

# Counter for changes
TOTAL_CHANGES=0

# Process each file
for FILE in "${FILES[@]}"; do
    if [ -f "$FILE" ]; then
        echo "Processing: $FILE"
        
        # Create backup
        cp "$FILE" "$BACKUP_DIR/"
        
        # Count occurrences before fix
        COUNT_BEFORE=$(grep -o 'target="_blank"' "$FILE" | wc -l)
        
        # Fix the file using sed
        # This handles multiple patterns:
        # 1. target="_blank" without any rel attribute
        # 2. Preserves existing attributes
        
        # First, handle cases where rel already exists (update it)
        sed -i.tmp 's/target="_blank" rel="[^"]*"/target="_blank" rel="noopener"/g' "$FILE"
        
        # Then, handle cases where rel doesn't exist (add it)
        sed -i.tmp 's/target="_blank">/target="_blank" rel="noopener">/g' "$FILE"
        sed -i.tmp 's/target="_blank" \([^r]\)/target="_blank" rel="noopener" \1/g' "$FILE"
        
        # Clean up temp files
        rm -f "$FILE.tmp"
        
        # Count occurrences after fix
        COUNT_AFTER=$(grep -o 'rel="noopener"' "$FILE" | wc -l)
        
        echo "  - Fixed $COUNT_BEFORE instances"
        TOTAL_CHANGES=$((TOTAL_CHANGES + COUNT_BEFORE))
    else
        echo "Warning: $FILE not found"
    fi
done

echo ""
echo "Summary:"
echo "- Total files processed: ${#FILES[@]}"
echo "- Total links fixed: $TOTAL_CHANGES"
echo "- Backups saved to: $BACKUP_DIR"
echo ""
echo "Please test all external links to ensure they still function correctly."
echo "Run 'git diff' to review all changes before committing."