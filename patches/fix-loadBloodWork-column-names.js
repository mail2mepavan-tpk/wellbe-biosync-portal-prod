// Patch for loadBloodWork function in biosync-reports-v2.html
// This fixes the column name issue that prevents uploaded files from displaying

// Find this section in the loadBloodWork function (around line 15):
/*
const { data: uploadedFiles, error: filesError } = await supabase
    .from('biosync_uploaded_files')
    .select('*')
    .eq('report_id', reportId)
    .order('created_at', { ascending: false });
*/

// Replace with this updated version that handles both column names:
const { data: uploadedFiles, error: filesError } = await supabase
    .from('biosync_uploaded_files')
    .select('*')
    .eq('report_id', reportId)
    .order('upload_date', { ascending: false, nullsFirst: false });

// Also update the section that processes the files (around line 71):
// Change this:
/*
allFiles.push({
    name: file.file_name || 'Uploaded File',
    type: file.file_type || 'Document',
    url: file.metadata?.public_url || file.metadata?.url || file.file_url,
    date: file.created_at,
    source: 'additional'
});
*/

// To this updated version:
allFiles.push({
    name: file.file_name || 'Uploaded File',
    type: file.file_type || 'Document',
    url: file.metadata?.public_url || file.metadata?.url || file.file_url,
    date: file.upload_date || file.created_at, // Try upload_date first, fallback to created_at
    source: 'additional'
});

// Additional debugging: Add console logging to help diagnose issues
console.log('Loading files for report:', reportId);
console.log('Query result:', { uploadedFiles, filesError });
console.log('Files found:', uploadedFiles?.length || 0);

// If you want to see what columns are available:
if (uploadedFiles && uploadedFiles.length > 0) {
    console.log('Available columns:', Object.keys(uploadedFiles[0]));
}