# BioSync PDF Analysis System Documentation

## Overview

The BioSync PDF analysis system is a complex, multi-layered system designed to analyze lab report PDFs using AI. The system implements multiple fallback strategies to ensure reliable PDF processing even when specific AI services are unavailable or overloaded.

## System Architecture

### Frontend Component

**File:** `js/biosync-ai-direct.js`

This file overrides the default async processing system with a direct processing approach that:
1. First attempts Vision analysis (`biosync-ai-vision`)
2. Falls back to Hybrid V3 (`biosync-ai-hybrid-v3`) if vision fails
3. Handles non-JSON responses gracefully
4. Provides fake job IDs to satisfy UI expectations

Key functions:
- `generateAIAnalysisDirect()` - Main entry point for PDF analysis
- `startAsyncAIGeneration()` - Redirects to direct processing
- `pollUntilDone()` - Skips polling for direct processing
- `pollAIStatus()` - Returns success for direct processing

### Backend Functions

#### Primary Analysis Functions

1. **`biosync-ai-vision.js`** (Primary)
   - Uses Claude 3.5 Sonnet's vision capabilities
   - Converts PDFs to base64 and sends as documents
   - Can read scanned PDFs that don't have extractable text
   - Returns formatted HTML with lab analysis
   - Handles rate limits and overload errors gracefully

2. **`biosync-ai-hybrid-v3.js`** (Main Fallback)
   - Implements a sophisticated fallback chain:
     a. Attempts text extraction from PDF
     b. If text > 100 chars, tries Claude with extracted text
     c. Falls back to OpenAI GPT-4o if Claude fails
     d. Generates enhanced basic report if all AI fails
   - Uses `pdf-parse` for text extraction
   - Includes timeout protection (20s for downloads)
   - Provides detailed error handling

3. **`biosync-ai-simple-pdf.js`**
   - Basic Claude-only implementation
   - Downloads PDFs from public URLs
   - Sends as base64 image to Claude
   - No fallback mechanisms

#### Supporting Functions

4. **`biosync-ai-process.js`**
   - Direct synchronous processor
   - Creates job records for tracking
   - Downloads PDFs and calls Claude directly
   - Updates job status on completion/error

5. **`biosync-ai-run-background-background.js`**
   - Background processor with dual approach:
     - First tries text extraction (fast path)
     - Falls back to vision analysis
   - Can process multiple PDFs per report
   - Uses job queue system

6. **Other Functions**
   - `biosync-ai-openai-pdf.js` - OpenAI-specific implementation
   - `biosync-ai-analyze-pdf.js` - PDF analysis variant
   - `biosync-ai-status.js` - Job status checking
   - `biosync-ai-worker-background.js` - Worker pattern implementation

### Database Schema

Key tables:
- `biosync_reports` - Main reports table
  - `clinical_analysis` - Stores generated HTML analysis
  - `clinical_analysis_generated_at` - Timestamp
  - `clinical_analysis_by` - Engine used (e.g., "AI (Claude Vision)")
  - `report_status` - Status tracking
  
- `biosync_uploaded_files` - File storage
  - `file_url` - Public URL to PDF
  - `file_path` - Storage path
  - `mime_type` - File type detection
  - `report_id` - Links to reports

- `biosync_ai_jobs` - Job tracking (for async processing)
  - `status` - running/done/error
  - `error_detail` - Error messages
  - `documents_analyzed` - Count of processed files

### Processing Flow

1. **User initiates analysis** (via frontend)
   ```javascript
   generateAIAnalysisDirect(reportId)
   ```

2. **Vision Analysis Attempt**
   - Fetch report and files from Supabase
   - Find PDF file
   - Download PDF and convert to base64
   - Send to Claude Vision API
   - If successful, update report and return

3. **Fallback to Hybrid V3** (if vision fails)
   - Download PDF with timeout protection
   - Extract text using pdf-parse
   - If text extraction successful:
     - Try Claude with text
     - If Claude fails (rate limit/overload), try OpenAI
   - If no text extracted or all AI fails:
     - Generate enhanced basic report

4. **Response Handling**
   - Update `biosync_reports` with generated HTML
   - Set appropriate status and metadata
   - Return success/failure to frontend

### Error Handling

The system handles multiple error scenarios:

1. **Rate Limiting**
   - Claude: 429 status - "Too many requests"
   - OpenAI: Caught and fallback triggered

2. **Service Overload**
   - Claude: 529 status - "Service temporarily unavailable"
   - Automatic fallback to next engine

3. **Network Issues**
   - Timeout protection (20s for PDF downloads)
   - Graceful degradation to basic reports

4. **PDF Issues**
   - Missing PDFs generate basic report
   - Corrupted PDFs caught during extraction
   - Scanned PDFs handled by vision API

### Configuration

**Netlify.toml Settings:**
```toml
# Extended timeout for PDF processing
[functions."biosync-ai-vision"]
  timeout = 26
  memory = 1024

[functions."biosync-ai-hybrid-v3"]
  timeout = 26
  memory = 1024
```

### Environment Variables Required

- `SUPABASE_URL` - Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` - Service role key
- `ANTHROPIC_API_KEY` - Claude API key
- `OPENAI_API_KEY` - OpenAI API key (for fallback)

### Key Features

1. **Multiple AI Engines**
   - Claude 3.5 Sonnet (primary)
   - OpenAI GPT-4o (fallback)
   - Basic report generation (final fallback)

2. **PDF Handling**
   - Text extraction for searchable PDFs
   - Vision analysis for scanned PDFs
   - Direct public URL access

3. **Resilience**
   - Automatic fallback chain
   - Graceful error handling
   - Always returns some analysis

4. **Performance**
   - Direct processing (no async delays)
   - Timeout protection
   - Efficient text extraction

### Current Working State

As of the latest implementation:
- Vision analysis is the primary method
- Hybrid V3 provides comprehensive fallback
- All functions return proper JSON responses
- Frontend handles all responses gracefully
- No dependency on async job processing

### Reversion Points

To revert to previous states:

1. **Async Processing**: Remove `biosync-ai-direct.js` from frontend
2. **Simple Implementation**: Use only `biosync-ai-simple-pdf.js`
3. **Remove Fallbacks**: Use vision-only or text-only approach

### Testing

Test scenarios to verify:
1. Searchable PDF with extractable text
2. Scanned PDF (image-only)
3. Claude API overloaded
4. OpenAI API fallback
5. No API keys configured
6. PDF download failures
7. Corrupted PDF files

### Recent Changes (from git log)

- `e63743c` - Implement BioSync hybrid AI with text extraction
- `631031a` - Add simple reliable analyzer for BioSync PDFs
- `b07861b` - Fix file upload - remove non-existent bucket_name column
- `9dbb87a` - Fix to handle missing bucket_name column
- `fcbc577` - Fix OpenAI to use text extraction
- `8e36961` - Fix to properly download and send PDF bytes
- `cb713f1` - Implement hybrid system with OpenAI fallback
- `daf0e3c` - Add simple PDF analysis endpoint