#!/usr/bin/env node
/**
 * Direct SQL Execution Tool using Node.js built-in modules
 * Execute SQL fix for daily schedule data format
 * 
 * This script directly executes the critical SQL fix without external dependencies
 */

const https = require('https');
const fs = require('fs');

// Supabase configuration
const SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co';
const SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MTY1MjM4NiwiZXhwIjoyMDY3MjI4Mzg2fQ.PtFPvB3v19YjxBDmGn5DUQeKlZbA_v1Bs-j8p0MMQEI';

/**
 * Make HTTP request to Supabase
 */
function makeRequest(method, path, data = null) {
    return new Promise((resolve, reject) => {
        const url = new URL(path, SUPABASE_URL);
        
        const options = {
            hostname: url.hostname,
            port: 443,
            path: url.pathname + url.search,
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'apikey': SUPABASE_SERVICE_KEY,
                'Authorization': `Bearer ${SUPABASE_SERVICE_KEY}`,
                'Prefer': 'return=minimal'
            }
        };

        if (data) {
            const postData = JSON.stringify(data);
            options.headers['Content-Length'] = Buffer.byteLength(postData);
        }

        const req = https.request(options, (res) => {
            let responseData = '';

            res.on('data', (chunk) => {
                responseData += chunk;
            });

            res.on('end', () => {
                try {
                    const response = responseData ? JSON.parse(responseData) : {};
                    if (res.statusCode >= 200 && res.statusCode < 300) {
                        resolve({ data: response, status: res.statusCode });
                    } else {
                        reject(new Error(`HTTP ${res.statusCode}: ${JSON.stringify(response)}`));
                    }
                } catch (err) {
                    reject(new Error(`Invalid JSON response: ${responseData}`));
                }
            });
        });

        req.on('error', (err) => {
            reject(err);
        });

        if (data) {
            req.write(JSON.stringify(data));
        }

        req.end();
    });
}

/**
 * Update Silvio's schedule
 */
async function updateSilvioSchedule() {
    console.log('🔄 Updating Silvio\'s schedule...');
    
    const silvioData = {
        service_assignments: [
            {
                "service_id": "ae2776d2-23eb-4479-a10b-d708b1b6d9c1",
                "locations": [
                    {
                        "location": "Birmingham",
                        "start_time": "08:00",
                        "end_time": "17:00",
                        "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
                        "daily_schedule": {
                            "monday": {"start_time": "08:00", "end_time": "17:00", "is_off": false},
                            "tuesday": {"start_time": "08:00", "end_time": "17:00", "is_off": false},
                            "wednesday": {"start_time": "08:00", "end_time": "17:00", "is_off": false},
                            "thursday": {"start_time": "08:00", "end_time": "17:00", "is_off": false},
                            "friday": {"start_time": "08:00", "end_time": "17:00", "is_off": false},
                            "saturday": {"start_time": "08:00", "end_time": "17:00", "is_off": true},
                            "sunday": {"start_time": "08:00", "end_time": "17:00", "is_off": true}
                        }
                    },
                    {
                        "location": "UWM",
                        "start_time": "12:30",
                        "end_time": "18:00",
                        "days": ["Tuesday", "Thursday"],
                        "daily_schedule": {
                            "monday": {"start_time": "09:00", "end_time": "17:00", "is_off": true},
                            "tuesday": {"start_time": "12:30", "end_time": "18:00", "is_off": false},
                            "wednesday": {"start_time": "09:00", "end_time": "17:00", "is_off": true},
                            "thursday": {"start_time": "12:30", "end_time": "18:00", "is_off": false},
                            "friday": {"start_time": "09:00", "end_time": "17:00", "is_off": true},
                            "saturday": {"start_time": "09:00", "end_time": "17:00", "is_off": true},
                            "sunday": {"start_time": "09:00", "end_time": "17:00", "is_off": true}
                        }
                    }
                ]
            }
        ]
    };

    try {
        const response = await makeRequest('PATCH', '/rest/v1/staff?name=eq.Silvio%20Cozzetto', silvioData);
        console.log('✅ Silvio\'s schedule updated successfully');
        return true;
    } catch (error) {
        console.error('❌ Failed to update Silvio\'s schedule:', error.message);
        return false;
    }
}

