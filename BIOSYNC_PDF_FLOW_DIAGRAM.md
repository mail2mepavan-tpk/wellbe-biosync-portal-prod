# BioSync PDF Analysis Flow Diagram

## Visual Flow Chart

```
┌─────────────────────────────────────┐
│         User Clicks                 │
│    "Generate AI Analysis"           │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│    biosync-ai-direct.js             │
│  generateAIAnalysisDirect()         │
└────────────┬────────────────────────┘
             │
             ▼
┌─────────────────────────────────────┐
│   ATTEMPT 1: Vision Analysis        │
│   POST → biosync-ai-vision          │
└────────────┬────────────────────────┘
             │
             ├─── SUCCESS ──────┐
             │                  │
             ├─── FAILURE ──┐   │
             │              ▼   ▼
             ▼         ┌─────────────┐
┌─────────────────────┐│   Update    │
│   ATTEMPT 2:        ││   Report    │
│   Hybrid V3         │└─────────────┘
│   POST → biosync-   │
│   ai-hybrid-v3      │
└────────────┬────────┘
             │
             ▼
     ┌───────────────┐
     │  Download PDF │
     └───────┬───────┘
             │
             ▼
     ┌───────────────┐
     │ Extract Text  │
     │ (pdf-parse)   │
     └───────┬───────┘
             │
    ┌────────┴────────┐
    │                 │
    ▼                 ▼
TEXT > 100         NO TEXT
    │                 │
    ▼                 ▼
┌─────────┐    ┌──────────────┐
│ Claude  │    │ Basic Report │
│  API    │    └──────────────┘
└────┬────┘
     │
     ├─── SUCCESS ──┐
     │              │
     ├─── FAIL ──┐  │
     ▼           │  │
┌─────────┐      │  │
│ OpenAI  │      │  │
│  API    │      │  │
└────┬────┘      │  │
     │           │  │
     ├─── SUCCESS┤  │
     │           │  │
     ├─── FAIL ──┤  │
     ▼           ▼  ▼
┌──────────────────────┐
│  Enhanced Basic      │
│     Report           │
└──────────────────────┘
```

## API Response Flow

### Vision Analysis Response Types:

```javascript
// Success
{
  success: true,
  message: "PDF analyzed with Claude Vision",
  engine: "claude-vision",
  processingTime: 1234
}

// Rate Limited
{
  success: false,
  message: "Claude rate limit reached",
  engine: "none",
  error: "Too many requests - please try again later"
}

// Overloaded
{
  success: false,
  message: "Claude is overloaded",
  engine: "none",
  error: "Service temporarily unavailable"
}
```

### Hybrid V3 Response Types:

```javascript
// Claude Success
{
  success: true,
  message: "PDF analyzed with Claude AI",
  engine: "claude",
  processingTime: 2345
}

// OpenAI Fallback Success
{
  success: true,
  message: "PDF analyzed with OpenAI",
  engine: "openai",
  fallback: true,
  processingTime: 3456
}

// Basic Report (No PDF)
{
  success: true,
  engine: "basic",
  message: "No PDF found - basic report generated"
}

// Enhanced Basic (All AI Failed)
{
  success: true,
  message: "Enhanced basic analysis generated",
  engine: "basic",
  textLength: 5000,
  processingTime: 456
}
```

## Error Handling Decision Tree

```
ERROR OCCURS
     │
     ├── Network Error
     │   └── Return 500 with details
     │
     ├── No PDF Found
     │   └── Generate Basic Report
     │
     ├── PDF Download Failed
     │   └── Generate Basic Report
     │
     ├── Claude Rate Limited (429)
     │   └── Try OpenAI
     │
     ├── Claude Overloaded (529)
     │   └── Try OpenAI
     │
     ├── OpenAI Failed
     │   └── Generate Enhanced Basic
     │
     └── Unexpected Error
         └── Return 502 with stack trace
```

## Database Update Pattern

```sql
-- Successful Analysis Update
UPDATE biosync_reports SET
  clinical_analysis = '<generated HTML>',
  clinical_analysis_generated_at = NOW(),
  clinical_analysis_by = 'AI (Claude Vision)',
  report_status = 'generated'
WHERE id = 'report-id';

-- Engine Types Stored:
-- 'AI (Claude Vision)' - Vision analysis
-- 'AI (Claude 3.5 Sonnet)' - Text extraction
-- 'AI (OpenAI GPT-4o)' - OpenAI fallback
-- 'AI (Enhanced Basic)' - No AI available
-- 'AI (Basic)' - No PDF found
```

## File URL Construction

```javascript
// Priority order for PDF URLs:

// 1. Use file_url if it's a full URL
if (file.file_url?.startsWith('http')) {
  url = file.file_url;
}

// 2. Construct from Supabase storage
else {
  url = `${SUPABASE_URL}/storage/v1/object/public/biosync-uploads/${file.file_path}`;
}

// 3. URL encoding for safety
url = encodeURI(url);
```

## Timeout Protection

```
Request Timeline:
0s    - Start request
10s   - PDF download timeout (fetchWithTimeout)
20s   - General operation timeout
26s   - Netlify function timeout (hard limit)
```

## Frontend Integration Points

```javascript
// Entry points that trigger analysis:

// 1. Direct button click
onclick="generateAIAnalysisDirect(reportId)"

// 2. Async generation (redirected)
startAsyncAIGeneration(reportId)
  └── calls generateAIAnalysisDirect()

// 3. Status checking (bypassed)
pollAIStatus(jobId)
  └── returns fake success

// 4. Polling (skipped)
pollUntilDone(jobId, callback)
  └── immediately calls callback
```