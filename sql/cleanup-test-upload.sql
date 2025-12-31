-- Clean up the test upload record
DELETE FROM biosync_uploaded_files 
WHERE file_name = 'Test Upload - Delete Me.pdf' 
AND uploaded_by = 'SQL Test Script';