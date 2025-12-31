# QR Code System Technical Guide
**Version**: 3.9.8  
**Last Updated**: August 30, 2025  
**System**: Be Well LifeStyle Centers

## Overview
The QR Code system has been completely overhauled to use cloud database storage instead of browser localStorage. This enables cross-device synchronization and better data management.

## Architecture

### Database Schema
```sql
CREATE TABLE qr_codes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    type VARCHAR(50) NOT NULL,          -- 'vcard', 'url', 'employee'
    owner_type VARCHAR(20) NOT NULL,    -- 'staff' or 'patient'
    owner_id VARCHAR(255),              -- staff username or patient ID
    title VARCHAR(255),
    name VARCHAR(255),
    data JSONB,                         -- All form data
    vcard_text TEXT,                    -- vCard string
    url TEXT,                           -- For URL QR codes
    employee_name VARCHAR(255),
    image_data TEXT,                    -- Base64 encoded image
    created_by VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);
```

### API Endpoint
`/.netlify/functions/qr-codes-handler`

**Methods**:
- `GET` - Retrieve QR codes (filters: owner_type, owner_id, type)
- `POST` - Create new QR code
- `PUT` - Update existing QR code
- `DELETE` - Soft delete QR code

## Components

### 1. QR Code Generator (`/staff/qr-code-generator.html`)
- Generates QR codes for URLs and vCards
- Saves directly to database (no localStorage)
- Supports both staff and patient QR codes
- Pre-fills data from URL parameters

### 2. Staff Management (`/staff/manage-staff-unified.html`)
- Shows QR codes for each staff member
- Loads from database only
- Generate button pre-fills staff data
- Downloads QR code images

### 3. Master Patient Database (`/staff/master-patient-database.html`)
- Shows QR codes for patients
- "Generate Patient QR Code" button
- Links to patient IDs
- For signature circle & gift card program

### 4. QR Library Diagnostic (`/staff/qr-library-diagnostic.html`)
- Views all QR codes in database
- Shows statistics and metadata
- Delete functionality
- Export capabilities

## Usage

### Creating Staff QR Code
```javascript
const qrData = {
    type: 'vcard',
    owner_type: 'staff',
    owner_id: 'username',
    name: 'John Doe',
    data: {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@bewelllifestylecenters.com',
        mobile: '248-555-0123',
        company: 'Be Well LifeStyle Centers',
        jobTitle: 'Chiropractor'
    },
    vcard_text: 'BEGIN:VCARD...',
    image_data: 'data:image/png;base64,...'
};
```

### Creating Patient QR Code
```javascript
const qrData = {
    type: 'vcard',
    owner_type: 'patient',
    owner_id: 'BWKO6RY470',  // Patient ID
    name: 'Jane Smith',
    data: {
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane@email.com',
        mobile: '248-555-0456',
        company: 'Be Well LifeStyle Centers',
        jobTitle: 'Signature Circle Member'
    },
    vcard_text: 'BEGIN:VCARD...',
    image_data: 'data:image/png;base64,...'
};
```

## Troubleshooting

### QR Code Not Displaying
1. **Check image data length**: Should be 10,000+ characters
2. **Verify base64 format**: Must start with `data:image/png;base64,`
3. **Use fix tool**: `/fix-silvio-qr.html` to regenerate

### Database Connection Issues
1. Check Supabase configuration in `config.js`
2. Verify Netlify function deployment
3. Check browser console for CORS errors

### Truncated QR Codes
- Original migration had truncated images
- Use fix tool to regenerate
- Ensure complete base64 string when saving

## Migration from localStorage
1. Use `/staff/migrate-qr-codes.html` tool
2. Migrates QR codes to database
3. Optionally clears localStorage
4. Handles duplicate detection

## Security
- Row Level Security (RLS) disabled for simplicity
- Authentication via localStorage user credentials
- Soft delete preserves data integrity
- No sensitive data in QR codes

## Best Practices
1. Always save complete base64 images
2. Link QR codes to owner IDs
3. Use appropriate owner_type
4. Include metadata in data field
5. Test QR codes after generation

## Future Enhancements
- Bulk QR code generation
- QR code analytics
- Custom QR code designs
- Integration with member cards
- Automated patient welcome QR codes