/**
 * File: generate-biosync-report.js
 * Version: v3.5.9
 * Date: 2025-08-04
 * Changes: Added encoding fixes, data validation, and better formatting rules
 * Previous Backup: netlify/functions/generate-biosync-report.js.backup-20250803-175626
 * Current Backup: netlify/functions/generate-biosync-report.js.backup-20250804
 */

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const { schema, submission } = JSON.parse(event.body);

    // Check if we have minimal data (test submission)
    const hasMinimalData = !submission.health_goals || 
                          !submission.health_conditions || 
                          !submission.primary_concerns ||
                          (submission.health_goals && submission.health_goals.length < 10);

    // Build the prompt for Claude
    const prompt = `🔹 Master Instruction for Claude

Instruction for AI-Generated BioSync Report

When the practitioner clicks "Generate AI Report" in the BioSync system, always produce the report in the following format. Do not change the order, style, or headings. Do not add emojis or casual wording. Only insert patient-specific information from the submitted form and AI recommendations. Blend the patient's intake answers, AI-generated insights, and space for practitioner notes into this one cohesive report.

${hasMinimalData ? `
IMPORTANT: This appears to be a test submission or incomplete form with minimal data.
Generate a brief, professional response acknowledging the limited information and 
encouraging the patient to complete the full assessment for personalized recommendations.
` : ''}

PATIENT INFORMATION:
${JSON.stringify(submission, null, 2)}

Final Report Format:
1. Header
   • Title: Be Well BioSync™ Initial Insight Summary
   • Patient name, DOB, referral source, submission date
   • Motivation level, preferences, scheduling preferences

2. Client Snapshot
   • Pull directly from form: demographics, contact info, location, program preference, obstacles, medications, supplements, pain level, prior treatments, goals, concerns.
   • Uploaded Documents: List any uploaded files (driver's license, insurance card, blood work) if present in the data. Show as "Document Type: Uploaded ✓" or "Not uploaded" if missing.

3. Clinical Focus — Summary
   • Brief interpretation of intake (AI-generated).
   • Highlight main health concerns, obstacles, and possible clinical considerations.

4. Recommended Blood / Urine Labs (Access Medical Labs)
   • Use panel names exactly as they appear on the Access Medical Labs requisition form.
   • Always explain "Why This Matters" in plain language.
   • Keep cost-efficiency in mind — consolidate panels where possible.

5. Service Recommendations (Initial)
   • Suggest relevant Be Well services only (chiropractic, massage, IV therapy, colon hydrotherapy, cupping, dry needling, compression therapy, vitamin injections, peptide consult, café options).
   • Phrase as "recommendations" or "consider," never as prescriptions.

6. Nutrition & Lifestyle Guidance (Foundational)
   • Simple, practical guidance based on intake (e.g., sleep hygiene, hydration, diet type, stress management).

7. Suggested Next Steps
   • List of 4–6 bullet or numbered action items, in priority order.
   • Always start with labs → review → targeted support.

8. Practitioner Notes
   • Provide an editable notes section (text box or contenteditable area).

9. Follow-Up Checklist
   • Table with checkboxes for tasks (labs, scheduling, handouts, follow-up appointments).

10. Disclosure / Disclaimer
    • Must include the standard disclaimer:
"This document provides educational recommendations and is not a medical diagnosis or treatment plan. Final clinical decisions, including any therapies or prescriptions, are made after appropriate diagnostics and practitioner review."

Formatting Rules:
• Always output in the professional HTML template provided.
• Always include a summary of the patient's form answers under "Client Snapshot."
• Integrate practitioner notes seamlessly into the same report.
• Maintain clean, clinic-style layout: bordered cards, tables for labs and checklist, no emojis, no casual language.
• Use HTML entities for special characters:
  - Use &trade; for trademark symbol (™)
  - Use &eacute; for é in "Café"
  - Use &rsquo; for apostrophes (')
  - Use &mdash; for em dashes (—)

Do not change system flow. Only generate the report in this format.

Format as clean HTML using only basic tags (h1, h2, h3, p, ul, li, strong, em, table, tr, td, th, div).
Output only the HTML content for the report body.`;

    // Call Claude API (using the Messages API for Claude 3)
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: 4000,
        messages: [{
          role: 'user',
          content: prompt
        }]
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Claude API error details:', {
        status: response.status,
        statusText: response.statusText,
        error: errorText,
        hasApiKey: !!process.env.ANTHROPIC_API_KEY
      });
      throw new Error(`Claude API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    let reportContent = data.content[0].text;

    // Fix any encoding issues that might have slipped through
    reportContent = reportContent
      .replace(/â¢/g, '&trade;')
      .replace(/Ã©/g, '&eacute;') 
      .replace(/â€™/g, '&rsquo;')
      .replace(/â€"/g, '&mdash;')
      .replace(/â€œ/g, '&ldquo;')
      .replace(/â€/g, '&rdquo;')
      .replace(/Cafe\b/g, 'Caf&eacute;')
      .replace(/Café/g, 'Caf&eacute;');

    // Create full HTML report with Be Well styling
    const fullReport = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>BioSync Report - ${submission.first_name} ${submission.last_name}</title>
    <link rel="stylesheet" href="/biosync-styles.css">
    <style>
        .report-container {
            max-width: 800px;
            margin: 2rem auto;
            padding: 2rem;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        .report-header {
            text-align: center;
            margin-bottom: 3rem;
            padding-bottom: 2rem;
            border-bottom: 2px solid #3e5b3d;
        }
        .report-section {
            margin-bottom: 2rem;
            padding: 1.5rem;
            background: #f8f9fa;
            border-radius: 8px;
            border: 1px solid #e9ecef;
        }
        .report-section h2 {
            color: #3e5b3d;
            margin-bottom: 1rem;
        }
        .report-section h3 {
            color: #495057;
            margin: 1rem 0 0.5rem;
        }
        .practitioner-notes {
            min-height: 150px;
            padding: 1rem;
            border: 1px solid #dee2e6;
            border-radius: 4px;
            background: white;
            font-family: inherit;
            font-size: 14px;
            line-height: 1.5;
        }
        .follow-up-checklist table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 1rem;
        }
        .follow-up-checklist th,
        .follow-up-checklist td {
            padding: 0.75rem;
            text-align: left;
            border: 1px solid #dee2e6;
        }
        .follow-up-checklist th {
            background: #e9ecef;
            font-weight: 600;
        }
        .follow-up-checklist input[type="checkbox"] {
            width: 20px;
            height: 20px;
            cursor: pointer;
        }
        .lab-table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 1rem;
        }
        .lab-table th,
        .lab-table td {
            padding: 0.75rem;
            text-align: left;
            border: 1px solid #dee2e6;
        }
        .lab-table th {
            background: #e9ecef;
            font-weight: 600;
        }
        .disclaimer {
            background: #fff3cd;
            border: 1px solid #ffeaa7;
            padding: 1rem;
            border-radius: 8px;
            margin-top: 3rem;
            color: #856404;
        }
        @media print {
            @page {
                size: letter;
                margin: 0.5in;
            }
            body {
                margin: 0;
                font-size: 11pt;
            }
            .report-container {
                box-shadow: none;
                margin: 0;
                padding: 0;
                max-width: 100%;
            }
            .report-section {
                page-break-inside: avoid;
                margin-bottom: 1rem;
                padding: 0.75rem;
            }
            h1 {
                font-size: 18pt;
            }
            h2 {
                font-size: 14pt;
                margin-top: 0.5rem;
                margin-bottom: 0.5rem;
            }
            h3 {
                font-size: 12pt;
                margin-top: 0.25rem;
                margin-bottom: 0.25rem;
            }
            p, li, td {
                font-size: 10pt;
                line-height: 1.4;
            }
            table {
                font-size: 9pt;
            }
            .practitioner-notes {
                min-height: 100px;
                border: 1px solid #ccc;
            }
            .disclaimer {
                page-break-inside: avoid;
                margin-top: 1rem;
                font-size: 9pt;
            }
        }
    </style>
</head>
<body>
    <div class="report-container">
        ${reportContent}
        
        <div class="disclaimer">
            <p><strong>Disclosure / Disclaimer:</strong></p>
            <p>This document provides educational recommendations and is not a medical diagnosis or treatment plan. Final clinical decisions, including any therapies or prescriptions, are made after appropriate diagnostics and practitioner review.</p>
        </div>
    </div>
</body>
</html>`;

    // In production, save this to S3 or cloud storage
    // For now, we'll store it using Netlify Blobs or return as data URL
    const reportUrl = await saveReport(submission.submission_id, fullReport);

    return {
      statusCode: 200,
      body: JSON.stringify({
        reportUrl,
        reportHtml: fullReport,
        submissionId: submission.submission_id
      })
    };

  } catch (error) {
    console.error('Report generation error:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Failed to generate report' })
    };
  }
};

