// This script runs in the browser console to check localStorage data
const date = '2024-07-24';
console.log('=== Checking localStorage data for', date, '===\n');

// Check accounting_archive
const accountingArchiveKey = 'accounting_archive_' + date;
const accountingArchiveData = localStorage.getItem(accountingArchiveKey);
if (accountingArchiveData) {
    console.log('1. accounting_archive_' + date + ' EXISTS');
    const parsed = JSON.parse(accountingArchiveData);
    console.log('   - Checkins count:', parsed.checkins ? parsed.checkins.length : 0);
    if (parsed.checkins && parsed.checkins.length > 0) {
        console.log('   - Sample patient:', parsed.checkins[0].patient_name);
        console.log('   - Has practitioner_assignments?', Boolean(parsed.checkins[0].practitioner_assignments));
        console.log('   - Has payment_method?', Boolean(parsed.checkins[0].payment_method));
        console.log('   - Sample data:', JSON.stringify(parsed.checkins[0], null, 2));
    }
} else {
    console.log('1. accounting_archive_' + date + ' NOT FOUND');
}

// Check archive
const archiveKey = 'archive_' + date;
const archiveData = localStorage.getItem(archiveKey);
if (archiveData) {
    console.log('\n2. archive_' + date + ' EXISTS');
    const parsed = JSON.parse(archiveData);
    const checkins = Array.isArray(parsed) ? parsed : parsed.checkins;
    console.log('   - Records count:', checkins ? checkins.length : 0);
    if (checkins && checkins.length > 0) {
        console.log('   - Sample patient:', checkins[0].name);
        console.log('   - Sample data:', JSON.stringify(checkins[0], null, 2));
    }
} else {
    console.log('\n2. archive_' + date + ' NOT FOUND');
}

// Check daily_report
const reportKey = 'daily_report_' + date;
const reportData = localStorage.getItem(reportKey);
if (reportData) {
    console.log('\n3. daily_report_' + date + ' EXISTS');
    const parsed = JSON.parse(reportData);
    console.log('   - Checkins count:', parsed.checkins ? parsed.checkins.length : 0);
    if (parsed.checkins && parsed.checkins.length > 0) {
        console.log('   - Sample data:', JSON.stringify(parsed.checkins[0], null, 2));
    }
} else {
    console.log('\n3. daily_report_' + date + ' NOT FOUND');
}

// Check accounting_export
const exportKey = 'accounting_export_' + date;
const exportData = localStorage.getItem(exportKey);
if (exportData) {
    console.log('\n4. accounting_export_' + date + ' EXISTS');
    const parsed = JSON.parse(exportData);
    console.log('   - Patients count:', parsed.patients ? parsed.patients.length : 0);
    console.log('   - Checkins count:', parsed.checkins ? parsed.checkins.length : 0);
} else {
    console.log('\n4. accounting_export_' + date + ' NOT FOUND');
}

// Check if any financial data exists in daily accounting report
const dailyAccountingKey = 'dailyAccounting_' + date;
const dailyAccountingData = localStorage.getItem(dailyAccountingKey);
if (dailyAccountingData) {
    console.log('\n5. dailyAccounting_' + date + ' EXISTS');
    const parsed = JSON.parse(dailyAccountingData);
    console.log('   - Has data?', Boolean(parsed));
} else {
    console.log('\n5. dailyAccounting_' + date + ' NOT FOUND');
}

console.log('\n=== Summary ===');
console.log('Please run this script in the browser console to see what data is stored.');