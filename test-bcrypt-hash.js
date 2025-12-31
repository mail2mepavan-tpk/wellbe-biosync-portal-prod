const bcrypt = require('bcryptjs');

// Test if our hash matches PIN 1234
const testHash = '$2a$10$X4kv7j5ZcG39WgogSl16yupuXn1wT5pHrX0ZZGCJ2.8.6o.3aXDu2';
const testPin = '1234';

console.log('Testing PIN:', testPin);
console.log('Against hash:', testHash);
console.log('Match result:', bcrypt.compareSync(testPin, testHash));

// Generate a new hash for verification
const newHash = bcrypt.hashSync('1234', 10);
console.log('\nNew hash for 1234:', newHash);
console.log('New hash validates:', bcrypt.compareSync('1234', newHash));