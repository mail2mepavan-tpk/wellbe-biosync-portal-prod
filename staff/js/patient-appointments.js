(function(){
  const el = document.getElementById('patient-appointments');
  if (\!el) return;

  function fmtDate(s){
    try { return new Date(s).toLocaleString(); } catch { return s; }
  }
  function pill(text){ return `<span style="display:inline-block;border:1px solid #2a2a2d;border-radius:999px;padding:2px 8px;margin-right:6px;">${text}</span>`; }

  async function loadAppts(patientId){
    const url = '/.netlify/functions/appointments-list?patient_id='+encodeURIComponent(patientId);
    const res = await fetch(url);
    const json = await res.json().catch(()=>({}));
    if (\!json.ok) { el.textContent = 'Unable to load appointments.'; return; }
    if (\!json.appointments.length){ el.textContent = 'No appointments yet.'; return; }

    el.innerHTML = json.appointments.map(a => {
      return `
        <div style="display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #222;padding:8px 0;">
          <div>
            <div><strong>${a.service_name || a.service_key || 'Appointment'}</strong> ${pill(a.status)}</div>
            <div>${fmtDate(a.start_time)} → ${fmtDate(a.end_time)}</div>
            <div>${a.location ? 'Location: '+a.location : ''} ${a.provider ? ' · Provider: '+a.provider : ''}</div>
            ${a.notes ? `<div style="color:#9ca3af">${a.notes}</div>` : ''}
          </div>
          <div style="white-space:nowrap;">
            <button data-id="${a.id}" class="appt-cancel" style="background:#1b1c1f;border:1px solid #2a2a2d;color:#fff;border-radius:8px;padding:6px 10px;cursor:pointer;">Cancel</button>
          </div>
        </div>`;
    }).join('');

    // cancel buttons
    el.querySelectorAll('.appt-cancel').forEach(btn=>{
      btn.addEventListener('click', async ()=>{
        if (\!confirm('Cancel this appointment?')) return;
        const res = await fetch('/.netlify/functions/appointments-cancel', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ id: btn.dataset.id }) });
        const js = await res.json().catch(()=>({}));
        if (js.ok) { loadAppts(patientId); } else { alert('Cancel failed'); }
      });
    });
  }

  function boot(){
    const p = window.currentPatient;
    if (\!p || \!p.id) return setTimeout(boot, 200);
    loadAppts(p.id);
  }
  document.addEventListener('DOMContentLoaded', boot);
})();
