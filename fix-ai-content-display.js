/**
 * Fix AI Content Display Issue
 * The problem: AI-generated HTML sections are being added to reports but not displaying
 * The solution: Ensure the view-biosync-report.html properly renders the HTML content
 * 
 * This script should be run to verify and fix the issue
 */

// Test function to check if AI content exists in database
async function checkAIContent() {
    const { createClient } = supabase;
    const supabaseClient = createClient(
        'https://atkfcwdmmwayzyixlpum.supabase.co',
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI'
    );

    // Find Ben Meldrum's report
    const { data: reports, error } = await supabaseClient
        .from('biosync_reports')
        .select('*')
        .ilike('patient_name', '%Ben Meldrum%')
        .order('created_at', { ascending: false })
        .limit(1);

    if (error || !reports || reports.length === 0) {
        console.error('No report found for Ben Meldrum');
        return;
    }

    const report = reports[0];
    console.log('Report found:', {
        id: report.id,
        hasAISection: report.report_html.includes('ai-clinical-section'),
        hasInsertionPoint: report.report_html.includes('<!-- AI_INSERTION_POINT -->'),
        htmlLength: report.report_html.length
    });

    // Check for AI content markers
    const aiMarkers = [
        'ai-clinical-section',
        'AI Clinical Analysis Section',
        'border-top: 3px solid #667eea',
        'Diagnostic Test Timeline',
        'Blood Work Analysis'
    ];

    aiMarkers.forEach(marker => {
        if (report.report_html.includes(marker)) {
            console.log(`✓ Found AI marker: "${marker}"`);
            
            // Find the position and context
            const index = report.report_html.indexOf(marker);
            const context = report.report_html.substring(index - 50, index + 200);
            console.log(`Context around "${marker}":\n${context}\n`);
        } else {
            console.log(`✗ AI marker not found: "${marker}"`);
        }
    });

    return report;
}

// Function to test if innerHTML properly renders HTML
function testHTMLRendering() {
    // Create a test container
    const testDiv = document.createElement('div');
    testDiv.innerHTML = `
        <div class="ai-clinical-section" style="margin: 40px 0; border-top: 3px solid #667eea; padding-top: 40px;">
            <h2 style="color: #667eea;">Test AI Section</h2>
            <p>If you can see this styled text, innerHTML is working correctly.</p>
        </div>
    `;
    
    document.body.appendChild(testDiv);
    
    // Check if it rendered
    const aiSection = testDiv.querySelector('.ai-clinical-section');
    if (aiSection) {
        console.log('✓ HTML rendering works correctly');
        const computedStyle = window.getComputedStyle(aiSection);
        console.log('Computed styles:', {
            display: computedStyle.display,
            visibility: computedStyle.visibility,
            marginTop: computedStyle.marginTop,
            borderTop: computedStyle.borderTop
        });
    } else {
        console.log('✗ HTML rendering failed');
    }
    
    // Clean up
    setTimeout(() => testDiv.remove(), 3000);
}

// Function to manually insert a test AI section
async function insertTestAISection(reportId) {
    const { createClient } = supabase;
    const supabaseClient = createClient(
        'https://atkfcwdmmwayzyixlpum.supabase.co',
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI'
    );

    // Get the report
    const { data: report, error: fetchError } = await supabaseClient
        .from('biosync_reports')
        .select('*')
        .eq('id', reportId)
        .single();

    if (fetchError || !report) {
        console.error('Failed to fetch report:', fetchError);
        return;
    }

    // Create a very simple test section
    const testSection = `
<div style="background: yellow; border: 5px solid red; padding: 20px; margin: 20px 0;">
    <h2 style="color: red;">TEST AI SECTION - HIGHLY VISIBLE</h2>
    <p style="color: black; font-size: 18px;">This is a test AI section inserted at ${new Date().toLocaleString()}</p>
</div>`;

    // Insert at AI_INSERTION_POINT or before confidential notice
    let updatedHTML = report.report_html;
    if (updatedHTML.includes('<!-- AI_INSERTION_POINT -->')) {
        updatedHTML = updatedHTML.replace(
            '<!-- AI_INSERTION_POINT -->',
            testSection + '\n<!-- AI_INSERTION_POINT -->'
        );
    } else if (updatedHTML.includes('<div class="confidential-notice">')) {
        updatedHTML = updatedHTML.replace(
            '<div class="confidential-notice">',
            testSection + '\n<div class="confidential-notice">'
        );
    } else {
        console.error('No suitable insertion point found');
        return;
    }

    // Update the report
    const { error: updateError } = await supabaseClient
        .from('biosync_reports')
        .update({ report_html: updatedHTML })
        .eq('id', reportId);

    if (updateError) {
        console.error('Failed to update report:', updateError);
    } else {
        console.log('✓ Test section inserted successfully');
        console.log(`View at: /staff/view-biosync-report.html?id=${reportId}`);
    }
}

// Export functions for use
window.AIContentDebug = {
    checkAIContent,
    testHTMLRendering,
    insertTestAISection
};