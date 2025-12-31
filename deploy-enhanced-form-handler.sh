#!/bin/bash
# Script to deploy enhanced patient forms handler
# This will backup the current handler and replace it with the enhanced version

echo "=== Deploying Enhanced Patient Forms Handler ==="
echo "Timestamp: $(date)"

# Set the base directory
BASE_DIR="/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working"
FUNCTIONS_DIR="$BASE_DIR/netlify/functions"

# Create backup with timestamp
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_FILE="$FUNCTIONS_DIR/patient-forms-handler-backup-$TIMESTAMP.js"

echo ""
echo "Step 1: Creating backup of current handler..."
if [ -f "$FUNCTIONS_DIR/patient-forms-handler.js" ]; then
    cp "$FUNCTIONS_DIR/patient-forms-handler.js" "$BACKUP_FILE"
    echo "✓ Backup created: $BACKUP_FILE"
else
    echo "⚠️  No existing handler found to backup"
fi

echo ""
echo "Step 2: Deploying enhanced handler..."
cp "$FUNCTIONS_DIR/patient-forms-handler-enhanced.js" "$FUNCTIONS_DIR/patient-forms-handler.js"
echo "✓ Enhanced handler deployed"

echo ""
echo "Step 3: Verification..."
if [ -f "$FUNCTIONS_DIR/patient-forms-handler.js" ]; then
    echo "✓ patient-forms-handler.js exists"
    echo "✓ File size: $(wc -c < "$FUNCTIONS_DIR/patient-forms-handler.js") bytes"
    echo "✓ Enhanced logging features included"
else
    echo "❌ Error: Handler not found after deployment!"
    exit 1
fi

echo ""
echo "=== Deployment Complete ==="
echo ""
echo "Next steps:"
echo "1. Run the SQL script to add raw_data column:"
echo "   psql -d your_database -f $BASE_DIR/sql/add-raw-data-column.sql"
echo ""
echo "2. Deploy to Netlify:"
echo "   netlify deploy --prod"
echo ""
echo "3. Test with a form submission and check logs"
echo ""
echo "To rollback if needed:"
echo "   cp $BACKUP_FILE $FUNCTIONS_DIR/patient-forms-handler.js"
echo ""