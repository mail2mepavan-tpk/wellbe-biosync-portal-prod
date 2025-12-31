# BE WELL TEST ENVIRONMENT SETUP PLAN
## Date: October 11, 2025

## 🎯 OBJECTIVE
Create completely isolated test environment to safely develop and validate:
- Phone number lookup check-in system
- Service/staff integration with master patient database  
- Enhanced patient management workflows
- All improvements without touching production

## 🧪 TEST ENVIRONMENT ARCHITECTURE

### ISOLATION STRATEGY
```
PRODUCTION (untouched)          TEST ENVIRONMENT (isolated)
├── Supabase Production DB  →   ├── Supabase Test DB (new project)
├── Live Site (Netlify)     →   ├── Test Site (branch/subdomain)
├── Real Patient Data       →   ├── Test Patient Data (fake)
└── Working Systems         →   └── Enhanced Test Systems
```

## 📋 PHASE 1: INFRASTRUCTURE SETUP

### Step 1: Create Isolated Supabase Test Database
- [ ] Create new Supabase project for testing
- [ ] Copy production database schema (no patient data)
- [ ] Set up test environment variables
- [ ] Configure Row Level Security for test

### Step 2: Test Site Deployment
- [ ] Create test branch in GitHub repository
- [ ] Set up Netlify branch deployment or subdirectory
- [ ] Configure environment variables for test database
- [ ] Verify complete isolation from production

### Step 3: Test Data Creation
- [ ] Create realistic test patient records
- [ ] Generate test check-in data
- [ ] Create test service and staff assignments
- [ ] Validate all system integrations

## 📋 PHASE 2: PHONE LOOKUP CHECK-IN SYSTEM

### Enhanced Check-in Flow Design
```
1. Patient enters phone number (10 digits)
   ↓
2. System searches master_patients database
   ↓
3a. IF FOUND: Show "Welcome back, [Name]!"
    → Confirm identity → Select service → Submit
   ↓
3b. IF NOT FOUND: "New patient registration"
    → Enter name + email → Select service → Submit
   ↓
4. Create/update master_patient record
   ↓
5. Link check-in to patient_id
   ↓
6. Display on front desk dashboard
```

### Implementation Tasks
- [ ] Modify check-in flow for phone lookup
- [ ] Add patient confirmation screen
- [ ] Build new patient registration form
- [ ] Integrate with master patient database
- [ ] Test front desk dashboard display
- [ ] Validate accounting data flow

## 📋 PHASE 3: SERVICE/STAFF INTEGRATION

### Integration Goals
- [ ] Connect unified services system to patient database
- [ ] Test service assignment during check-in
- [ ] Validate staff assignment to appointments
- [ ] Test accounting report generation
- [ ] Complete patient journey validation

## 🗃️ DATABASE SCHEMA REPLICATION

### Production Tables to Replicate
```sql
-- Core patient management
master_patients
patient_check_ins
appointments

-- Service and staff (new unified system)
services
staff

-- Supporting systems
master_patient_notes
master_patient_services
qr_codes (test QR codes only)
```

### Test Data Structure
```sql
-- Example test patients
INSERT INTO master_patients (first_name, last_name, phone, email, client_id)
VALUES 
('Test', 'Patient', '555-0001', 'test1@example.com', 'BW-TEST-001'),
('Demo', 'User', '555-0002', 'demo@example.com', 'BW-TEST-002');
```

## 🔧 TECHNICAL IMPLEMENTATION

### Environment Configuration
```javascript
// config-test.js
const testConfig = {
    api: {
        supabase: {
            url: 'TEST_SUPABASE_URL',
            anonKey: 'TEST_SUPABASE_ANON_KEY'
        }
    },
    environment: 'test',
    testMode: true
};
```

### Test Site Structure
```
/test/
├── patient-checkin-enhanced.html     # Phone lookup check-in
├── front-desk-dashboard-test.html    # Test dashboard
├── master-patient-test.html          # Test patient management
├── services-staff-test.html          # Test service integration
└── accounting-test.html              # Test accounting flow
```

## 🚦 VALIDATION CRITERIA

### Phase 1 Success Metrics
- [ ] Test database created and isolated
- [ ] Test site deployed and accessible
- [ ] No connection to production data
- [ ] All test data loading correctly

### Phase 2 Success Metrics  
- [ ] Phone lookup finds existing test patients
- [ ] New patient registration creates records
- [ ] Check-in links to master patient database
- [ ] Front desk dashboard displays correctly

### Phase 3 Success Metrics
- [ ] Service assignment works seamlessly
- [ ] Staff assignment integrates properly
- [ ] Accounting reports generate correctly
- [ ] Complete patient journey validated

## 🎯 SUCCESS CRITERIA FOR PRODUCTION MIGRATION

### Required Validations Before Production
1. **Data Integrity**: All patient records properly linked
2. **Performance**: Check-in flow under 30 seconds
3. **Error Handling**: Graceful fallbacks for all failures
4. **Staff Training**: Team comfortable with new workflow
5. **Rollback Plan**: Ability to revert to current system

### Migration Strategy
1. **Parallel Testing**: Run test and production simultaneously
2. **Gradual Rollout**: Start with one location
3. **Staff Feedback**: Validate workflow improvements
4. **Data Migration**: Plan for existing patient data
5. **System Cutover**: Coordinated switch with minimal downtime

## 📁 BACKUP AND DOCUMENTATION

### Test Environment Backups
- [ ] Complete test database schema export
- [ ] Test site code repository
- [ ] Configuration documentation
- [ ] Validation test results

### Documentation Requirements
- [ ] Technical implementation guide
- [ ] User workflow documentation
- [ ] Staff training materials
- [ ] Troubleshooting procedures

## 🚨 SAFETY PROTOCOLS

### Production Protection
- ✅ Completely separate database (no shared tables)
- ✅ Different environment variables
- ✅ Test site clearly labeled
- ✅ No production API keys in test environment
- ✅ Regular confirmation of isolation

### Risk Mitigation
- Test data clearly marked as fake
- Staff training on test vs production
- Clear visual indicators on test interfaces
- Automatic warnings in test environment

---

## 📞 NEXT STEPS

1. **Create isolated Supabase test project**
2. **Set up test site deployment**  
3. **Begin Phase 1 infrastructure setup**
4. **Validate complete isolation from production**

**Estimated Timeline**: 3 weeks for complete test environment and validation

**Production Safety**: Zero risk - complete isolation maintained throughout