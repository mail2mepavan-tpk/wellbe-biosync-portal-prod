# ACCOUNTING SYSTEM CRASH RECOVERY - September 6, 2025

## 🚨 CRITICAL ISSUE: Daily Entry Not Showing Data

### Problem Summary
User reported: "Daily Entry shows 'No Data Available'" despite Export Review showing 7 Berkley patients with 13 services.

### Root Cause Identified
Daily Entry requires specific fields on each row for its filtering to work:
- `serviceDate` (YYYY-MM-DD format) - REQUIRED for date range filter
- `location` (exact location name) - REQUIRED for location filter

Export Review uses a different data structure (patients with services arrays) than Daily Entry expects (flat checkins array).

### Console Logs Showing the Issue
```
daily-entry.html?date=2025-09-05&location=Berkley:1225 No data condition: hasData=false, checkins=0
```

### Location Mismatch Issue
- Export Review showed: 7 Berkley patients
- Export confirmation said: "✅ Exported 24 check-in(s) for UWM"
- Daily Entry was looking for Berkley but found UWM data

## 🔧 FIXES CREATED

### 1. Basic Fix Script
**File**: `/accounting/fix-daily-entry-final.js`

This script:
- Finds any exported data in localStorage
- Converts patient/services structure to flat checkins
- Adds required `serviceDate` and `location` fields
- Saves to all keys Daily Entry checks

### 2. Comprehensive Fix Script
**File**: `/fix-daily-entry-comprehensive.js`

Enhanced version that:
- Scans ALL localStorage for accounting data
- Shows what dates/locations have data
- Handles date/location mismatches
- Updates UI and forces render

### 3. One-Liner Fix (Most Powerful)
```javascript
(function(){
  // --- helpers ---
  const tz='America/New_York';
  const easternISO=()=>{const s=new Date(new Date().toLocaleString('en-US',{timeZone:tz}));const y=s.getFullYear(),m=("0"+(s.getMonth()+1)).slice(-2),d=("0"+s.getDate()).slice(-2);return `${y}-${m}-${d}`};
  const mmdd=(iso)=>{const [y,m,d]=iso.split('-');return `${m}/${d}/${y}`};
  const set=(q,v)=>{const el=document.querySelector(q); if(el){el.value=v; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true}));}};

  const dateISO = new URLSearchParams(location.search).get('date') || easternISO();
  const uiLoc   = new URLSearchParams(location.search).get('location') || localStorage.getItem('selectedLocationName') || 'Berkley';
  const candidates = [
    `accounting_final_${dateISO}`,
    `accounting_final_${dateISO}_${uiLoc}`,
    `accounting_normalized_${dateISO}`,
    `accounting_export_${dateISO}`
  ];

  // --- find a source blob ---
  let src=null, srcKey=null;
  for (const k of candidates){
    const raw = localStorage.getItem(k);
    if (!raw) continue;
    try { src = JSON.parse(raw); srcKey=k; break; } catch {}
  }
  if (!src){
    // last-resort scan
    for (let i=0;i<localStorage.length;i++){
      const k=localStorage.key(i)||'';
      if (!/accounting|export|final|normalize|checkin|report/i.test(k)) continue;
      try {
        const v = JSON.parse(localStorage.getItem(k)||'null');
        if (v && (Array.isArray(v.checkins)||Array.isArray(v.patients)||Array.isArray(v.rows))){ src=v; srcKey=k; break; }
      } catch {}
    }
  }
  if (!src){ alert('❌ No accounting payload found in localStorage for today.'); return; }

  // --- normalize to row shape ---
  const toRows = (v)=>{
    if (Array.isArray(v.checkins)) return v.checkins;
    if (Array.isArray(v.patients)){
      return v.patients.flatMap(p=>{
        const services = (p.services&&p.services.length)?p.services:[{}];
        return services.map(s=>{
          const svcName = (s.service||s.name||'').toLowerCase();
          return {
            patientName  : p.name || 'Unknown',
            practitioner : s.practitioner || '',
            serviceName  : s.service || s.name || '',
            category     : svcName.includes('chiro')?'Chiropractic':(svcName.includes('massage')?'Massage':''),
            duration_min : null,
            quantity     : 1,
            price        : +((s.paymentAmount ?? s.price ?? 0) || 0),
            tip          : +((s.tip ?? 0) || 0),
            paymentMethod: s.paymentType || p.paymentMethod || '',
            timeIn       : p.checkinTime || p.timeIn || '',
            isNew        : !!(p.isNewPatient || p.newPatient==='YES')
          };
        });
      });
    }
    if (Array.isArray(v.rows)) return v.rows;
    return [];
  };

  const loc  = src.location || src.location_name || uiLoc;
  const rows = toRows(src);

  // If we have rows, ensure Daily Entry filter fields exist per row
  rows.forEach(r=>{
    if (!r.serviceDate) r.serviceDate = src.date || dateISO;   // REQUIRED for date range filter
    if (!r.location)    r.location    = loc;                    // REQUIRED for location filter
    r.price = +(r.price||0);
    r.tip   = +(r.tip||0);
  });

  // (Re)compute totals
  const svc = rows.reduce((t,r)=>t+(+r.price||0),0);
  const tip = rows.reduce((t,r)=>t+(+r.tip||0),0);

  const payload = {
    version:1,
    date: src.date || dateISO,
    location: loc,
    checkins: rows,
    totals: { serviceRevenue:+svc.toFixed(2), tips:+tip.toFixed(2), grandTotal:+(svc+tip).toFixed(2) }
  };

  // Save to both final keys + archive so **any** loader finds it
  localStorage.setItem(`accounting_final_${dateISO}`, JSON.stringify(payload));
  localStorage.setItem(`accounting_final_${dateISO}_${loc}`, JSON.stringify(payload));
  localStorage.setItem(`accounting_archive_${dateISO}`, JSON.stringify(payload));
  localStorage.setItem('selectedLocationName', loc);

  // Sync UI filters & force render
  set('#fromDate', mmdd(payload.date)); set('input[name="fromDate"]', mmdd(payload.date));
  set('#toDate',   mmdd(payload.date)); set('input[name="toDate"]',   mmdd(payload.date));
  set('#location', loc);                set('select[name="location"]', loc);

  if (typeof window.renderDailyAccounting === 'function') window.renderDailyAccounting(payload);
  if (typeof window.populateReport === 'function') window.populateReport(payload);
  if (typeof window.updateReport === 'function') window.updateReport();
  const btn=[...document.querySelectorAll('button,input[type="button"]')].find(b=>/update report/i.test((b.textContent||b.value||'')));
  if(btn) btn.click();

  console.log('✅ Daily Entry patched from', srcKey, '→ final keys', { rows: rows.length, location: loc, date: payload.date });
  alert(`✅ Daily Entry ready: ${rows.length} record(s) for ${loc}`);
})();
```

