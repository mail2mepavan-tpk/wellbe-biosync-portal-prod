# 🛠️ End-of-Day Stability & Backup Routine

## 1. Verify Cloud Sync Success
• In DevTools ▶️ Console on Front-Desk Dashboard, confirm:
  - ✅ `Checkin cloud sync initialized`
  - 📊 `Database returned: N check-ins`
  - ✅ `Cloud sync active`
• **If it returns "0 check-ins" when you expected > 0, do not clear localStorage.**

## 2. Confirm LocalStorage Integrity
• Run in Console:
```javascript
JSON.parse(localStorage.getItem('birmingham_allCheckins')||'[]').length
JSON.parse(localStorage.getItem('allCheckins')||'[]').length
```
• Counts must match the number of check-ins on screen.

## 3. Snapshot Today's Data
• In Console:
```javascript
// IMPORTANT: Use local date to avoid UTC issues
localStorage.setItem(
  `snapshot_${new Date().toLocaleDateString('en-CA')}`,
  JSON.stringify(JSON.parse(localStorage.getItem('birmingham_allCheckins')||'[]'))
);
```
• Creates key "snapshot_YYYY-MM-DD" you can restore from.

## 4. Run Restore-Test
• In Console:
```javascript
const key = 'snapshot_' + new Date().toLocaleDateString('en-CA');
const data = localStorage.getItem(key);
if (data) {
  localStorage.setItem('birmingham_allCheckins', data);
  loadCheckins();
}
```
• Ensure the same patients reappear.

## 5. Smoke-Test Export→Import Flow
• Click "Send to Accounting Analytics" → Export-Review
• Assign a dummy practitioner & amount → click "Export Data and Open Accounting Dashboard"
• Daily Entry should open with `?autoImport=1`, import, and show at least that one record.

## 6. Verify Final Keys
• In Console:
```javascript
Object.keys(localStorage)
  .filter(k=>k.match(/^accounting_(export|final)_/))
  .forEach(k=>console.log(k, JSON.parse(localStorage.getItem(k)).checkins.length));
```
• Confirm both `accounting_export_YYYY-MM-DD` and `accounting_final_YYYY-MM-DD` exist and counts are correct.

## 7. Clean Up & Lock Down
• Remove any test flags:
```javascript
localStorage.removeItem('DISABLE_CLOUD_SYNC');
```
• Commit & push changes, trigger Netlify deploy, verify live site.

## 8. Document & Alert
• Post today's counts and any anomalies to Slack or your ticket system.
• **If anything failed, do not clear localStorage—investigate before EOD.**

---

## Quick Reference Commands

### Create Backup
```javascript
// Backup all check-ins with local date
const backupDate = new Date().toLocaleDateString('en-CA');
const allData = JSON.parse(localStorage.getItem('allCheckins')||'[]');
localStorage.setItem(`backup_${backupDate}`, JSON.stringify(allData));
console.log(`✅ Backed up ${allData.length} patients for ${backupDate}`);
```

### Restore from Backup
```javascript
// Restore from a specific date
const restoreDate = '2025-07-20'; // Change to desired date
const backupData = localStorage.getItem(`backup_${restoreDate}`);
if (backupData) {
  localStorage.setItem('allCheckins', backupData);
  localStorage.setItem('birmingham_allCheckins', backupData);
  loadCheckins();
  console.log('✅ Restored from backup');
} else {
  console.log('❌ No backup found for', restoreDate);
}
```

### Export All localStorage Keys
```javascript
// Export all localStorage data as JSON
const exportData = {};
Object.keys(localStorage).forEach(key => {
  exportData[key] = localStorage.getItem(key);
});
console.log(JSON.stringify(exportData, null, 2));
```

### Check Today's Stats
```javascript
// Quick stats for today
const today = new Date().toLocaleDateString('en-CA');
const checkins = JSON.parse(localStorage.getItem('allCheckins')||'[]');
const todayCheckins = checkins.filter(c => c.dateIn === today);
console.log(`📊 Today (${today}):`, {
  total: todayCheckins.length,
  waiting: todayCheckins.filter(c => c.status === 'waiting').length,
  active: todayCheckins.filter(c => c.status === 'active').length,
  completed: todayCheckins.filter(c => c.status === 'completed').length
});
```

---
**Last Updated:** July 20, 2025
**Note:** Always use `toLocaleDateString('en-CA')` instead of `toISOString().split('T')[0]` to avoid UTC date issues!