async function saveReport(submissionId, htmlContent) {
  // Option 1: Save to Netlify Blobs (if available)
  if (process.env.NETLIFY_BLOBS_CONTEXT) {
    try {
      const { getStore } = require('@netlify/blobs');
      const store = getStore('biosync-reports');
      
      await store.set(submissionId, htmlContent, {
        metadata: {
          contentType: 'text/html',
          createdAt: new Date().toISOString()
        }
      });
      
      return `https://bewelllifestylecenters.com/.netlify/blobs/biosync-reports/${submissionId}`;
    } catch (error) {
      console.error('Netlify Blobs error:', error);
    }
  }
  
  // Option 2: Save to Supabase (if configured)
  if (process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY) {
    try {
      const { createClient } = require('@supabase/supabase-js');
      const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY);
      
      const { data, error } = await supabase
        .from('biosync_reports')
        .insert({
          submission_id: submissionId,
          report_html: htmlContent,
          created_at: new Date().toISOString()
        });
        
      if (!error) {
        return `https://bewelllifestylecenters.com/staff/view-report.html?id=${submissionId}`;
      }
    } catch (error) {
      console.error('Supabase error:', error);
    }
  }
  
  // Option 3: Return as base64 data URL (immediate use, no storage)
  const base64 = Buffer.from(htmlContent).toString('base64');
  return `data:text/html;base64,${base64}`;
}