const fs = require('fs');

// Read the original file
const original = fs.readFileSync('forms/unified-intake.html', 'utf8');

// Find the start and end markers
const startMarker = '      <!-- Minimal service sections (expand later if needed; do NOT copy full standalone forms) -->';
const endMarker = '      <div class="actions">';

const startIndex = original.indexOf(startMarker);
const endIndex = original.indexOf(endMarker, startIndex);

if (startIndex === -1 || endIndex === -1) {
  console.error('Could not find markers');
  process.exit(1);
}

// Read the new services content
const newServices = fs.readFileSync('testing/unified-form-all-services.html', 'utf8');

// Replace the content
const newContent = original.substring(0, startIndex) + 
  '      <!-- COMPREHENSIVE SERVICE SECTIONS WITH ALL FIELDS -->\n' +
  newServices.trim() + '\n\n' +
  original.substring(endIndex);

// Write the new file
fs.writeFileSync('forms/unified-intake.html', newContent);

console.log('Service sections replaced successfully!');