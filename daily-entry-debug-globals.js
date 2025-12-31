// If it still says "No Data Available", run these debug commands:

// 1) Check what properties the page is inspecting:
Object.keys(window).filter(k=>/ACCOUNTING|DAILY|REPORT/i.test(k)).sort()

// 2) If you see something like __ACCOUNTING_DAILY, inspect it:
window.__ACCOUNTING_DAILY && { 
  keys: Object.keys(window.__ACCOUNTING_DAILY), 
  sample: window.__ACCOUNTING_DAILY.checkins?.[0] || window.__ACCOUNTING_DAILY.rows?.[0] 
}

// 3) Dump the exact keys it reads (again) and write to those:
__showAccountingKeyReads && __showAccountingKeyReads();