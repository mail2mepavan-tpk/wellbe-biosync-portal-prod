// Daily Entry Data Normalizer - Reads normalized accounting data
(function() {
  // Safe Eastern time ISO date
  function easternISO(d = new Date()) {
    const s = new Date(d.toLocaleString('en-US', { timeZone: 'America/New_York' }));
    const y = s.getFullYear(), 
          m = String(s.getMonth() + 1).padStart(2, '0'), 
          day = String(s.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // Normalize any legacy/future shapes to one canonical object
  function normalizeFinal(obj, dateISO, location) {
    if (!obj || typeof obj !== 'object') {
      return { 
        date: dateISO, 
        location: location, 
        checkins: [], 
        totals: { serviceRevenue: 0, tips: 0, grandTotal: 0 } 
      };
    }
    
    // If already in normalized format, just ensure date/location
    if (obj.version === 1 && Array.isArray(obj.checkins) && typeof obj.totals === 'object') {
      return {
        ...obj,
        date: obj.date || dateISO,
        location: obj.location || location
      };
    }
    
    // Handle export-review.html format
    if (obj.checkins && obj.checkins.length > 0 && obj.checkins[0].patient_name) {
      const normalizedCheckins = [];
      
      obj.checkins.forEach(patient => {
        // Handle multiple services per patient
        if (patient.services && Array.isArray(patient.services)) {
          patient.services.forEach(serviceName => {
            // Get practitioner assignment for this service
            const practitioner = patient.practitioner_assignments && 
                                patient.practitioner_assignments[serviceName] || 'Unassigned';
            
            // Get financial data for this service
            const amount = patient.service_amounts && patient.service_amounts[serviceName] || 0;
            const tip = patient.service_tips && patient.service_tips[serviceName] || 0;
            const paymentMethod = patient.service_payments && patient.service_payments[serviceName] || 
                                 patient.payment_method || 'Cash';
            const treatmentTime = patient.treatment_times && patient.treatment_times[serviceName] || null;
            
            // Extract duration from service name if not in treatment_times
            const duration = treatmentTime || 
                            (serviceName.match(/(\d+)\s*min/i) ? 
                             parseInt(serviceName.match(/(\d+)\s*min/i)[1]) : null);
            
            // Determine category based on service name
            const category = serviceName.toLowerCase().includes('massage') ? 'Massage' :
                            serviceName.toLowerCase().includes('chiro') ? 'Chiropractic' :
                            serviceName.toLowerCase().includes('blood') ? 'Lab' : '';
            
            normalizedCheckins.push({
              patientName: patient.patient_name || 'Unknown',
              practitioner: practitioner,
              serviceName: serviceName,
              category: category,
              duration_min: duration,
              quantity: 1,
              price: parseFloat(amount || 0),
              tip: parseFloat(tip || 0),
              paymentMethod: paymentMethod,
              timeIn: patient.check_in_time || '',
              isNew: Boolean(patient.is_new_patient),
              cardholder: patient.cardholder_name || '',
              paymentDate: patient.payment_dates && patient.payment_dates[serviceName] || '',
              notes: patient.accounting_notes && patient.accounting_notes[serviceName] || '',
              // REQUIRED fields for Daily Entry filtering
              serviceDate: obj.date || dateISO,  // YYYY-MM-DD format for date range filters
              location: obj.location_name || location || 'Birmingham'  // location for location-based filters
            });
          });
        }
      });
      
      const serviceRevenue = normalizedCheckins.reduce((s, c) => s + (c.price || 0), 0);
      const totalTips = normalizedCheckins.reduce((s, c) => s + (c.tip || 0), 0);
      
      return {
        version: 1,
        date: obj.date || dateISO,
        location: obj.location_name || location,
        checkins: normalizedCheckins,
        totals: {
          serviceRevenue: Number(serviceRevenue.toFixed(2)),
          tips: Number(totalTips.toFixed(2)),
          grandTotal: Number((serviceRevenue + totalTips).toFixed(2))
        },
        totalRevenue: serviceRevenue,
        totalTips: totalTips,
        grandTotal: serviceRevenue + totalTips,
        cafe_sales: obj.cafe_sales || 0,
        retail_sales: obj.retail_sales || 0,
        daily_notes: obj.daily_notes || ''
      };
    }
    
    // Handle other legacy formats
    const rows = Array.isArray(obj.checkins) ? obj.checkins :
                Array.isArray(obj.patients) ? obj.patients :
                Array.isArray(obj.rows) ? obj.rows : [];

    const checkins = rows.map(r => ({
      patientName: r.patientName || r.patient_name || r.name || r.Patient || 'Unknown',
      practitioner: r.practitioner || r.practitioner_name || r.Practitioner || '',
      serviceName: r.serviceName || r.service || r.service_name || r.Service || '',
      category: r.category || '',
      duration_min: Number(r.duration_min || r.duration || 0) || null,
      quantity: Number(r.quantity || 1),
      price: Number(r.price || r.unit_price || r.amount || 0),
      tip: Number(r.tip || r.tips || 0),
      paymentMethod: r.paymentMethod || r.payment_method || r.paymentMethod || '',
      timeIn: r.timeIn || r.checkin_time || '',
      isNew: Boolean(r.isNew || r.new_patient || r.NEW || false)
    }));

    const serviceRevenue = checkins.reduce((s, c) => s + (c.price || 0), 0);
    const totalTips = checkins.reduce((s, c) => s + (c.tip || 0), 0);

    return {
      version: 1,
      date: obj.date || dateISO,
      location: obj.location || obj.location_name || location,
      checkins: checkins,
      totals: {
        serviceRevenue: Number(serviceRevenue.toFixed(2)),
        tips: Number(totalTips.toFixed(2)),
        grandTotal: Number((serviceRevenue + totalTips).toFixed(2))
      },
      // Legacy fields for backward compatibility
      totalRevenue: serviceRevenue,
      totalTips: totalTips,
      grandTotal: serviceRevenue + totalTips
    };
  }

  // Hook Daily Entry's load mechanism
  window.__loadDailyAccounting = function() {
    const params = new URLSearchParams(window.location.search);
    const dateISO = params.get('date') || easternISO();
    const location = params.get('location') || localStorage.getItem('selectedLocationName') || 'Birmingham';
    const key = `accounting_final_${dateISO}`;

    console.log('📊 Loading accounting data for:', dateISO, location);

    let raw = localStorage.getItem(key);
    
    // If no final key, try normalized key
    if (!raw) {
      const normalizedKey = `accounting_normalized_${dateISO}`;
      raw = localStorage.getItem(normalizedKey);
      if (raw) console.log('📊 Using normalized data instead of final data');
    }
    
    // If still no data, try export key and normalize on the fly
    if (!raw) {
      const exportKey = `accounting_export_${dateISO}`;
      const exportRaw = localStorage.getItem(exportKey);
      if (exportRaw) {
        console.log('📊 Found export data, normalizing on the fly...');
        try {
          const exportData = JSON.parse(exportRaw);
          const normalized = normalizeFinal(exportData, dateISO, location);
          raw = JSON.stringify(normalized);
        } catch (e) {
          console.error('Error normalizing export data:', e);
        }
      }
    }
    
    if (!raw) {
      // Grace period: try yesterday if before 7am ET
      const nowET = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
      if (nowET.getHours() < 7) {
        const yesterday = new Date(nowET);
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayKey = `accounting_final_${easternISO(yesterday)}`;
        raw = localStorage.getItem(yesterdayKey);
        if (raw) console.log('⏰ Found yesterday\'s data (early morning grace period)');
      }
    }

    let parsed = {};
    try { 
      parsed = raw ? JSON.parse(raw) : {}; 
    } catch(e) {
      console.error('Error parsing accounting data:', e);
    }

    // Normalize & stash globally
    const unified = normalizeFinal(parsed, dateISO, location);
    window.__ACCOUNTING_DAILY = unified;

    console.log('✅ Normalized data loaded:', unified);

    // Trigger any existing render functions
    if (typeof window.renderDailyAccounting === 'function') {
      window.renderDailyAccounting(unified);
    }
    if (typeof window.populateReport === 'function') {
      window.populateReport(unified);
    }
    if (typeof window.loadReportData === 'function') {
      window.loadReportData();
    }
  };

  // Fix function for manual intervention
  window.fixDailyEntryData = function() {
    const dateISO = easternISO();
    const exportKey = `accounting_export_${dateISO}`;
    const finalKey = `accounting_final_${dateISO}`;
    
    const exportData = localStorage.getItem(exportKey);
    if (!exportData) {
      alert('No export data found for today');
      return;
    }
    
    try {
      const parsed = JSON.parse(exportData);
      const location = parsed.location_name || 'Birmingham';
      
      // Create normalized format
      const normalized = {
        version: 1,
        date: dateISO,
        location: location,
        checkins: [],
        totals: { serviceRevenue: 0, tips: 0, grandTotal: 0 }
      };
      
      // Transform checkins
      if (parsed.checkins) {
        parsed.checkins.forEach(patient => {
          if (patient.services) {
            patient.services.forEach(service => {
              normalized.checkins.push({
                patientName: patient.name || 'Unknown',
                practitioner: service.practitioner || 'Unassigned',
                serviceName: service.name || '',
                category: service.name.toLowerCase().includes('massage') ? 'Massage' :
                         service.name.toLowerCase().includes('chiro') ? 'Chiropractic' : '',
                duration_min: service.name.match(/(\d+)\s*min/i) ? 
                  parseInt(service.name.match(/(\d+)\s*min/i)[1]) : null,
                quantity: 1,
                price: parseFloat(service.price || 0),
                tip: parseFloat(service.tip || 0),
                paymentMethod: patient.paymentMethod || 'Cash',
                timeIn: patient.timeIn || '',
                isNew: patient.newPatient === 'YES'
              });
            });
          }
        });
      }
      
      // Calculate totals
      const serviceRevenue = normalized.checkins.reduce((s, c) => s + c.price, 0);
      const totalTips = normalized.checkins.reduce((s, c) => s + c.tip, 0);
      
      normalized.totals = {
        serviceRevenue: Number(serviceRevenue.toFixed(2)),
        tips: Number(totalTips.toFixed(2)),
        grandTotal: Number((serviceRevenue + totalTips).toFixed(2))
      };
      
      // Save
      localStorage.setItem(finalKey, JSON.stringify(normalized));
      
      alert('Data fixed! Reloading...');
      window.location.reload();
      
    } catch (e) {
      alert('Error: ' + e.message);
    }
  };

  // Auto-run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      if (!window.__ACCOUNTING_DAILY) window.__loadDailyAccounting();
    });
  } else {
    if (!window.__ACCOUNTING_DAILY) window.__loadDailyAccounting();
  }

  console.log('✅ Daily Entry Normalizer Loaded');
})();