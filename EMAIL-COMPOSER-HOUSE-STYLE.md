# Dr. Bio Email Composer - House Style Guide

## Overview
The email composer system now includes a robust parser and dual-format template system that maintains consistency across all patient communications while allowing flexibility in content generation.

## House Style Rules

### 1. **No Emojis by Default**
- All emails are professional and clinical in tone
- Emojis are OFF unless explicitly requested

### 2. **Date Format**
- Always use: `MMMM D, YYYY` (e.g., September 12, 2025)
- Never use abbreviated formats like 9/12/2025

### 3. **Section Order**
1. Greeting
2. Key Findings
3. Also looking good (optional)
4. Dr. Bio's Recommendations
   - Immediate Actions
   - Lifestyle Modifications
   - Supplement Protocol
5. Recommended Be Well Services (optional)
6. Recheck
7. Footer with disclaimer

### 4. **Phone Numbers**
- Plain text: `248-792-6570`
- HTML: `<a href="tel:12487926570">248-792-6570</a>`

### 5. **Dual Format Requirement**
- Every email MUST have both HTML and plain text versions
- Both generated from the same normalized payload

## Parser System

### Input Formats
The parser accepts:
1. **Plain text** with section headers
2. **Semi-structured text** from Dr. Bio analysis
3. **Raw findings** for direct payload building

### Parsing Rules

#### Key Findings
- Pattern: `Label — note` → `{label, note}`
- Pattern: `Label: value — note` → `{label, value, note}`
- Default: Line becomes `{label: line}`

#### Lifestyle Modifications
Smart categorization based on content:
- Contains "sleep" → `plan.sleep`
- Contains movement keywords → `plan.movement[]`
- Otherwise → `plan.nutrition[]`

#### Services
- Pattern: `Name: description` → `{name, desc}`
- Schedule line captures phone number

### Section Headers (case-insensitive)
- Key Findings
- Also looking good
- Dr. Bio's Recommendations
- Immediate Actions
- Lifestyle Modifications
- Supplement Protocol
- Recommended Be Well Services
- Recheck
- Schedule

## Normalized Payload Structure

```javascript
{
  patient: {
    first_name: string,
    last_name: string,
    email: string
  },
  lab: {
    date: ISO string,
    collected_at_pretty: string, // Formatted date
    vendor: string,
    type: string
  },
  summary: {
    attention_markers: [
      { label: string, value?: string, note?: string }
    ],
    good_markers: string[]
  },
  plan: {
    immediate: string[],
    movement: string[],
    nutrition: string[],
    sleep: string | null,
    supplements: string[]
  },
  services: [
    { name: string, desc: string }
  ],
  recheck: string[],
  meta: {
    phone: string,
    phoneLink: string // tel: format
  },
  generated_at: string, // Formatted date
  currentYear: number
}
```

## Template System

### Plain Text Template
- Clinical, concise format
- No HTML tags or formatting
- Suitable for email clients that don't support HTML
- Used as fallback and for mailto: links

### HTML Template
- Email-safe table-based layout
- Inline CSS for maximum compatibility
- Print-friendly with @media print rules
- Responsive design for mobile viewing

## Integration Points

### 1. Email Composer (`email-composer-simple.html`)
- Toggle between HTML and plain text views
- Parse plain text edits back to payload
- Generate both formats for sending

### 2. Netlify Functions
- `generate-patient-email.js` can return merge_payload
- Email sending includes both HTML and text versions

### 3. Database Storage
- `patient_communications` table stores both formats
- `body_html` and `body_text` fields
- Audit trail in `comm_audit` table

## Testing

### Test Page: `/test-email-parser.html`
- Input plain text and see parsed payload
- Verify counts match expected values
- Preview both HTML and plain text outputs
- Test date formatting

### Expected Results (Sample Text)
- 3 attention markers
- 2 good markers  
- 3 immediate actions
- 1 movement item
- 1 nutrition item
- 1 sleep recommendation
- 3 supplements
- 3 services
- 4 recheck items

## Usage Examples

### 1. Parse Plain Text
```javascript
import { parseToPayload, generatePlainText } from './modules/patient-comm/email-parser.js';

const payload = parseToPayload(plainText, {
  patient: { first_name: 'Nicholas' },
  lab: { date: '2025-09-11' }
});
```

### 2. Generate Emails
```javascript
import { generateHTMLEmail, generateSubject } from './modules/patient-comm/email-templates.js';

const subject = generateSubject(payload);
const htmlEmail = generateHTMLEmail(payload);
const plainEmail = generatePlainText(payload);
```

### 3. Toggle Views
Staff can switch between HTML and plain text views in the composer. Edits in plain text are parsed back to update the HTML version.

## Non-Breaking Implementation

This system is designed to:
- Work alongside existing email templates
- Use the same database tables
- Respect feature flags
- Maintain backward compatibility
- Not affect any other systems

The parser and templates are modular and can be adopted gradually without disrupting current workflows.