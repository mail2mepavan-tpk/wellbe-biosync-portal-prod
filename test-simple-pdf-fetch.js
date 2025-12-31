// Simple Node.js test to fetch Amanda's PDF
const https = require('https');

const url = 'https://atkfcwdmmwayzyixlpum.supabase.co/storage/v1/object/public/biosync-uploads/ammbera@yahoo.com/1b19c0d1-785c-4c84-b92a-355f75fdddb3/1756845750506_Lab_work.pdf';

console.log('Fetching:', url);

https.get(url, (res) => {
  console.log('Status:', res.statusCode);
  console.log('Headers:', res.headers);
  
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('Response length:', data.length);
    console.log('First 100 chars:', data.substring(0, 100));
  });
}).on('error', (err) => {
  console.error('Error:', err);
});