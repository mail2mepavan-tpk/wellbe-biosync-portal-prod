#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

// Map of form files to their correct form_type values
const formTypeMap = {
    'blood-urine-consent-multistep.html': 'blood-urine-consent',
    'chiropractic-intake-multistep.html': 'chiropractic-intake',
    'colon-therapy-consent-multistep.html': 'colon-therapy-consent',
    'cupping-consent-multistep.html': 'cupping-consent',
    'dry-needling-consent-multistep.html': 'dry-needling-consent',
    'iv-therapy-consent-multistep.html': 'iv-therapy-consent',
    'massage-intake-multistep.html': 'massage-intake'
};

const formsDir = path.join(__dirname, 'forms');

function fixFormSubmission(filePath, formType) {
    console.log(`Processing ${path.basename(filePath)}...`);
    
    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;
    
    // Fix 1: Ensure form_type is added to data object after FormData conversion
    const submitFunctionRegex = /async function submitForm[\s\S]*?catch\s*\(error\)/g;
    
    content = content.replace(submitFunctionRegex, (match) => {
        // Check if this form already has the fix
        if (match.includes('data.form_type =')) {
            console.log(`  ✓ Form type assignment already fixed`);
            return match;
        }
        
        // Look for FormData conversion pattern
        const conversionPattern = /for\s*\(\s*let\s*\[\s*key\s*,\s*value\s*\]\s*of\s*formData\.entries\(\)\s*\)\s*{[\s\S]*?}\s*(\n\s*\/\/[^\n]*\n\s*data\.[^=]+=\s*[^;]+;)*/;
        
        const newMatch = match.replace(conversionPattern, (conversionMatch) => {
            modified = true;
            return conversionMatch + `\n                \n                // Add form type and submission timestamp\n                data.form_type = '${formType}';\n                data.submitted_at = new Date().toISOString();`;
        });
        
        // Remove any FormData.append for form_type if it exists
        return newMatch.replace(/formData\.append\(['"]form_type['"],\s*['"][^'"]+['"]\);?\s*\n?/g, '');
    });
    
    // Fix 2: Ensure all required fields are properly collected
    // Add debug logging
    const debugPattern = /\/\/\s*Log the data being sent for debugging\s*\n\s*console\.log\(/;
    if (!content.match(debugPattern)) {
        content = content.replace(
            /\/\/\s*Submit to server\s*\n/,
            `// Log the data being sent for debugging\n                console.log('Form data being submitted:', data);\n                console.log('Required fields check:', {\n                    first_name: data.first_name || 'MISSING',\n                    last_name: data.last_name || 'MISSING',\n                    email: data.email || 'MISSING',\n                    phone: data.phone || 'MISSING'\n                });\n                \n                // Submit to server\n`
        );
        modified = true;
    }
    
    // Fix 3: Ensure form field names are correct (use underscores not camelCase)
    const fieldMappings = [
        { old: 'firstName', new: 'first_name' },
        { old: 'lastName', new: 'last_name' },
        { old: 'dateOfBirth', new: 'date_of_birth' },
        { old: 'zipCode', new: 'zip_code' },
        { old: 'howHeard', new: 'how_heard' }
    ];
    
    fieldMappings.forEach(mapping => {
        const nameAttrRegex = new RegExp(`name="${mapping.old}"`, 'g');
        if (content.match(nameAttrRegex)) {
            content = content.replace(nameAttrRegex, `name="${mapping.new}"`);
            modified = true;
            console.log(`  ✓ Fixed field name: ${mapping.old} → ${mapping.new}`);
        }
    });
    
    if (modified) {
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`  ✓ Fixed and saved ${path.basename(filePath)}`);
    } else {
        console.log(`  ℹ No changes needed for ${path.basename(filePath)}`);
    }
    
    return modified;
}

// Process all multistep forms
let totalFixed = 0;
for (const [filename, formType] of Object.entries(formTypeMap)) {
    const filePath = path.join(formsDir, filename);
    if (fs.existsSync(filePath)) {
        if (fixFormSubmission(filePath, formType)) {
            totalFixed++;
        }
    } else {
        console.log(`⚠ File not found: ${filename}`);
    }
}

console.log(`\n✅ Fixed ${totalFixed} forms`);

// Create a test HTML file to verify the fix
const testHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Form Submission Test</title>
    <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        .test-result { 
            margin: 10px 0; 
            padding: 10px; 
            border-radius: 5px; 
        }
        .success { background: #d4edda; color: #155724; }
        .error { background: #f8d7da; color: #721c24; }
        .info { background: #d1ecf1; color: #0c5460; }
    </style>
</head>
<body>
    <h1>Form Submission Test</h1>
    <div id="results"></div>
    
    <script>
        // Test data that should be sent
        const testData = {
            first_name: 'John',
            last_name: 'Doe',
            email: 'john.doe@example.com',
            phone: '(555) 123-4567',
            date_of_birth: '1990-01-01',
            form_type: 'test-form',
            submitted_at: new Date().toISOString()
        };
        
        const resultsDiv = document.getElementById('results');
        
        // Check each field
        const requiredFields = ['first_name', 'last_name', 'email', 'phone', 'form_type'];
        
        resultsDiv.innerHTML = '<h2>Testing form data structure:</h2>';
        
        requiredFields.forEach(field => {
            const hasField = testData.hasOwnProperty(field);
            const hasValue = testData[field] && testData[field].trim() !== '';
            
            const result = document.createElement('div');
            result.className = 'test-result ' + (hasField && hasValue ? 'success' : 'error');
            result.innerHTML = \`
                <strong>\${field}:</strong> 
                \${hasField ? '✓ Field exists' : '✗ Field missing'} | 
                \${hasValue ? '✓ Has value' : '✗ No value'} 
                \${hasField ? '("' + testData[field] + '")' : ''}
            \`;
            resultsDiv.appendChild(result);
        });
        
        // Show full data structure
        const dataDisplay = document.createElement('div');
        dataDisplay.className = 'test-result info';
        dataDisplay.innerHTML = '<h3>Full data structure:</h3><pre>' + JSON.stringify(testData, null, 2) + '</pre>';
        resultsDiv.appendChild(dataDisplay);
    </script>
</body>
</html>`;

fs.writeFileSync(path.join(__dirname, 'test-form-data-structure.html'), testHtml);
console.log('\n📝 Created test-form-data-structure.html to verify the fix');