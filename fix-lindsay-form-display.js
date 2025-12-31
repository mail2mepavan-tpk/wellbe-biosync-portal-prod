// This script adds extensive debugging and field mapping to fix Lindsay Kurz's form display issue

// Add this to the renderMassageIntake function in view-patient-form.html
const enhancedRenderMassageIntake = function(data, files) {
    // Extensive debug logging
    console.log('=== MASSAGE FORM DEBUG ===');
    console.log('Raw data received:', data);
    console.log('Data keys:', Object.keys(data));
    console.log('Data values:', Object.entries(data));
    
    // Check if data is nested
    if (data.form_data) {
        console.log('Data appears to be nested in form_data');
        data = data.form_data;
    }
    
    // Check for various field name patterns
    const fieldMappings = {
        firstName: [
            'first_name', 'firstName', 'First_Name', 'FirstName', 
            'firstname', 'fname', 'First Name', 'patient_first_name'
        ],
        lastName: [
            'last_name', 'lastName', 'Last_Name', 'LastName', 
            'lastname', 'lname', 'Last Name', 'patient_last_name'
        ],
        phone: [
            'mobile_phone', 'phone', 'Phone', 'Mobile_Phone', 
            'Mobile Phone', 'cell_phone', 'cellphone', 'contact_phone',
            'patient_phone', 'primary_phone'
        ],
        email: [
            'email', 'Email', 'EMAIL', 'patient_email', 'contact_email'
        ],
        dob: [
            'date_of_birth', 'dob', 'Date_of_Birth', 'DOB', 
            'Date of Birth', 'birth_date', 'birthdate'
        ],
        preferredLocation: [
            'preferred_location', 'preferred_clinic', 'preferred_clinic_location',
            'Preferred_Location', 'clinic_location', 'location', 'clinic'
        ],
        firstVisit: [
            'first_visit', 'First_Visit', 'is_first_visit', 'new_patient',
            'First Visit', 'initial_visit'
        ]
    };
    
    // Helper function to find field value
    const findFieldValue = (fieldVariants) => {
        for (const variant of fieldVariants) {
            if (data[variant] !== undefined && data[variant] !== null && data[variant] !== '') {
                console.log(`Found value for ${fieldVariants[0]} using key: ${variant} = ${data[variant]}`);
                return data[variant];
            }
        }
        console.log(`No value found for ${fieldVariants[0]}`);
        return '';
    };
    
    // Extract all fields with extensive fallbacks
    const fields = {
        firstName: findFieldValue(fieldMappings.firstName),
        lastName: findFieldValue(fieldMappings.lastName),
        phone: findFieldValue(fieldMappings.phone),
        email: findFieldValue(fieldMappings.email),
        dob: findFieldValue(fieldMappings.dob),
        preferredLocation: findFieldValue(fieldMappings.preferredLocation),
        firstVisit: findFieldValue(fieldMappings.firstVisit)
    };
    
    console.log('Extracted fields:', fields);
    
    // Check if we have any data at all
    const hasAnyData = Object.values(fields).some(value => value !== '');
    if (!hasAnyData) {
        console.error('WARNING: No recognizable data found in form submission!');
        console.log('Full data dump:', JSON.stringify(data, null, 2));
    }
    
    // Return diagnostic info
    return {
        fields,
        hasData: hasAnyData,
        rawData: data,
        dataKeys: Object.keys(data)
    };
};

// Instructions to implement:
// 1. Copy the field mapping logic into the renderMassageIntake function
// 2. Add console.log statements to debug the actual data structure
// 3. Check if data is nested (e.g., data.form_data)
// 4. Use the findFieldValue helper to try multiple field name variations

// Quick fix to add to view-patient-form.html:
/*
Replace the beginning of renderMassageIntake with:

function renderMassageIntake(data, files) {
    // CRITICAL DEBUG - Remove after fixing
    console.error('MASSAGE FORM DATA STRUCTURE:', data);
    console.error('DATA KEYS:', Object.keys(data));
    
    // Check if data is double-nested
    if (data.form_data) {
        console.error('DATA WAS NESTED - UNWRAPPING');
        data = data.form_data;
    }
    
    // Try to find first_name in various ways
    const firstName = data.first_name || data.firstName || data['First Name'] || 
                     data.patient_first_name || data.fname || 
                     (data.name ? data.name.split(' ')[0] : '') || '';
                     
    const lastName = data.last_name || data.lastName || data['Last Name'] || 
                    data.patient_last_name || data.lname || 
                    (data.name ? data.name.split(' ')[1] : '') || '';
    
    // Log what we found
    console.error('FOUND FIRST NAME:', firstName);
    console.error('FOUND LAST NAME:', lastName);
    
    // ... rest of the function
}
*/