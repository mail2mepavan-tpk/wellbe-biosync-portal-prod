# BeWell EMR Integration Plan

## Overview
This document outlines how to integrate the EMR system with the main Be Well website as a staff portal tab.

## Integration Steps

### Phase 1: Development (Current)
- ✅ Created separate EMR project structure
- ✅ Set up React + TypeScript frontend
- ✅ Created basic UI components and pages
- ✅ Set up Fastify API structure
- ✅ Created initial database schema

### Phase 2: Database Integration
1. Connect to existing Be Well Supabase instance
2. Run EMR schema migrations to add new tables
3. Create foreign key relationships to existing tables:
   - `emr_patients.patient_id` → `patients.id`
   - `emr_clinical_notes.provider_id` → `staff.id`
   - `emr_clinical_notes.encounter_id` → `appointments.id`

### Phase 3: Authentication Bridge
1. Use existing Be Well authentication system
2. Create authentication middleware that validates Be Well session tokens
3. Pass user context from main app to EMR iframe

### Phase 4: Staff Portal Integration
1. Add new tab to `/staff/secure-portal.html`:
   ```html
   <div class="tab-button" onclick="showTab('emr')">
       <i class="fas fa-notes-medical"></i> EMR
   </div>
   ```

2. Add EMR content section:
   ```html
   <div id="emr-content" class="tab-content">
       <iframe 
           src="https://emr.bewelllifestylecenters.com" 
           style="width: 100%; height: calc(100vh - 120px); border: none;">
       </iframe>
   </div>
   ```

3. Pass authentication token via postMessage:
   ```javascript
   const emrIframe = document.querySelector('#emr-content iframe');
   emrIframe.onload = () => {
       emrIframe.contentWindow.postMessage({
           type: 'AUTH_TOKEN',
           token: localStorage.getItem('supabase.auth.token')
       }, 'https://emr.bewelllifestylecenters.com');
   };
   ```

### Phase 5: Deployment
1. Deploy EMR to separate subdomain: `emr.bewelllifestylecenters.com`
2. Configure CORS to accept requests from main domain
3. Set up SSL certificate
4. Configure environment variables

## Security Considerations
- EMR runs on separate subdomain for isolation
- Authentication tokens validated on each request
- HIPAA compliance logging enabled
- Data encrypted in transit and at rest
- Role-based access control (RBAC)

## Future Enhancements
- Direct integration with appointment booking system
- Automated lab result imports
- E-prescribing integration
- Patient portal access to select EMR data
- Mobile app support