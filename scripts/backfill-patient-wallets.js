#!/usr/bin/env node

/**
 * One-time script to backfill wallets for all existing patients
 * Run this before going to production with Reserve system
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Check for dry run mode
const DRY_RUN = process.argv.includes('--dry-run');
const BATCH_SIZE = process.argv.includes('--batch') ? 
    parseInt(process.argv[process.argv.indexOf('--batch') + 1]) : 100;

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('ERROR: Missing required environment variables');
    console.error('Please ensure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set');
    process.exit(1);
}

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function backfillWallets() {
    if (DRY_RUN) {
        console.log('🔍 RUNNING IN DRY RUN MODE - No changes will be made\n');
    }
    console.log('Starting wallet backfill for all patients...');
    
    try {
        // Get count of patients without wallets
        const { count: missingCount } = await supabase
            .from('patients')
            .select('*', { count: 'exact', head: true })
            .is('wallet_accounts.id', null);
            
        console.log(`Found ${missingCount || 0} patients without wallets`);
        
        if (!missingCount || missingCount === 0) {
            console.log('All patients already have wallets!');
            return;
        }
        
        // Get all patients without wallets - using proper join
        const { data: patients, error: fetchError } = await supabase
            .from('patients')
            .select(`
                id,
                first_name, 
                last_name,
                wallet_accounts!left(id)
            `)
            .is('wallet_accounts.id', null)
            .limit(BATCH_SIZE); // Process in batches
            
        if (fetchError) {
            console.error('Error fetching patients:', fetchError);
            return;
        }
        
        console.log(`Processing ${patients.length} patients...`);
        
        // Process each patient
        let successCount = 0;
        let errorCount = 0;
        
        for (const patient of patients) {
            try {
                if (DRY_RUN) {
                    console.log(`[DRY RUN] Would create wallet for ${patient.first_name} ${patient.last_name} (${patient.id})`);
                    successCount++;
                } else {
                    // Call the reserve-balance endpoint which will trigger wallet creation
                    const response = await fetch(`${process.env.SITE_URL}/.netlify/functions/reserve-balance`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            patient_id: patient.id
                        })
                    });
                    
                    const result = await response.json();
                    
                    if (result.success) {
                        successCount++;
                        console.log(`✓ Created wallet for ${patient.first_name} ${patient.last_name} (${patient.id})`);
                    } else {
                        errorCount++;
                        console.error(`✗ Failed for ${patient.first_name} ${patient.last_name}: ${result.error}`);
                    }
                }
                
                // Add small delay to avoid rate limits
                await new Promise(resolve => setTimeout(resolve, 100));
                
            } catch (error) {
                errorCount++;
                console.error(`✗ Error processing ${patient.first_name} ${patient.last_name}:`, error.message);
            }
        }
        
        console.log('\n=== BACKFILL COMPLETE ===');
        console.log(`Success: ${successCount}`);
        console.log(`Errors: ${errorCount}`);
        console.log(`Total processed: ${successCount + errorCount}`);
        
        // Check if more patients need processing
        const { count: remainingCount } = await supabase
            .from('patients')
            .select('*', { count: 'exact', head: true })
            .is('wallet_accounts.id', null);
            
        if (remainingCount > 0) {
            console.log(`\n⚠️  ${remainingCount} patients still need wallets.`);
            console.log('Run this script again to process the next batch.');
        }
        
    } catch (error) {
        console.error('Fatal error:', error);
    }
}

// Run the backfill
backfillWallets()
    .then(() => {
        console.log('\nScript completed');
        process.exit(0);
    })
    .catch(error => {
        console.error('Script failed:', error);
        process.exit(1);
    });