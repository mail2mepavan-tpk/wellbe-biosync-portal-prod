# 📋 End-to-End Front-Desk → Export-Review → Daily Accounting Checklist

## 1. **Front-Desk Dashboard Setup (front-desk-dashboard.html)**

### Data Capture Requirements
Each check-in must be stored in `localStorage` under a location-scoped key (e.g. `birmingham_allCheckins`), falling back to `allCheckins`. 

**Required Record Structure:**
```javascript
{
  id,            // UUID
  name,          // patient_name
  phone,         // phone number
  dateIn,        // "YYYY-MM-DD"
  timeIn,        // "HH:MM"
  firstVisit,    // boolean or "YES"/"NO"
  reason,        // service1
  subReason,     // service2 (optional)
  paymentMethod, // payment_method
  payerName,     // payer_name (optional)
  location       // selectedLocationName
}
```

### sendToAccounting() Implementation
```javascript
async function sendToAccounting() {
  const date = new Date().toISOString().slice(0,10);
  const loc = localStorage.getItem('selectedLocation') || 'Birmingham';
  const locKey = loc.toLowerCase() + '_allCheckins';
  let all = JSON.parse(localStorage.getItem(locKey)||'[]');
  if (!all.length && locKey!=='allCheckins') all = JSON.parse(localStorage.getItem('allCheckins')||'[]');
  const todayCheckins = all.filter(c=>c.dateIn===date);
  const services = todayCheckins.map(c=>({
    patient_name: c.name,
    services: [c.reason].concat(c.subReason&&c.subReason!==c.reason?[c.subReason]:[]),
    check_in_time: c.timeIn,
    is_new_patient: c.firstVisit==='YES',
    payment_method: c.paymentMethod||null,
    payer_name: c.payerName||null
  }));
  if (!services.length) return alert('No check-ins to export');
  const data = { date, location_id: {Birmingham:1,Berkley:2,UWM:3}[loc]||1, location_name: loc, checkins: services };
  localStorage.setItem(`accounting_export_${date}`, JSON.stringify(data));
  window.open('/accounting/export-review.html?autoImport=1','_blank');
}
```

### Test Verification
Add 2 dummy check-ins, click "Send to Accounting Analytics," then in Console run:
```javascript
JSON.parse(localStorage.getItem(`accounting_export_${new Date().toISOString().slice(0,10)}`)).checkins.length
// → should equal 2
```

## 2. **Export-Review Page (export-review.html)**

### Requirements
- **Load Data:** Reads `accounting_export_<today>` (or `<yesterday>` if missing)
- **UI:** Buttons at top — Select All / Deselect All / Delete / **Export Data and Open Accounting Dashboard**

### exportToAccounting() Implementation
```javascript
function exportToAccounting() {
  const date = new Date().toISOString().slice(0,10);
  const data = JSON.parse(localStorage.getItem(`accounting_export_${date}`));
  // validate practitioners, amounts, payment methods...
  localStorage.setItem(`accounting_final_${date}`, JSON.stringify(data));
  window.open('/accounting/daily-entry.html?autoImport=1','_blank');
}
```

### Test Verification
Assign practitioners & amounts → click **Export Data…** → in Console:
```javascript
JSON.parse(localStorage.getItem(`accounting_final_${new Date().toISOString().slice(0,10)}`)).checkins.length
// → should match exported count
```

## 3. **Daily Accounting Entry (daily-entry.html)**

### Requirements
- **Auto-Import:** On load, checks `?autoImport=1` or referrer → calls `importFromFrontDesk()`
- **Import Button:** Always visible, green "⚠️ Import Today's Check-ins (Data Available!)" when data exists

### importFromFrontDesk() Implementation
```javascript
async function importFromFrontDesk() {
  const date = new Date().toISOString().slice(0,10);
  const payload = JSON.parse(localStorage.getItem(`accounting_final_${date}`));
  if (!payload) return alert('No data found. Export first!');
  // populate grid, KPIs...
  alert(`✅ Imported ${payload.checkins.length} check-ins from ${payload.location_name}`);
  // auto-scroll to current hour...
}
```

### Test Verification
Manually open `/accounting/daily-entry.html?autoImport=1` → ensure grid shows 2 test records and Console logs success.

## 4. **Refresh-Safety & Persistence**

### Requirements
- In `loadCheckins()`, **always** display `localData` first
- Merge **cloud** data only if it returns non-zero records; otherwise, **preserve** existing

### Test Verification
Add 1 patient → click **Refresh** → it remains.

### Disable Cloud During Tests
```javascript
localStorage.setItem('DISABLE_CLOUD_SYNC','true');
```

## 5. **Daily Snapshot & Rollback**

### Before EOD Snapshot
```javascript
localStorage.setItem(
  `snapshot_${new Date().toISOString().slice(0,10)}`,
  localStorage.getItem('birmingham_allCheckins')
);
```

### Restore if Lost
```javascript
const s = localStorage.getItem('snapshot_2025-07-21');
if (s) {
  localStorage.setItem('birmingham_allCheckins', s);
  loadCheckins();
}
```

---

## 🚀 **Tomorrow's Pre-Shift Smoke-Test**

1. **Clear today's data** or open in Incognito
2. **Add** 2 dummy check-ins
3. **Refresh** dashboard → 2 remain
4. **Send to Accounting** → verify `accounting_export_<today>`
5. **Open Export-Review** → assign & finalize → verify `accounting_final_<today>`
6. **Open Daily-Entry** → auto-import → grid shows 2 → success alert

Once all six steps pass, you can confidently start the day—**no data loss**, full trace from Front-Desk → Analytics!

---

## 🛠️ **Quick Debug Commands**

### Check Integration Status
```javascript
// Check all integration keys for today
const today = new Date().toISOString().slice(0,10);
console.log({
  checkins: JSON.parse(localStorage.getItem('allCheckins')||'[]').length,
  export: !!localStorage.getItem(`accounting_export_${today}`),
  final: !!localStorage.getItem(`accounting_final_${today}`),
  snapshot: !!localStorage.getItem(`snapshot_${today}`)
});
```

### Force Clean State
```javascript
// Clear all data for fresh testing
['allCheckins', 'birmingham_allCheckins', 'berkley_allCheckins', 'uwm_allCheckins']
  .forEach(key => localStorage.setItem(key, '[]'));
```

### Verify Data Flow
```javascript
// Trace patient data through the system
const today = new Date().toISOString().slice(0,10);
console.log('1. Front Desk:', JSON.parse(localStorage.getItem('allCheckins')||'[]').filter(c=>c.dateIn===today).length);
console.log('2. Export:', JSON.parse(localStorage.getItem(`accounting_export_${today}`)||'{}').checkins?.length || 0);
console.log('3. Final:', JSON.parse(localStorage.getItem(`accounting_final_${today}`)||'{}').checkins?.length || 0);
```

---
**Last Updated:** July 20, 2025
**Version:** 1.0