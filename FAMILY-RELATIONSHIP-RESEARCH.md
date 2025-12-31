# Family Relationship Management Research - Be Well LifeStyle Centers

## Executive Summary
This document outlines research and recommendations for implementing a family relationship management system in the Be Well master patient database. This would enable linking family members together for coordinated care, appropriate communication preferences, and HIPAA-compliant information sharing.

## User Requirements (from Silvio)
- Add family/household grouping to link patients who are related
- Handle parent-child relationships where texts about children's appointments should go to parents
- Support disabled/dependent patients with designated guardians or power of attorney
- Include relationship types (spouse, child, parent, guardian, etc.)
- Ensure HIPAA compliance for family communications

## Current System Analysis

### Existing Database Structure
The master_patients table currently contains:
- Basic patient info (name, phone, email, address)
- Patient type and status fields
- Marketing/communication preferences (email_opt_in, sms_opt_in)
- NO family relationship fields
- NO emergency contact fields in production (only in test schema)

### Related Tables
- master_patient_notes - Could store family relationship notes
- master_patient_communications - Tracks all patient communications
- master_patient_tags - Could be used for basic family grouping

## HIPAA Compliance Considerations

### Key HIPAA Rules for Family Access (45 CFR 164.510(b))
1. **With Patient Consent**: Patients can designate family members to receive their health information
2. **Personal Representatives**: Legal guardians, POA holders have same rights as patient
3. **Without Formal Authorization**: Providers can share with family when:
   - Patient is present and doesn't object
   - Using professional judgment in patient's best interest
   - Emergency situations

### Required Documentation
- Written consent for routine family communications
- Personal representative documentation (guardianship, POA)
- Audit trail of all family member access/communications

## Proposed Implementation Design

### Option 1: Direct Fields on master_patients Table
Add fields directly to the master_patients table:
```sql
-- Family relationship fields
family_group_id TEXT,  -- Shared ID for family members
is_primary_contact BOOLEAN DEFAULT true,  -- Primary family contact
preferred_contact_for_minors UUID,  -- Parent/guardian for minor communications
relationship_to_primary TEXT,  -- spouse, child, parent, etc.
requires_guardian_consent BOOLEAN DEFAULT false,
guardian_name TEXT,
guardian_phone TEXT,
guardian_relationship TEXT,  -- parent, legal guardian, POA
```

**Pros**: Simple, fast queries, easy to implement
**Cons**: Limited to single guardian, less flexible

### Option 2: Separate Family Relationships Table (Recommended)
Create a dedicated table for family relationships:
```sql
CREATE TABLE master_patient_relationships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID REFERENCES master_patients(id),
    related_patient_id UUID REFERENCES master_patients(id),
    relationship_type TEXT NOT NULL,  -- parent, child, spouse, sibling, guardian, POA
    is_primary_contact BOOLEAN DEFAULT false,
    is_emergency_contact BOOLEAN DEFAULT false,
    can_receive_communications BOOLEAN DEFAULT false,
    can_make_decisions BOOLEAN DEFAULT false,
    relationship_start_date DATE DEFAULT CURRENT_DATE,
    relationship_end_date DATE,
    legal_documentation_on_file BOOLEAN DEFAULT false,
    documentation_type TEXT,  -- guardianship, POA, custody agreement
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    created_by TEXT,
    updated_at TIMESTAMP DEFAULT NOW(),
    updated_by TEXT
);

-- Family groups table
CREATE TABLE master_patient_family_groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    family_group_id TEXT UNIQUE NOT NULL,  -- BWF-YYYY-XXXXX format
    family_name TEXT,
    primary_household_id UUID REFERENCES master_patients(id),
    household_phone TEXT,
    household_email TEXT,
    household_address TEXT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);
```

**Pros**: Flexible, handles complex relationships, proper normalization
**Cons**: More complex queries, requires join operations

### Option 3: Hybrid Approach
Combine both approaches:
- Add emergency_contact fields to master_patients for quick access
- Use relationships table for complex family structures
- Add family_group_id to master_patients for grouping

## UI/UX Considerations

### Master Patient Database Interface Updates
1. **New "Family" Section** in patient details:
   - Show all family relationships
   - Add/remove family members
   - Set communication preferences
   - Upload legal documents

2. **Family View Mode**:
   - View entire family group together
   - See shared appointments/services
   - Bulk communications to family

3. **Communication Preferences**:
   - Checkbox: "Send child's appointments to parent"
   - Dropdown: "Preferred contact for this patient"
   - Warning when texting minors directly

### Visual Indicators
- Family icon next to patient names
- Color coding for family groups
- Badge showing number of family members
- Alert icon for special communication requirements

## Communication Logic

### Text Message Routing
```javascript
function getMessageRecipient(patient) {
    // Check if patient is a minor
    if (patient.age < 18 || patient.requires_guardian_consent) {
        // Find parent/guardian relationship
        const guardian = findGuardianRelationship(patient.id);
        if (guardian) {
            return guardian.phone;
        }
    }
    
    // Check if patient has designated another for communications
    if (patient.preferred_contact_id) {
        const preferred = getPatient(patient.preferred_contact_id);
        return preferred.phone;
    }
    
    // Default to patient's own phone
    return patient.phone;
}
```

## Implementation Phases

### Phase 1: Basic Family Grouping (2-3 days)
- Add family_group_id to master_patients
- Create simple family grouping UI
- Allow manual linking of family members

### Phase 2: Relationship Management (3-5 days)
- Create relationships table
- Build relationship management UI
- Add relationship types and permissions

### Phase 3: Communication Integration (2-3 days)
- Update communication systems to check relationships
- Add routing logic for minors/dependents
- Create audit trail for family communications

### Phase 4: Advanced Features (Optional)
- Household billing statements
- Family appointment scheduling
- Shared medical history views
- Insurance subscriber tracking

## Security & Privacy

### Access Control
- Staff can view/edit family relationships
- Audit log all relationship changes
- Require manager approval for POA/guardian changes

### Data Protection
- Encrypt relationship data
- Regular audits of family access
- Clear consent tracking

## Risks & Mitigation

### Risk: Incorrect Communication Routing
**Mitigation**: 
- Confirmation prompts when setting up relationships
- Test mode for verifying routing
- Audit trail of all communications

### Risk: Privacy Violations
**Mitigation**:
- Clear consent forms
- Staff training on family communications
- Regular HIPAA compliance audits

## Recommendation

Implement **Option 2** (Separate Relationships Table) with a phased approach:
1. Start with basic family grouping
2. Add relationship types and permissions
3. Integrate with communication systems
4. Monitor and refine based on usage

This provides maximum flexibility while maintaining HIPAA compliance and supporting complex family structures common in healthcare settings.

## Next Steps
1. Review this research with stakeholders
2. Get approval on approach
3. Create detailed technical specifications
4. Build database migrations
5. Develop UI components
6. Test with sample data
7. Train staff on new features
8. Deploy with monitoring