/**
 * Update Pontip's schedule
 */
async function updatePontipSchedule() {
    console.log('🔄 Updating Pontip\'s schedule...');
    
    const pontipData = {
        service_assignments: [
            {
                "service_id": "826707f5-c6ef-4b98-9bc9-f3c91b8b32fa",
                "locations": [
                    {
                        "location": "Birmingham",
                        "start_time": "10:00",
                        "end_time": "18:00",
                        "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
                        "daily_schedule": {
                            "monday": {"start_time": "10:00", "end_time": "18:00", "is_off": false},
                            "tuesday": {"start_time": "09:00", "end_time": "15:00", "is_off": false},
                            "wednesday": {"start_time": "11:00", "end_time": "19:00", "is_off": false},
                            "thursday": {"start_time": "08:00", "end_time": "16:00", "is_off": false},
                            "friday": {"start_time": "12:00", "end_time": "20:00", "is_off": false},
                            "saturday": {"start_time": "09:00", "end_time": "13:00", "is_off": false},
                            "sunday": {"start_time": "09:00", "end_time": "17:00", "is_off": true}
                        }
                    },
                    {
                        "location": "Berkley",
                        "start_time": "10:00",
                        "end_time": "18:00",
                        "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
                        "daily_schedule": {
                            "monday": {"start_time": "14:00", "end_time": "18:00", "is_off": false},
                            "tuesday": {"start_time": "10:00", "end_time": "16:00", "is_off": false},
                            "wednesday": {"start_time": "09:00", "end_time": "13:00", "is_off": false},
                            "thursday": {"start_time": "15:00", "end_time": "19:00", "is_off": false},
                            "friday": {"start_time": "11:00", "end_time": "17:00", "is_off": false},
                            "saturday": {"start_time": "09:00", "end_time": "17:00", "is_off": true},
                            "sunday": {"start_time": "09:00", "end_time": "17:00", "is_off": true}
                        }
                    }
                ]
            }
        ]
    };

    try {
        const response = await makeRequest('PATCH', '/rest/v1/staff?name=eq.Pontip%20Randall', pontipData);
        console.log('✅ Pontip\'s schedule updated successfully');
        return true;
    } catch (error) {
        console.error('❌ Failed to update Pontip\'s schedule:', error.message);
        return false;
    }
}

/**
 * Verify the fix by checking Silvio's UWM Tuesday schedule
 */
async function verifyFix() {
    console.log('🔍 Verifying fix...');
    
    try {
        const response = await makeRequest('GET', '/rest/v1/staff?name=eq.Silvio%20Cozzetto&select=name,service_assignments');
        
        if (!response.data || response.data.length === 0) {
            throw new Error('Silvio\'s record not found');
        }

        const staff = response.data[0];
        const assignments = staff.service_assignments;
        
        // Find UWM location and Tuesday schedule
        let uwmTuesday = null;
        if (assignments && assignments[0] && assignments[0].locations) {
            for (let location of assignments[0].locations) {
                if (location.location === 'UWM' && location.daily_schedule && location.daily_schedule.tuesday) {
                    uwmTuesday = location.daily_schedule.tuesday;
                    break;
                }
            }
        }

        if (uwmTuesday && uwmTuesday.start_time === '12:30' && uwmTuesday.end_time === '18:00') {
            console.log('✅ Verification Successful!');
            console.log('📊 Silvio\'s UWM Tuesday Schedule:');
            console.log(`   Start Time: ${uwmTuesday.start_time}`);
            console.log(`   End Time: ${uwmTuesday.end_time}`);
            console.log(`   Available: ${!uwmTuesday.is_off ? 'Yes' : 'No'}`);
            console.log('');
            console.log('🎉 Fix applied correctly! Booking system will now show 12:30-18:00 for Silvio\'s UWM Tuesday availability.');
            return true;
        } else {
            console.log('❌ Verification Failed');
            console.log('UWM Tuesday schedule:', JSON.stringify(uwmTuesday));
            console.log('Expected: {"start_time": "12:30", "end_time": "18:00", "is_off": false}');
            return false;
        }

    } catch (error) {
        console.error('❌ Verification error:', error.message);
        return false;
    }
}

