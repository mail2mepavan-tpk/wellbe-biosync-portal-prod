// ==== DAILY ENTRY STORAGE TRACER ====
// Step 1: Paste this into console, then click Update Report
(() => {
  if (window.__lsPatched) { 
    console.log('Tracer already active'); 
    return; 
  }
  window.__lsPatched = true;

  const origGet = localStorage.getItem.bind(localStorage);
  const hits = new Set();
  
  localStorage.getItem = (k) => {
    if (typeof k === 'string' && /accounting|daily|report|final|export|normalize|archive/i.test(k)) {
      hits.add(k);
      console.log('🕵️ localStorage.getItem →', k);
    }
    return origGet(k);
  };

  // helper to show results later
  window.__showAccountingKeyReads = () => {
    console.log('\n📋 Keys Daily Entry tried to read:');
    [...hits].forEach(k => console.log('  •', k));
    return [...hits];
  };

  console.log('🔧 Tracer ON. Now click "Update Report" (or whatever triggers reload). Then run __showAccountingKeyReads()');
})();