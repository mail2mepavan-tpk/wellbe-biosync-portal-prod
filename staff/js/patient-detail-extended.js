/**
 * Render expanded patient summary in a 4-column grid.
 * Requires a global `window.currentPatient` set by your existing page code.
 */
(function(){
  function fmt(val){ if (val===true) return 'Yes'; if (val===false) return 'No'; return (val ?? '').toString() || '—'; }
  function date(val){ try{ return val ? new Date(val).toLocaleString() : '—'; } catch { return fmt(val); } }

  function row(label, value){
    return `<div class="pd-row"><span>${label}</span><span>${value}</span></div>`;
  }

  function card(title, rowsHTML){
    return `<div class="pd-card"><h4>${title}</h4>${rowsHTML}</div>`;
  }

  function render(patient){
    const el = document.getElementById('patient-expanded-summary');
    if (!el) {
      console.log('Enhanced patient detail element not found - using new tabbed interface, skipping enhanced details');
      return;
    }
    // Always re-render when called directly
    el.dataset.enhanced = 'true';
    console.log('Rendering enhanced patient details for:', patient.first_name, patient.last_name);

    const basic = [
      row('Client ID', `<span class="pd-monospace">${fmt(patient.client_id)}</span>`),
      row('Legacy ID', `<span class="pd-monospace">${fmt(patient.legacy_id)}</span>`),
      row('Name', fmt(patient.name || ((patient.first_name||'')+' '+(patient.last_name||'')))),
      row('Nickname', fmt(patient.nickname)),
      row('Title', fmt(patient.title)),
      row('Birth Date', fmt(patient.birth_date)),
      row('Company', fmt(patient.company)),
      row('Email', fmt(patient.email)),
      row('Phone (Primary)', fmt(patient.phone)),
      row('Phone (Work)', fmt(patient.phone_work)),
      row('Phone (Mobile)', fmt(patient.phone_mobile)),
    ].join('');

    const status = [
      row('Patient Status', fmt(patient.patient_status)),
      row('Account Status', fmt(patient.account_status)),
      row('Email Opt-in', fmt(patient.email_opt_in)),
      row('SMS Opt-in', fmt(patient.sms_opt_in)),
      row('Cancellation List', fmt(patient.cancellation_list)),
      row('First Clinical Service Complete', fmt(patient.first_clinical_service_complete)),
      row('First Clinical Service Date', fmt(patient.first_clinical_service_date)),
      row('Date Added', date(patient.created_at || patient.date_added)),
    ].join('');

    const address = [
      row('Street', fmt(patient.address_street)),
      row('City', fmt(patient.address_city)),
      row('State', fmt(patient.address_state)),
      row('ZIP', fmt(patient.address_zip)),
    ].join('');

    const membership = [
      row('Membership Status', fmt(patient.membership_status)),
      row('Membership Start', fmt(patient.membership_start_date)),
      row('Membership Type', fmt(patient.membership_type)),
    ].join('');

    const services = (patient.services_rendered || [])
      .map(s => `<span class="tag">${s}</span>`).join('') || '—';

    const resources = Array.isArray(patient.resources) && patient.resources.length
      ? patient.resources.map(r => `<div class="pd-row"><span>${r.label||'Link'}</span><span><a href="${r.url}" target="_blank" rel="noopener">${r.url}</a></span></div>`).join('')
      : '—';

    const memo = fmt(patient.memo || patient.notes);

    el.innerHTML = [
      card('Basic Information', basic),
      card('Status & System', status),
      card('Address', address),
      card('Membership', membership),
      card('Services Rendered', `<div class="pd-tags">${services}</div>`),
      card('Resources (Links)', resources),
      card('Notes / Memo', `<div style="white-space:pre-wrap">${memo}</div>`),
      card('Placeholders (Future)', [
        row('Messages', 'Coming soon'),
        row('Files', 'Coming soon'),
        row('Interactions', 'Coming soon'),
      ].join(''))
    ].join('');
  }

  // Boot when currentPatient is available
  function tryRender(){
    const p = window.currentPatient;
    if (p) return render(p);
    setTimeout(tryRender, 200);
  }
  document.addEventListener('DOMContentLoaded', tryRender);
  
  // Also expose render function globally for direct calls
  window.renderPatientDetails = render;
})();
