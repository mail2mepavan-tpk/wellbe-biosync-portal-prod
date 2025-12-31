#!/usr/bin/env node

/**
 * CSP Enforce Toggle Script
 * Switches between report-only and enforce modes
 * 
 * Usage:
 *   node scripts/csp-enforce-toggle.js status     # Check current mode
 *   node scripts/csp-enforce-toggle.js report     # Switch to report-only
 *   node scripts/csp-enforce-toggle.js enforce    # Switch to enforce
 */

const fs = require('fs').promises;
const path = require('path');

const HEADERS_FILE = path.join(__dirname, '..', '_headers');

async function getCurrentMode() {
    const content = await fs.readFile(HEADERS_FILE, 'utf8');
    
    if (content.includes('Content-Security-Policy-Report-Only:')) {
        return 'report-only';
    } else if (content.includes('Content-Security-Policy:')) {
        return 'enforce';
    }
    
    return 'not-found';
}

async function toggleMode(targetMode) {
    let content = await fs.readFile(HEADERS_FILE, 'utf8');
    const currentMode = await getCurrentMode();
    
    console.log(`Current mode: ${currentMode}`);
    
    if (targetMode === 'report') {
        if (currentMode === 'report-only') {
            console.log('✅ Already in report-only mode');
            return;
        }
        
        // Switch from enforce to report-only
        content = content.replace(
            /Content-Security-Policy:/g,
            'Content-Security-Policy-Report-Only:'
        );
        
        console.log('🔄 Switching to report-only mode...');
        
    } else if (targetMode === 'enforce') {
        if (currentMode === 'enforce') {
            console.log('✅ Already in enforce mode');
            return;
        }
        
        // Switch from report-only to enforce
        content = content.replace(
            /Content-Security-Policy-Report-Only:/g,
            'Content-Security-Policy:'
        );
        
        console.log('🔒 Switching to ENFORCE mode...');
        console.log('⚠️  WARNING: This will block violations!');
        console.log('   Make sure you\'ve monitored CSP reports for 48+ hours');
        
    } else {
        console.error('❌ Invalid mode. Use: report, enforce, or status');
        process.exit(1);
    }
    
    // Write the updated content
    await fs.writeFile(HEADERS_FILE, content, 'utf8');
    console.log('✅ Headers file updated');
    console.log('\n📌 Next steps:');
    console.log('1. Commit the change: git add _headers && git commit -m "CSP: Switch to ' + targetMode + ' mode"');
    console.log('2. Deploy to production');
    console.log('3. Monitor CSP dashboard for any issues');
}

async function showStatus() {
    const mode = await getCurrentMode();
    const content = await fs.readFile(HEADERS_FILE, 'utf8');
    
    console.log('\n📊 CSP Status:');
    console.log(`Mode: ${mode}`);
    
    // Extract CSP header
    const cspMatch = content.match(/Content-Security-Policy[^:]*:\s*([^\n]+(?:\n\s+[^\n]+)*)/);
    if (cspMatch) {
        console.log('\nCurrent Policy:');
        console.log(cspMatch[1].trim());
    }
    
    // Check for report-uri
    if (content.includes('report-uri')) {
        console.log('\n✅ Report URI configured');
    } else {
        console.log('\n⚠️  No report-uri found');
    }
    
    console.log('\n💡 Tips:');
    if (mode === 'report-only') {
        console.log('- Monitor violations at /testing/csp-dashboard.html');
        console.log('- Wait 48 hours with minimal violations before enforcing');
        console.log('- To enforce: node scripts/csp-enforce-toggle.js enforce');
    } else if (mode === 'enforce') {
        console.log('- CSP is actively blocking violations');
        console.log('- Continue monitoring for user issues');
        console.log('- To switch back: node scripts/csp-enforce-toggle.js report');
    }
}

// Main execution
async function main() {
    const command = process.argv[2] || 'status';
    
    try {
        switch (command) {
            case 'status':
                await showStatus();
                break;
            case 'report':
                await toggleMode('report');
                break;
            case 'enforce':
                await toggleMode('enforce');
                break;
            default:
                console.error('❌ Unknown command:', command);
                console.log('\nUsage:');
                console.log('  node scripts/csp-enforce-toggle.js status    # Check current mode');
                console.log('  node scripts/csp-enforce-toggle.js report    # Switch to report-only');
                console.log('  node scripts/csp-enforce-toggle.js enforce   # Switch to enforce');
                process.exit(1);
        }
    } catch (error) {
        console.error('❌ Error:', error.message);
        process.exit(1);
    }
}

main();

/**
 * Add to package.json:
 * 
 * "scripts": {
 *   "csp:status": "node scripts/csp-enforce-toggle.js status",
 *   "csp:report": "node scripts/csp-enforce-toggle.js report",
 *   "csp:enforce": "node scripts/csp-enforce-toggle.js enforce"
 * }
 */