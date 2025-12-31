# BioSync PDF Vision Analysis System

## Overview
The BioSync PDF Vision Analysis system enables AI-powered analysis of scanned lab PDFs using Claude's vision capabilities. This system was implemented on September 3, 2025, to handle cases where PDFs are scanned images rather than text-selectable documents.

## Architecture

### Primary Flow
1. **Vision Analysis** (`biosync-ai-vision.js`)
   - Uses Claude 3.5 Sonnet's vision API
   - Processes PDFs as base64-encoded documents
   - Extracts lab values from scanned images
   - Generates Be Well BioSync™ formatted reports

### Fallback Chain
1. **Hybrid V3** (`biosync-ai-hybrid-v3.js`)
   - Attempts text extraction first
   - Falls back to Claude text analysis
   - Then OpenAI if Claude is overloaded
   - Finally generates basic report if all fail

2. **Simple Analyzer** (`biosync-pdf-analyzer-simple.js`)
   - Basic acknowledgment of PDF receipt
   - No AI analysis

3. **Background Runner** (`biosync-ai-run-background-fixed.js`)
   - Original working implementation
   - Last resort fallback

## Implementation Details

### Key Functions
```javascript
// Always return JSON responses
const asJson = (status, obj) => ({
  statusCode: status,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(obj)
});

// Prevent timeouts with Netlify's 26s limit
const fetchWithTimeout = async (url, opts = {}, ms = 20000) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...opts, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
};
```

### Vision API Call
```javascript
const message = await anthropic.messages.create({
  model: 'claude-3-5-sonnet-20241022',
  max_tokens: 4000,
  temperature: 0,
  messages: [{
    role: 'user',
    content: [
      { type: 'text', text: prompt },
      {
        type: 'document',
        source: {
          type: 'base64',
          media_type: 'application/pdf',
          data: pdfBase64
        }
      }
    ]
  }]
});
```

## Report Format

### Be Well BioSync™ Structure
1. **Overall Summary** (1-2 paragraphs)
2. **Abnormal Findings** (High/Low tables)
3. **Other Notable Results** (if relevant)
4. **Recommended Next Steps**:
   - Diagnostics/Testing
   - Lifestyle/Nutrition
   - Be Well Services
   - Single next action
5. **Standard Disclaimer**

### HTML Template
- Professional medical office style
- No emojis or decorative elements
- Clean, minimal design
- Responsive layout
- Color scheme: #0f172a (text), #e2e8f0 (borders)

## Configuration

### Environment Variables Required
```
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-... (for fallback)
SUPABASE_URL=https://...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

### Netlify Configuration
```toml
[functions."biosync-ai-vision"]
  timeout = 26
  memory = 1024

[functions."biosync-ai-hybrid-v3"]
  timeout = 26
  memory = 1024
```

## Troubleshooting

### Common Issues
1. **502 Bad Gateway**
   - Check function logs in Netlify
   - Verify environment variables
   - Confirm function deployment

2. **PDF Not Reading**
   - Verify PDF exists in Supabase
   - Check file URL accessibility
   - Confirm Claude API key is valid

3. **No Analysis Generated**
   - Check fallback chain execution
   - Verify JSON response handling
   - Review error logs

### Testing Commands
```bash
# Check endpoint availability
curl https://bewelllifestylecenters.com/.netlify/functions/biosync-ai-vision

# Test with report ID
curl -X POST https://bewelllifestylecenters.com/.netlify/functions/biosync-ai-vision \
  -H "Content-Type: application/json" \
  -d '{"report_id": "YOUR_REPORT_ID"}'
```

## Maintenance Notes

### Do Not Modify
- Vision API implementation
- Error handling patterns
- JSON response format
- Fallback chain order

### Safe to Enhance
- Report formatting details
- Be Well service mappings
- Recommendation specificity
- Error message clarity

## Recovery Information
- Backup location: `/backups/biosync-working-20250103-*`
- Last working commit: `8f70c21`
- Documentation: `/ANTI-ALZHEIMERS-BIOSYNC-PDF-COMPLETE.md`