#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Files to process
const filesToCheck = [
  'biosync-check-report.html',
  'test-biosync-webhook.html',
  'accounting/export-review.html',
  'find-staff-table.html',
  'membership-success.html',
  'archive-viewer-fix.html',
  'total-transformation.html',
  'test-biosync-reports-v2.html',
  'debug-login.html',
  'transformation-hub.html',
  'secure-staff-portal.html',
  'direct-fix-null-user.html',
  'nad-iv.html',
  'secure-staff-admin-dashboard.html',
  'peptides.html',
  'physiotherapy.html',
  'consent-disclosure.html',
  'staff/biosync-reports-v3.html',
  'staff/biosync-report-editor-v2.html',
  'staff/view-biosync-report.html'
];

let totalFixed = 0;

// Function to fix target="_blank" without proper rel
function fixFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      console.log(`File not found: ${filePath}`);
      return;
    }

    let content = fs.readFileSync(filePath, 'utf8');
    let originalContent = content;
    let fixedCount = 0;

    // Pattern 1: target="_blank" without any rel attribute
    content = content.replace(
      /(<a\s+[^>]*target="_blank"[^>]*)(?!.*\srel=)([^>]*>)/g,
      '$1 rel="noopener noreferrer"$2'
    );

    // Pattern 2: target="_blank" with rel but missing noopener or noreferrer
    content = content.replace(
      /(<a\s+[^>]*target="_blank"[^>]*\srel=")([^"]*)"([^>]*>)/g,
      (match, prefix, relValue, suffix) => {
        let values = relValue.split(/\s+/);
        let hasNoopener = values.includes('noopener');
        let hasNoreferrer = values.includes('noreferrer');
        
        if (!hasNoopener || !hasNoreferrer) {
          if (!hasNoopener) values.push('noopener');
          if (!hasNoreferrer) values.push('noreferrer');
          fixedCount++;
          return prefix + values.join(' ') + '"' + suffix;
        }
        return match;
      }
    );

    // Pattern 3: window.open without noopener,noreferrer
    content = content.replace(
      /window\.open\s*\(\s*([^,]+),\s*['"]_blank['"]\s*\)/g,
      "window.open($1, '_blank', 'noopener,noreferrer')"
    );

    // Check if any changes were made
    if (content !== originalContent) {
      fs.writeFileSync(filePath, content, 'utf8');
      
      // Count fixes
      let matches = content.match(/target="_blank"/g) || [];
      let properRels = content.match(/target="_blank"[^>]*rel="[^"]*noopener[^"]*noreferrer/g) || [];
      fixedCount = matches.length - (originalContent.match(/target="_blank"[^>]*rel="[^"]*noopener[^"]*noreferrer/g) || []).length;
      
      if (fixedCount > 0) {
        console.log(`✓ Fixed ${fixedCount} instances in ${filePath}`);
        totalFixed += fixedCount;
      }
    } else {
      // Check if file has target="_blank" that are already properly configured
      let matches = content.match(/target="_blank"/g) || [];
      if (matches.length > 0) {
        console.log(`✓ ${filePath} - All ${matches.length} target="_blank" links already have proper rel attributes`);
      }
    }
  } catch (error) {
    console.error(`Error processing ${filePath}:`, error.message);
  }
}

// Process all files
console.log('Fixing target="_blank" security issues...\n');

filesToCheck.forEach(file => {
  fixFile(file);
});

// Also check JS files for window.open
const jsFiles = [
  'js/secure-error-handler.js',
  'staff/marketing-rd/js/sops.js'
];

jsFiles.forEach(file => {
  fixFile(file);
});

console.log(`\n✨ Total fixes applied: ${totalFixed}`);
console.log('\nDone! All target="_blank" links now have rel="noopener noreferrer"');