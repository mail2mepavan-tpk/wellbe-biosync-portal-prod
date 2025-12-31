// ==== DAILY ENTRY FORCE-WRITE + RENDER ====
// Step 2: Paste this after running the tracer
(async () => {
  const tz='America/New_York';
  const easternISO=()=>{const s=new Date(new Date().toLocaleString('en-US',{timeZone:tz}));const y=s.getFullYear(),m=('0'+(s.getMonth()+1)).slice(-2),d=('0'+s.getDate()).slice(-2);return `${y}-${m}-${d}`};
  const mmdd=(iso)=>{const [y,m,d]=iso.split('-');return `${m}/${d}/${y}`};
  const params=new URLSearchParams(location.search);
  const dateISO=params.get('date')||easternISO();
  const LOC='Berkley';

  console.log(`🔍 Looking for Berkley data for ${dateISO}...`);

  // 1) Find Berkley export-like source
  const tryKeys=[
    `accounting_export_${dateISO}_berkley`,
    `accounting_export_${dateISO}_Berkley`,
    `accounting_export_Berkley_${dateISO}`,
    `accounting_export_${dateISO}`,
    `accounting_normalized_${dateISO}`, // fallback
  ];
  let src=null,srcKey=null;
  for(const k of tryKeys){
    const raw=localStorage.getItem(k);
    if(!raw) continue;
    try{
      const v=JSON.parse(raw);
      if (v && (Array.isArray(v.checkins) || Array.isArray(v.patients) || Array.isArray(v.rows))){
        // prefer an export with Berkley
        const loc = (v.location||v.location_name||'').toLowerCase();
        const okLoc = loc==='berkley' || /berkley/i.test(k) ||
          (Array.isArray(v.checkins) && v.checkins.some(c => (c.location||v.location_name||'').toLowerCase()==='berkley'));
        if (okLoc || !src) { src=v; srcKey=k; if (okLoc) break; }
      }
    }catch{}
  }
  if(!src){ 
    alert('❌ Could not locate any Berkley export/normalized source.'); 
    console.log('Available keys:', Object.keys(localStorage).filter(k => k.includes('accounting')));
    return; 
  }

  console.log(`✅ Found source: ${srcKey}`, src);

  // 2) Expand to per-service "rows"
  const fromExport = !!src.checkins && Array.isArray(src.checkins) && src.checkins.some(c => c.services || c.service_amounts || c.practitioner_assignments);
  let rows=[];
  
  if (fromExport) {
    console.log('📊 Converting from Export Review format...');
    rows = src.checkins.flatMap(p=>{
      const services = Array.isArray(p.services)&&p.services.length?p.services:['Chiropractic'];
      return services.map(svc=>{
        const amt = (p.service_amounts && p.service_amounts[svc]) ?? p.price ?? 0;
        const tip = (p.service_tips    && p.service_tips[svc])    ?? p.tip   ?? 0;
        const prac= (p.practitioner_assignments && p.practitioner_assignments[svc]) || p.practitioner || '';
        return {
          patientName   : p.patient_name || p.name || 'Unknown',
          practitioner  : prac,
          serviceName   : svc,
          category      : /chiro/i.test(svc)?'Chiropractic':(/massage/i.test(svc)?'Massage':''),
          duration_min  : null,
          quantity      : 1,
          price         : Number(amt||0),
          tip           : Number(tip||0),
          paymentMethod : p.payment_method || p.paymentMethod || '',
          timeIn        : p.checkin_time || p.timeIn || '',
          isNew         : !!(p.is_new_patient || p.newPatient === 'YES'),
          serviceDate   : src.date || dateISO, // CRITICAL
          location      : 'Berkley'            // CRITICAL
        };
      });
    });
  } else if (Array.isArray(src.rows)) {
    console.log('📊 Using existing rows format...');
    rows = src.rows.map(r=>({
      ...r,
      serviceDate: r.serviceDate || src.date || dateISO,
      location  : r.location || 'Berkley'
    }));
  } else if (Array.isArray(src.checkins)) {
    console.log('📊 Converting from daily-entry style checkins...');
    // already in "daily-entry style" -> ensure fields
    rows = src.checkins.map(r=>({
      patientName  : r.patientName || r.name || r.patient_name || 'Unknown',
      practitioner : r.practitioner || '',
      serviceName  : r.serviceName || r.service || '',
      category     : r.category || (/chiro/i.test(r.serviceName||'')?'Chiropractic':(/massage/i.test(r.serviceName||'')?'Massage':'')),
      duration_min : r.duration_min ?? null,
      quantity     : Number(r.quantity ?? 1),
      price        : Number(r.price ?? 0),
      tip          : Number(r.tip ?? 0),
      paymentMethod: r.paymentMethod || '',
      timeIn       : r.timeIn || r.checkin_time || '',
      isNew        : !!(r.isNew || r.newPatient==='YES' || r.is_new_patient),
      serviceDate  : r.serviceDate || src.date || dateISO,
      location     : r.location || 'Berkley'
    }));
  }

  console.log(`🔄 Transformed to ${rows.length} service rows`);

  // 3) Totals + dual-shape payload (rows + checkins)
  const svc = rows.reduce((t,r)=>t+(+r.price||0),0);
  const tp  = rows.reduce((t,r)=>t+(+r.tip  ||0),0);
  const payload = {
    version:1,
    date: src.date || dateISO,
    location: 'Berkley',
    // Some builds expect "checkins", others expect "rows". Provide both.
    checkins: rows,
    rows: rows,
    totals: { serviceRevenue:+svc.toFixed(2), tips:+tp.toFixed(2), grandTotal:+(svc+tp).toFixed(2) }
  };

  console.log('📝 Created payload:', payload);

  // 4) Determine where the page is actually reading from (via tracer)
  let targets = [];
  if (typeof window.__showAccountingKeyReads === 'function') {
    try { targets = window.__showAccountingKeyReads() || []; } catch {}
  }
  // Always include common variants
  const common = [
    `accounting_final_${dateISO}`,
    `accounting_final_${dateISO}_Berkley`,
    `accounting_normalized_${dateISO}`,
    `accounting_archive_${dateISO}`
  ];
  // Merge and de-dupe
  const writeKeys = [...new Set([...targets, ...common])];

  console.log('🎯 Will write to keys:', writeKeys);

  // 5) Write to all keys it tried to read
  writeKeys.forEach(k=>{
    try{ 
      localStorage.setItem(k, JSON.stringify(payload)); 
      console.log('💾 wrote →', k); 
    }catch(e){ 
      console.warn('write fail', k, e); 
    }
  });
  localStorage.setItem('selectedLocationName','Berkley');

  // 6) Sync UI filters + force render
  const setVal=(q,v)=>{const el=document.querySelector(q); if(el){el.value=v; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true}));}}
  setVal('#fromDate', mmdd(payload.date)); setVal('input[name="fromDate"]', mmdd(payload.date));
  setVal('#toDate',   mmdd(payload.date)); setVal('input[name="toDate"]',   mmdd(payload.date));
  setVal('#location', 'Berkley');          setVal('select[name="location"]', 'Berkley');

  console.log('🎮 Attempting to trigger render functions...');

  if (typeof window.renderDailyAccounting === 'function') {
    console.log('Calling renderDailyAccounting...');
    window.renderDailyAccounting(payload);
  }
  if (typeof window.populateReport === 'function') {
    console.log('Calling populateReport...');
    window.populateReport(payload);
  }
  if (typeof window.updateReport === 'function') {
    console.log('Calling updateReport...');
    window.updateReport();
  }

  const btn=[...document.querySelectorAll('button,input[type="button"]')].find(b=>/update report/i.test((b.textContent||b.value||'')));
  if(btn) {
    console.log('Clicking Update Report button...');
    btn.click();
  }

  console.log(`✅ Forced render: ${rows.length} rows for Berkley (source: ${srcKey})`);
  alert(`✅ Daily Entry forced: ${rows.length} record(s) for Berkley\n\nWrote to:\n- ${writeKeys.join('\n- ')}`);
})();