#!/usr/bin/env node

/**
 * Password Hash Generator for Be Well Staff Users
 * 
 * Usage:
 * 1. Install bcrypt: npm install bcryptjs
 * 2. Run: node generate-password-hash.js
 * 3. Enter your desired password when prompted
 * 4. Copy the generated hash to use in SQL
 */

const bcrypt = require('bcryptjs');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true
});

console.log('🔐 Be Well Password Hash Generator\n');

// Function to mask password input
function askPassword(query) {
    return new Promise((resolve) => {
        rl.stdoutMuted = true;
        rl.question(query, (password) => {
            rl.stdoutMuted = false;
            console.log(''); // New line after password
            resolve(password);
        });
        
        // Override output to show asterisks
        rl._writeToOutput = function _writeToOutput(stringToWrite) {
            if (rl.stdoutMuted) {
                rl.output.write('*');
            } else {
                rl.output.write(stringToWrite);
            }
        };
    });
}

async function generateHash() {
    try {
        // Get password
        const password = await askPassword('Enter password to hash: ');
        
        if (!password) {
            console.log('❌ Password cannot be empty');
            rl.close();
            return;
        }
        
        // Generate hash
        console.log('\n⏳ Generating bcrypt hash...');
        const saltRounds = 10;
        const hash = await bcrypt.hash(password, saltRounds);
        
        console.log('\n✅ Hash generated successfully!\n');
        console.log('Hash:', hash);
        console.log('\n📋 SQL to update admin user:\n');
        console.log(`UPDATE staff 
SET password_hash = '${hash}'
WHERE username = 'admin';`);
        
        console.log('\n📋 Or create new admin user:\n');
        console.log(`INSERT INTO staff (
    username, 
    email, 
    full_name, 
    role, 
    password_hash, 
    active,
    created_at
) VALUES (
    'admin',
    'admin@bewelllifestylecenters.com',
    'Admin User',
    'management',
    '${hash}',
    true,
    NOW()
) ON CONFLICT (username) 
DO UPDATE SET 
    password_hash = EXCLUDED.password_hash,
    active = true;`);
        
        // Test the hash
        console.log('\n🧪 Testing hash...');
        const isValid = await bcrypt.compare(password, hash);
        console.log(`Verification: ${isValid ? '✅ Valid' : '❌ Invalid'}`);
        
    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        rl.close();
    }
}

// Check if bcryptjs is installed
try {
    require.resolve('bcryptjs');
    generateHash();
} catch (e) {
    console.log('❌ bcryptjs not installed\n');
    console.log('Please run: npm install bcryptjs\n');
    console.log('Or for a quick online alternative, use:');
    console.log('https://bcrypt-generator.com/');
    rl.close();
}