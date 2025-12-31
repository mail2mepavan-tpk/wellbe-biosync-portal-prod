// Fix for Berkley Daily Entry showing "No Data Available"
console.log('🔧 Fixing Berkley Daily Entry...');

// The comprehensive fix from the user's message
(() => {
  // ---------- helpers ----------
  const easternISO=(d=new Date())=>{
    const s=new Date(d.toLocaleString('en-US',{timeZone:'America/New_York'}));
    const y=s.getFullYear(),m=String(s.getMonth()+1).padStart(2,'0'),day=String(s.getDate()).padStart(2,'0');
    return `${y}-${m}-${day}`;
  };
  const mmddyyyy = iso => {
    // iso = YYYY-MM-DD
    const [y,m,d] = iso.split('-');
    return `${m}/${d}/${y}`;
  };
  const fire = (el, type='input')=>{
    if (!el) return;
    el.dispatchEvent(new Event(type, { bubbles:true }));
    el.dispatchEvent(new Event('change', { bubbles:true }));
  };
  const setVal = (sel, val) => {
    const el = typeof sel==='string' ? document.querySelector(sel) : sel;
    if (!el) return null;
    el.value = val;
    fire(el, 'input'); fire(el, 'change');
    return el;
  };

  // ---------- choose date/location ----------
  const p = new URLSearchParams(location.search);
  const dateISO = p.get('date') || easternISO();
  const uiLoc   = p.get('location') || localStorage.getItem('selectedLocationName') || localStorage.getItem('currentPracticeLocation') || 'Berkley';

  console.log('📍 Looking for data:', { dateISO, uiLoc });

  // ---------- find source payload ----------
  const candidates = [];
  for (let i=0;i<localStorage.length;i++){
    const k = localStorage.key(i);
    if (!k) continue;
    if (!/accounting|export|final|normalize|checkin|report/i.test(k)) continue;
    try {
      const v = JSON.parse(localStorage.getItem(k)||'null');
      if (v && (Array.isArray(v.checkins)||Array.isArray(v.patients)||Array.isArray(v.rows))) {
        candidates.push({k,v});
        console.log('📋 Found candidate:', k, v.checkins?.length || v.patients?.length || v.rows?.length || 0, 'records');
      }
    } catch {}
  }
  
  if (!candidates.length) { 
    alert('❌ No export-like data found in localStorage.'); 
    return; 
  }

  const score = ({k,v})=>{
    let s=0;
    if (k===`accounting_final_${dateISO}`) s+=10;
    if (k===`accounting_final_${dateISO}_${uiLoc}`) s+=10;
    if (v.date===dateISO) s+=4;
    if (v.location===uiLoc || v.location_name===uiLoc) s+=2;
    s += (v.checkins?.length||v.patients?.length||v.rows?.length||0);
    return s;
  };
  
  candidates.sort((a,b)=>score(b)-score(a));
  const {k:srcKey, v:src} = candidates[0];
  
  console.log('✅ Using data from:', srcKey);

  const toCheckins = (v)=>{
    if (!v) return [];
    if (Array.isArray(v.checkins)) return v.checkins;
    if (Array.isArray(v.patients)) {
      return v.patients.map(p=>{
        const s=(p.services&&p.services[0])||{};
        return {
          patientName  : p.name || 'Unknown',
          practitioner : s.practitioner || '',
          serviceName  : s.service || s.name || '',
          category     : s.service?.toLowerCase().includes('chiro') || s.name?.toLowerCase().includes('chiro') ? 'Chiropractic'
                       : s.service?.toLowerCase().includes('massage') || s.name?.toLowerCase().includes('massage') ? 'Massage' : '',
          duration_min : null,
          quantity     : 1,
          price        : +((s.paymentAmount ?? s.price ?? 0) || 0),
          tip          : +((s.tip ?? 0) || 0),
          paymentMethod: s.paymentType || p.paymentMethod || '',
          timeIn       : p.checkinTime || p.timeIn || '',
          isNew        : !!(p.isNewPatient || p.newPatient === 'YES')
        };
      });
    }
    if (Array.isArray(v.rows)) return v.rows;
    return [];
  };

  const rows = toCheckins(src);
  const svc  = rows.reduce((t,r)=>t+(+r.price||0),0);
  const tip  = rows.reduce((t,r)=>t+(+r.tip||0),0);
  const effectiveLoc = src.location || src.location_name || uiLoc;

  const payload = {
    version: 1,
    date: src.date || dateISO,
    location: effectiveLoc,
    checkins: rows,
    totals: { serviceRevenue:+svc.toFixed(2), tips:+tip.toFixed(2), grandTotal:+(svc+tip).toFixed(2) }
  };

  console.log('📊 Normalized payload:', payload);

  // ---------- write to ALL plausible keys ----------
  const baseKey = `accounting_final_${dateISO}`;
  const locKey  = `accounting_final_${dateISO}_${effectiveLoc}`;
  localStorage.setItem(baseKey, JSON.stringify(payload));
  localStorage.setItem(locKey,  JSON.stringify(payload));
  localStorage.setItem(`accounting_archive_${dateISO}`, JSON.stringify(payload));
  
  // keep UI/location in sync for pages that read these
  localStorage.setItem('selectedLocationName', effectiveLoc);
  localStorage.setItem('currentPracticeLocation', effectiveLoc);

  // ---------- set UI inputs (so built-in filters don't hide the data) ----------
  setVal('#fromDate', mmddyyyy(dateISO)) || setVal('input[name="fromDate"]', mmddyyyy(dateISO));
  setVal('#toDate',   mmddyyyy(dateISO)) || setVal('input[name="toDate"]',   mmddyyyy(dateISO));
  setVal('#location', effectiveLoc) || setVal('select[name="location"]', effectiveLoc);

  // ---------- call every known render/update hook we might have ----------
  const tried = [];
  const call = (name, ...args) => {
    const fn = name && (window[name] || (window.__ACCOUNTING && window.__ACCOUNTING[name]));
    if (typeof fn==='function') { tried.push(name); try { fn(...args); } catch(e){ console.warn('hook failed', name, e); } }
  };

  // make payload available to pages that look for a global
  window.__ACCOUNTING_DAILY = payload;
  window.ACCOUNTING_DATA    = payload;

  // common hooks in these builds
  call('renderDailyAccounting', payload);
  call('populateReport', payload);
  call('buildReport', payload);
  call('updateReport');              // some pages read inputs and then reload
  call('loadReportData', payload);   // alternate name
  call('initDailyReport', payload);  // another alternate
  
  // New Daily Entry loader function
  if (typeof window.__loadDailyAccounting === 'function') {
    window.__loadDailyAccounting();
  }

  // also try clicking an "Update Report" button if present
  const btn = [...document.querySelectorAll('button,input[type="button"]')]
    .find(b => /update report/i.test(b.textContent||b.value||''));
  if (btn) { 
    console.log('🔘 Clicking Update Report button');
    btn.click(); 
  }

  // remove "No Data Available" message if it's stuck from prior render
  const noData = [...document.querySelectorAll('*')].find(n=>/No Data Available/i.test(n.textContent||''));
  if (noData) noData.style.display='none';

  console.log('✅ Injected payload and invoked hooks:', tried, {srcKey, baseKey, locKey, payload});
  alert(`✅ Daily Entry loaded: ${rows.length} record(s) for ${effectiveLoc}`);
})();