## 📋 WORKFLOW STEPS

### Correct Workflow
1. **Front Desk Dashboard** → Check in patients
2. **Export Review** → Review and assign practitioners → Click "Send to Accounting"
3. **Export Review** → Click "Export Data and Open Accounting Dashboard"
4. **Daily Entry** → Should show the data

### When Daily Entry Shows "No Data"
1. Check the location matches (Export Review location = Daily Entry location)
2. Check the date matches
3. Run the one-liner fix script above in browser console
4. If still no data, check localStorage with:
   ```javascript
   // Show all accounting data
   Object.keys(localStorage).filter(k => k.includes('accounting')).forEach(k => {
     try {
       const d = JSON.parse(localStorage.getItem(k));
       if (d.checkins || d.patients) console.log(k, d);
     } catch {}
   });
   ```

## 🔍 DEBUGGING COMMANDS

### Check what data exists
```javascript
// Find all accounting data with counts
for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.includes('accounting')) {
        try {
            const data = JSON.parse(localStorage.getItem(key));
            if (data && (data.checkins || data.patients)) {
                console.log(key, {
                    date: data.date,
                    location: data.location || data.location_name,
                    count: (data.checkins || data.patients || []).length
                });
            }
        } catch {}
    }
}
```

### Clear bad data (use with caution)
```javascript
// Remove all accounting data for a specific date
const dateToRemove = '2025-09-05';
Object.keys(localStorage)
    .filter(k => k.includes('accounting') && k.includes(dateToRemove))
    .forEach(k => {
        console.log('Removing:', k);
        localStorage.removeItem(k);
    });
```

## 🚨 COMMON ISSUES

### 1. Location Mismatch
- Export Review shows Berkley patients
- But export confirms UWM data
- Daily Entry looking for wrong location

**Fix**: Ensure Export Review location matches Daily Entry location

### 2. Missing Required Fields
- Daily Entry filters by `serviceDate` and `location`
- These must exist on EVERY row
- Export Review doesn't add these automatically

**Fix**: Run the one-liner fix script which adds these fields

### 3. Data Structure Mismatch
- Export Review: `{ patients: [ { services: [...] } ] }`
- Daily Entry expects: `{ checkins: [ { serviceDate, location, ... } ] }`

**Fix**: The fix scripts handle this conversion automatically

### 4. Console Syntax Errors
- Multi-line scripts break in console
- User gets "Uncaught SyntaxError: Invalid or unexpected token"

**Fix**: Use the one-liner script or create an HTML page

## 📁 FILES INVOLVED

### Core Files
- `/accounting/export-review.html` - Where practitioners are assigned
- `/accounting/daily-entry.html` - Where reports are viewed
- `/js/accounting-normalizer.js` - Converts Export Review → Daily Entry format
- `/js/daily-entry-normalizer.js` - Processes data for Daily Entry

### Fix Tools Created
- `/accounting/fix-daily-entry-final.js` - Basic fix script
- `/fix-daily-entry-comprehensive.js` - Enhanced fix with UI updates
- `/accounting/berkley-fix-now.html` - HTML page to create test data
- This recovery document

## 🔄 RECOVERY INSTRUCTIONS

If Claude crashes or session ends:

1. **Read this file first**: `/ACCOUNTING-CRASH-RECOVERY-2025-09-06.md`
2. **Check current state**:
   ```javascript
   // In browser console on Daily Entry page
   console.log('Current location:', localStorage.getItem('selectedLocationName'));
   console.log('URL params:', Object.fromEntries(new URLSearchParams(location.search)));
   ```
3. **Run the one-liner fix** (provided above)
4. **If still issues**, create a new fix based on the patterns shown

## 📝 KEY LEARNINGS

1. **Daily Entry requires specific fields**: `serviceDate` and `location` on every row
2. **Data structures differ**: Export Review uses nested structure, Daily Entry wants flat array
3. **Location must match exactly**: "Berkley" !== "Berkeley" (spelling matters!)
4. **Console has limits**: Multi-line scripts often fail, use one-liners or HTML pages
5. **Multiple storage keys**: Daily Entry checks several localStorage keys, save to all

---

**Created**: September 6, 2025
**Issue**: Daily Entry showing "No Data Available" 
**Status**: Fix scripts created, waiting for user to export correct location data