# Unified Client ID System Documentation

## Overview
Be Well LifeStyle Centers uses a unified client identification system across all platforms (BioSync, Total Transformation, Check-in, and future systems). Every patient has ONE unique client ID that follows them everywhere.

## Client ID Format
- **Format**: `BWXXXXXXXX` (BW + 8 alphanumeric characters)
- **Example**: `BWA3F7K9M2`
- **Total Combinations**: 2.8 trillion (36^8)
- **Generation**: Cryptographically secure random generation
- **Uniqueness**: Guaranteed unique with collision detection

## System Architecture

### 1. Master Patient Database
- **Table**: `master_patients`
- **Primary ID**: `client_id` (BWXXXXXXXX format)
- **Legacy ID**: `patient_id` (BW-YYYY-XXXXX format, maintained for backward compatibility)
- **Source of Truth**: All patient information originates here

### 2. BioSync Integration
- **Links via**: `master_patient_id` (UUID reference)
- **Client ID**: Stored in `master_client_id` column
- **Auto-linking**: Triggers automatically link new BioSync patients to master records
- **Legacy**: Old BWB-YYYY-XXXXX format being phased out

### 3. Total Transformation Integration
- **Direct Integration**: Uses master patient database directly
- **No separate IDs**: References master patients via UUID
- **Client ID**: Inherited from master patient record

### 4. Check-in System
- **Auto-creation**: Creates master patient record on first check-in
- **Lookup**: Searches by phone first, then creates if not found
- **Client ID**: Generated automatically for new patients

## Patient Lookup Flow

### Universal Lookup Function
```sql
lookup_patient_unified(identifier) 
```
Searches by:
1. Email (exact match, case-insensitive)
2. Phone (digits only, strips formatting)
3. Client ID (BWXXXXXXXX format)
4. Legacy IDs (for backward compatibility)

### API Endpoint
```
POST /.netlify/functions/patient-lookup
{
  "identifier": "email@example.com" // or phone or client ID
}
```

## Implementation Details

### New Patient Flow
1. Patient fills out any form or checks in
2. System searches for existing record by email/phone
3. If not found, creates new master patient record
4. Generates unique client ID automatically
5. Links to appropriate system (BioSync, TT, etc.)

### Existing Patient Flow
1. Patient provides email or phone
2. System instantly finds their master record
3. Pre-fills all known information
4. Updates any new information provided
5. Maintains single source of truth

### Form Integration
- **TT Intake**: Uses `tt-intake-handler-enhanced.js`
- **BioSync**: Uses `biosync-intake-handler-unified.js`
- **Check-in**: Uses `checkin-master-integration.js`

## Database Schema

### Master Patients
```sql
master_patients
├── id (UUID) - Internal reference
├── client_id (TEXT) - BWXXXXXXXX format
├── patient_id (TEXT) - Legacy BW-YYYY-XXXXX
├── first_name, last_name, email, phone
└── [other patient fields]
```

### BioSync Linkage
```sql
biosync_patients
├── id (UUID)
├── master_patient_id (UUID) -> master_patients.id
├── master_client_id (TEXT) -> master_patients.client_id
└── patient_id (TEXT) - Legacy BWB format
```

### TT Linkage
```sql
tt_intakes
├── id (UUID)
├── patient_id (UUID) -> master_patients.id
└── [intake data]
```

## UI Display Standards

### Client ID Display
Use the `ClientIDDisplay` helper class:
```javascript
// Basic display
ClientIDDisplay.format(patient.client_id)

// Badge display
ClientIDDisplay.badge(patient)

// Full patient info
ClientIDDisplay.patientInfo(patient)
```

### Visual Standards
- **Color**: #6B46C1 (Be Well purple)
- **Font Weight**: 600 (semi-bold)
- **Size**: Normal (1em), Large (1.2em) for headers
- **Copyable**: Click to copy functionality

## Migration Status

### Completed
- ✅ Master patient database with new client_id column
- ✅ ID generation functions
- ✅ Universal lookup functions
- ✅ API endpoints for patient lookup
- ✅ Form integration (TT and BioSync)
- ✅ Check-in integration
- ✅ UI updates to display client IDs

### Pending
- ⏳ Run SQL migration to link all existing BioSync records
- ⏳ Update all report displays to show client ID
- ⏳ Add client ID to email notifications
- ⏳ Update mobile app to use client IDs

## Best Practices

### For Developers
1. Always use master patient lookup before creating new records
2. Never create duplicate patient records
3. Use the unified lookup function for all searches
4. Display client ID prominently in all interfaces
5. Include client ID in all logging and audit trails

### For Staff
1. Search by email or phone - system finds the client ID
2. Client ID is permanent and follows patient everywhere
3. Can copy client ID by clicking on it
4. Legacy IDs still work but client ID is preferred

## Troubleshooting

### Duplicate Patients
If duplicate patients are found:
1. Identify the master record (has client_id)
2. Merge data into master record
3. Update all references to point to master
4. Mark duplicate as inactive

### Missing Client IDs
For patients without client IDs:
1. Run: `SELECT * FROM master_patients WHERE client_id IS NULL`
2. Execute client ID generation for each
3. Update related systems with new ID

### Lookup Failures
If patient lookup fails:
1. Check email/phone formatting
2. Verify master_patients record exists
3. Check for typos or data entry errors
4. Use client ID directly if known

## Security Considerations
- Client IDs are not sequential (prevents guessing)
- IDs contain no patient information
- Safe to display in URLs and logs
- Cannot be reverse-engineered

## Future Enhancements
1. QR codes containing client ID
2. Patient cards with printed client ID
3. SMS lookup by texting client ID
4. Voice assistant integration