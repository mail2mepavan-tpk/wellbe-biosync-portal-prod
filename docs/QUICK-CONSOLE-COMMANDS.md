# 🚀 Quick Console Commands Reference

## 📊 Check Current Status
```javascript
// How many patients are loaded?
JSON.parse(localStorage.getItem('allCheckins')||'[]').length

// Show all patient names
JSON.parse(localStorage.getItem('allCheckins')||'[]').map(p => p.name)

// Today's patients only
const today = new Date().toLocaleDateString('en-CA');
JSON.parse(localStorage.getItem('allCheckins')||'[]').filter(c => c.dateIn === today).length
```

## 💾 Backup Commands
```javascript
// Quick backup
localStorage.setItem(`backup_${new Date().toLocaleDateString('en-CA')}`, localStorage.getItem('allCheckins'));

// Restore from today's backup
localStorage.setItem('allCheckins', localStorage.getItem(`backup_${new Date().toLocaleDateString('en-CA')}`));
loadCheckins();
```

## 🔧 Fix Common Issues
```javascript
// Force refresh without cloud sync
localStorage.setItem('DISABLE_CLOUD_SYNC', 'true');
loadCheckins();
localStorage.removeItem('DISABLE_CLOUD_SYNC');

// Copy Birmingham data to all locations
const data = localStorage.getItem('birmingham_allCheckins');
localStorage.setItem('allCheckins', data);
localStorage.setItem('berkley_allCheckins', data);
localStorage.setItem('uwm_allCheckins', data);

// Clear blocked patient IDs
localStorage.removeItem('permanentlyBlocked');
localStorage.removeItem('recentlyDeleted');
```

## 🏥 Location Management
```javascript
// Check current location
localStorage.getItem('selectedLocation')

// Change location
localStorage.setItem('selectedLocation', 'Birmingham'); // or 'Berkley', 'UWM', 'all'
location.reload();
```

## 🐛 Debug Cloud Sync
```javascript
// Check if cloud sync is active
window.cloudSyncActive

// Manually trigger cloud sync
window.checkinCloudSync.getCheckins().then(data => console.log('Cloud has:', data));

// Compare local vs cloud
const local = JSON.parse(localStorage.getItem('allCheckins')||'[]').length;
window.checkinCloudSync.getCheckins().then(cloud => {
  console.log(`Local: ${local}, Cloud: ${cloud.length}`);
});
```

## 🚨 Emergency Recovery
```javascript
// If everything is gone, restore the 9 patients
restoreJuly20Patients(); // This function is built into the dashboard

// Or manually restore specific patients
const emergency = [
  {name: 'CANDACJOHNSON', phone: '248-872-6873', dateIn: new Date().toLocaleDateString('en-CA'), 
   timeIn: '11:01', firstVisit: 'NO', reason: 'Massage', status: 'completed', location: 'Birmingham'},
  // Add more as needed
];
emergency.forEach(p => {
  p.id = Date.now().toString() + Math.random();
});
localStorage.setItem('allCheckins', JSON.stringify(emergency));
loadCheckins();
```

## 📤 Export for Support
```javascript
// Export everything for tech support
const debug = {
  date: new Date().toLocaleDateString('en-CA'),
  location: localStorage.getItem('selectedLocation'),
  counts: {
    all: JSON.parse(localStorage.getItem('allCheckins')||'[]').length,
    birmingham: JSON.parse(localStorage.getItem('birmingham_allCheckins')||'[]').length,
  },
  cloudActive: window.cloudSyncActive,
  keys: Object.keys(localStorage).filter(k => k.includes('allCheckins'))
};
console.log(JSON.stringify(debug, null, 2));
```

---
**Pro Tip:** Always use `new Date().toLocaleDateString('en-CA')` for dates to avoid UTC issues!