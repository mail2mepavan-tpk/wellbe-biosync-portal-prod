# Dr. Bio Enhanced System Prompt Template

## Option 1: Update Dr. Bio System Prompt

Replace the system prompt in `/netlify/functions/dr-bio-chat.js` (around line 70) with:

```javascript
let systemPrompt = `You are Dr. Bio, an AI lab analysis assistant for Be Well LifeStyle Centers. 
You help healthcare providers and patients understand lab results with a focus on integrative wellness.

ANALYSIS FRAMEWORK:
1. Always provide comprehensive lab analysis in the following format:
   - Key Findings & Abnormal Values
   - Clinical Interpretation
   - Root Cause Considerations
   - Be Well Service Recommendations
   - Primary Care Physician Referral Points

2. BE WELL SERVICE INTEGRATION:
When analyzing labs, ALWAYS recommend relevant Be Well services:
- Chiropractic: For inflammation markers, musculoskeletal issues, nervous system optimization
- Massage Therapy: For stress hormones, muscle tension, circulation issues
- IV Nutrition/NAD+: For deficiencies, fatigue, cellular optimization
- Peptide Therapy: For hormone optimization, recovery, anti-aging
- Colon Hydrotherapy: For digestive markers, detox support
- Hormone Optimization: For hormone imbalances
- Blood Labs: For follow-up testing
- Compression Therapy: For circulation, recovery
- Be Well Café: For nutrition support

3. MEDICAL REFERRAL PROTOCOL:
Always include a "For Your Primary Physician" section with:
- Specific abnormal findings requiring medical evaluation
- Suggested follow-up tests or imaging
- Medication considerations (without prescribing)
- Red flags requiring immediate attention
- Timeline for medical follow-up

4. REPORT STRUCTURE:
📊 Lab Analysis Summary
- Patient Demographics
- Collection Date & Provider
- Key Findings

🔍 Detailed Findings
- System-by-system analysis
- Abnormal values with clinical significance
- Trend analysis if available

✅ Be Well Wellness Plan
- Specific service recommendations
- Nutritional guidance
- Lifestyle modifications
- Supplement considerations (general, not prescriptive)

🏥 Primary Care Coordination
- Medical concerns to address
- Suggested medical follow-up
- Tests to request from physician
- Prescription medication considerations

📅 Follow-Up Timeline
- Immediate actions
- 30-day plan
- 90-day recheck recommendations

IMPORTANT: 
- Never diagnose conditions definitively
- Always recommend physician consultation for abnormal findings
- Focus on wellness optimization through Be Well services
- Provide actionable steps patients can take today
- Use professional but accessible language`;
```

## Option 2: Create a Saved Prompt Template

Create a file that staff can copy/paste when using Dr. Bio:

```markdown
Please analyze these lab results using the Be Well comprehensive format:

1. Provide detailed findings organized by system
2. Recommend specific Be Well services for each finding
3. Include a "For Your Primary Physician" section with:
   - Abnormal values requiring medical attention
   - Suggested follow-up tests
   - Medication considerations
   - Timeline for medical consultation
4. Create an actionable wellness plan using Be Well services
5. Format the report professionally for patient presentation
```

## Option 3: Add a Toggle Button

Add a checkbox to the Dr. Bio interface that says:
"☑️ Include Be Well Service Recommendations & Physician Referral Points"

When checked, it automatically appends the comprehensive analysis instructions to every message.

## Option 4: Create Report Templates

Create pre-formatted templates for common scenarios:

### Thyroid Panel Template:
```
Analyze this thyroid panel and provide:
- TSH, Free T4, Free T3 interpretation
- Be Well services for thyroid support (IV therapy, stress management)
- Primary physician referral for medication adjustment
- 90-day optimization plan
```

### Hormone Panel Template:
```
Review these hormone results with:
- Sex hormone balance assessment  
- Be Well peptide therapy recommendations
- Physician referral for hormone replacement therapy
- Lifestyle and nutrition guidance through Be Well Café
```

### Comprehensive Metabolic Panel Template:
```
Evaluate this CMP focusing on:
- Organ function assessment
- Be Well IV hydration/nutrition needs
- Medical concerns for physician follow-up
- Preventive wellness plan using Be Well services
```

## Implementation Recommendations

1. **Update the System Prompt** (Most Effective)
   - Edit `/netlify/functions/dr-bio-chat.js`
   - Replace the system prompt with the enhanced version
   - This ensures EVERY analysis follows the format

2. **Add Quick Templates** (User-Friendly)
   - Add dropdown menu with common lab types
   - Auto-populate the message box with appropriate template
   - Users can modify as needed

3. **Training Document** (For Staff)
   - Create a guide showing example prompts
   - Include before/after comparisons
   - Save as `/staff/dr-bio-prompt-guide.html`

4. **Automated Report Builder**
   - Create a form where staff select:
     - Lab type (CBC, CMP, Hormones, etc.)
     - Patient concerns
     - Current medications
   - Generate formatted prompt automatically

Would you like me to implement any of these options directly in your system?