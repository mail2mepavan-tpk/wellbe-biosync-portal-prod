// Fix for corrupted accounting data
console.log('🔧 Cleaning corrupted accounting data...');

// Remove corrupted 0KB accounting entries
const keysToCheck = [
    'accounting_final_2025-07-23',
    'accounting_review_2025-07-23',
    'accounting_location',
    'accounting_export'
];

keysToCheck.forEach(key => {
    const data = localStorage.getItem(key);
    if (!data || data === '' || data === 'undefined' || data === 'null') {
        console.log(`🗑️ Removing corrupted entry: ${key}`);
        localStorage.removeItem(key);
    }
});

// Also clean up the invalid localStorage methods that somehow got saved
const invalidKeys = ['length', 'clear', 'getItem', 'key', 'removeItem', 'setItem'];
invalidKeys.forEach(key => {
    if (localStorage.getItem(key) !== null) {
        console.log(`🗑️ Removing invalid key: ${key}`);
        localStorage.removeItem(key);
    }
});

console.log('✅ Corrupted data cleaned');