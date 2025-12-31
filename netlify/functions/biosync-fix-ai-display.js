/**
 * Fix BioSync AI Display Issues
 * This function ensures AI content is properly displayed in reports
 */

const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
  
  if (!supabaseUrl || !supabaseKey) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Database configuration missing' })
    };
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    const { reportId, action } = JSON.parse(event.body);
    
    if (!reportId) {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'reportId is required' })
      };
    }

    // Fetch the report
    const { data: report, error: fetchError } = await supabase
      .from('biosync_reports')
      .select('*')
      .eq('id', reportId)
      .single();

    if (fetchError || !report) {
      return {
        statusCode: 404,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Report not found' })
      };
    }

    let result = { success: false };

    if (action === 'check') {
      // Check if AI content exists and is properly displayed
      const hasAI = report.clinical_analysis && report.clinical_analysis.length > 100;
      const hasHTML = report.report_html && report.report_html.length > 100;
      const aiInHTML = report.report_html && (
        report.report_html.includes(report.clinical_analysis) ||
        report.report_html.includes('PATIENT SUMMARY') ||
        report.report_html.includes('CLINICAL OVERVIEW')
      );

      result = {
        success: true,
        hasAI,
        hasHTML,
        aiInHTML,
        aiLength: report.clinical_analysis ? report.clinical_analysis.length : 0,
        htmlLength: report.report_html ? report.report_html.length : 0
      };

    } else if (action === 'fix') {
      // Fix the report by ensuring AI content is properly embedded
      if (report.clinical_analysis && report.report_html) {
        let updatedHTML = report.report_html;
        
        // Check if AI content is already in the HTML
        if (!updatedHTML.includes(report.clinical_analysis) && 
            !updatedHTML.includes('PATIENT SUMMARY')) {
          
          // Find the clinical section or create one
          const clinicalSectionRegex = /<div class="clinical-section">([\s\S]*?)<\/div>/;
          
          if (clinicalSectionRegex.test(updatedHTML)) {
            // Replace existing clinical section
            updatedHTML = updatedHTML.replace(
              clinicalSectionRegex,
              `<div class="clinical-section">\n${report.clinical_analysis}\n</div>`
            );
          } else {
            // Find a good insertion point
            const insertionPoints = [
              { marker: '</div>\n    \n    <div class="section">', before: true },
              { marker: '<div class="section">\n        <p style="text-align: center;', before: true },
              { marker: '</body>', before: true }
            ];
            
            let inserted = false;
            for (const point of insertionPoints) {
              if (updatedHTML.includes(point.marker)) {
                if (point.before) {
                  updatedHTML = updatedHTML.replace(
                    point.marker,
                    `\n<div class="clinical-section">\n${report.clinical_analysis}\n</div>\n${point.marker}`
                  );
                }
                inserted = true;
                break;
              }
            }
            
            if (!inserted) {
              // As a last resort, insert before closing body
              updatedHTML = updatedHTML.replace(
                '</body>',
                `\n<div class="clinical-section">\n${report.clinical_analysis}\n</div>\n</body>`
              );
            }
          }
          
          // Update the report
          const { error: updateError } = await supabase
            .from('biosync_reports')
            .update({ 
              report_html: updatedHTML,
              report_status: 'ai_fixed'
            })
            .eq('id', reportId);
          
          if (updateError) {
            throw updateError;
          }
          
          result = {
            success: true,
            message: 'AI content has been embedded in the report HTML',
            updated: true
          };
        } else {
          result = {
            success: true,
            message: 'AI content is already properly displayed',
            updated: false
          };
        }
      } else {
        result = {
          success: false,
          message: 'Report missing AI content or HTML',
          hasAI: !!report.clinical_analysis,
          hasHTML: !!report.report_html
        };
      }

    } else if (action === 'regenerate') {
      // Trigger AI regeneration
      const response = await fetch(`${process.env.URL}/.netlify/functions/biosync-generate-comprehensive-analysis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportId: reportId,
          practitioner_name: 'AI Fix Tool',
          force: true
        })
      });
      
      if (!response.ok) {
        throw new Error('Failed to regenerate AI analysis');
      }
      
      result = {
        success: true,
        message: 'AI analysis regenerated successfully',
        regenerated: true
      };
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(result)
    };

  } catch (error) {
    console.error('AI fix error:', error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        error: 'Failed to process request',
        details: error.message
      })
    };
  }
};