// Accounting Data Normalizer - Ensures Export Review and Daily Entry compatibility
(function () {
  // Safe ISO yyyy-mm-dd in Eastern time
  function easternISO(d = new Date()) {
    const s = new Date(d.toLocaleString('en-US', { timeZone: 'America/New_York' }));
    const y = s.getFullYear(), 
          m = String(s.getMonth() + 1).padStart(2, '0'), 
          day = String(s.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // Minimal normalizer -> shape Daily Entry can read
  function normalizeForDaily(exportData, dateISO, location) {
    // Handle Export Review's data structure
    const patients = exportData.checkins || [];
    
    const checkins = [];
    
    // Process each patient
    patients.forEach(patient => {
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
          
          checkins.push({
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
            serviceDate: dateISO,  // YYYY-MM-DD format for date range filters
            location: location     // location for location-based filters
          });
        });
      }
    });

    // Calculate totals
    const serviceRevenue = checkins.reduce((sum, c) => sum + (c.price || 0), 0);
    const totalTips = checkins.reduce((sum, c) => sum + (c.tip || 0), 0);

    return {
      version: 1,
      date: dateISO,
      location: location || exportData.location_name || 'Birmingham',
      checkins: checkins,
      totals: {
        serviceRevenue: Number(serviceRevenue.toFixed(2)),
        tips: Number(totalTips.toFixed(2)),
        grandTotal: Number((serviceRevenue + totalTips).toFixed(2))
      },
      // Keep some legacy fields for backward compatibility
      totalRevenue: serviceRevenue,
      totalTips: totalTips,
      grandTotal: serviceRevenue + totalTips,
      cafe_sales: exportData.cafe_sales || 0,
      retail_sales: exportData.retail_sales || 0,
      daily_notes: exportData.daily_notes || '',
      exportedBy: exportData.exported_by || localStorage.getItem('currentStaffName') || 'System',
      exportTime: new Date().toISOString()
    };
  }

  // Hook into the exportToAccounting function to normalize data
  window.addEventListener('DOMContentLoaded', function() {
    // Store original function if it exists
    const originalExportToAccounting = window.exportToAccounting;
    
    // Override exportToAccounting to add normalization
    window.exportToAccounting = async function() {
      console.log('🔧 Normalized Export Running...');
      
      try {
        // Call the original export function if it exists
        if (originalExportToAccounting) {
          await originalExportToAccounting.call(this);
        }
        
        // After export completes, also save normalized data
        const dateISO = easternISO();
        const exportKey = `accounting_export_${dateISO}`;
        const exportData = localStorage.getItem(exportKey);
        
        if (exportData) {
          let parsed;
          try { 
            parsed = JSON.parse(exportData); 
          } catch(e) { 
            console.error('Error parsing export data:', e);
            return;
          }

          // Get location from selected or export data
          const params = new URLSearchParams(window.location.search);
          const location = params.get('location') || 
                          localStorage.getItem('selectedLocationName') || 
                          parsed.location_name || 
                          'Birmingham';

          // Normalize the data for daily entry
          const finalPayload = normalizeForDaily(parsed, dateISO, location);

          // Also save normalized version
          const normalizedKey = `accounting_normalized_${dateISO}`;
          localStorage.setItem(normalizedKey, JSON.stringify(finalPayload));
          
          console.log('✅ Also saved normalized data:', finalPayload);
        }
        
      } catch (err) {
        console.error('Export normalization failed:', err);
      }
    };
  });
  
  // Also provide a manual normalizer function
  window.normalizeAccountingData = function() {
    const dateISO = easternISO();
    const exportKey = `accounting_export_${dateISO}`;
    const exportData = localStorage.getItem(exportKey);
    
    if (!exportData) {
      console.error('No export data found for today');
      return null;
    }
    
    try {
      const parsed = JSON.parse(exportData);
      const params = new URLSearchParams(window.location.search);
      const location = params.get('location') || 
                      localStorage.getItem('selectedLocationName') || 
                      parsed.location_name || 
                      'Birmingham';
      
      return normalizeForDaily(parsed, dateISO, location);
    } catch (e) {
      console.error('Error normalizing data:', e);
      return null;
    }
  };

  console.log('✅ Accounting Normalizer Loaded');
})();