/**
 * Test database connection
 */
async function testConnection() {
    console.log('🔄 Testing database connection...');
    
    try {
        const response = await makeRequest('GET', '/rest/v1/staff?limit=1');
        console.log('✅ Database connection successful');
        console.log('🔗 Connected to:', SUPABASE_URL);
        return true;
    } catch (error) {
        console.error('❌ Connection test failed:', error.message);
        return false;
    }
}

/**
 * Main execution function
 */
async function main() {
    console.log('🔥 CRITICAL: Execute SQL Fix for Daily Schedule Data Format');
    console.log('⚠️  This fixes booking system showing wrong staff availability');
    console.log('');

    // Test connection first
    const connected = await testConnection();
    if (!connected) {
        console.error('❌ Cannot proceed without database connection');
        process.exit(1);
    }

    console.log('');
    console.log('📝 Executing SQL fix...');
    console.log('');

    // Execute updates
    let success = true;
    
    success = await updateSilvioSchedule() && success;
    success = await updatePontipSchedule() && success;

    if (success) {
        console.log('');
        console.log('✅ All updates completed successfully!');
        console.log('');
        
        // Verify the fix
        const verified = await verifyFix();
        
        if (verified) {
            console.log('');
            console.log('🎯 Next Steps:');
            console.log('1. Test the booking system at your website');
            console.log('2. Verify Silvio\'s UWM Tuesday shows 12:30-18:00 availability');
            console.log('3. Check that all staff schedules match the staff manager interface');
            console.log('4. Monitor for any booking system errors in console logs');
            console.log('');
            console.log('✅ Fix completed! The booking system should now show correct times.');
        }
    } else {
        console.log('');
        console.error('❌ Some updates failed. Please check the errors above and try again.');
        console.log('');
        console.log('💡 Alternative: Use the Supabase Dashboard SQL Editor to execute the fix manually:');
        console.log('1. Go to https://supabase.com/dashboard');
        console.log('2. Select "Be Well LifeStyle Centers" project');
        console.log('3. Navigate to SQL Editor');
        console.log('4. Execute the SQL from fix-daily-schedule-data-format.sql');
        process.exit(1);
    }
}

// Command line argument handling
const args = process.argv.slice(2);

if (args.includes('--help') || args.includes('-h')) {
    console.log('');
    console.log('🗄️  Direct SQL Execution Tool');
    console.log('');
    console.log('Usage:');
    console.log('  node execute-sql-direct.js              Execute the SQL fix');
    console.log('  node execute-sql-direct.js --test       Test database connection only');
    console.log('  node execute-sql-direct.js --verify     Verify fix has been applied');
    console.log('  node execute-sql-direct.js --help       Show this help');
    console.log('');
    console.log('This tool executes the critical SQL fix for daily schedule data format');
    console.log('to ensure booking system shows correct staff availability times.');
    console.log('');
    process.exit(0);
}

if (args.includes('--test')) {
    testConnection().then(success => {
        process.exit(success ? 0 : 1);
    });
} else if (args.includes('--verify')) {
    verifyFix().then(success => {
        process.exit(success ? 0 : 1);
    });
} else {
    // Execute main fix
    main().catch(err => {
        console.error('❌ Fatal error:', err.message);
        process.exit(1);
    });
}