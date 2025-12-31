# BioSync Claude AI Customization Guide
**Version**: v3.5.9  
**Updated**: August 4, 2025

## 🎯 Quick Reference: How to Control Claude's Reports

### 📍 The ONLY File You Need to Edit
```
/netlify/functions/generate-biosync-report.js
```
Look for the `const prompt = ` section (around line 25)

### 🚀 Deploy Changes
1. Edit the prompt text
2. Save the file
3. Commit: `git add -A && git commit -m "Update BioSync prompt"`
4. Push: `git push origin main`
5. Changes go live in 1-2 minutes automatically!

---

## 📝 How to Customize Claude's Responses

### 1. Basic Structure Control
```javascript
const prompt = `You are the Be Well BioSync™ AI Health Coordinator.

// ADD YOUR RULES HERE:
CRITICAL RULES:
1. Always greet the patient by name
2. Reference their specific health goals
3. Only recommend Be Well services
4. End with medical disclaimer

// REST OF PROMPT...
`;
```

### 2. Formatting Rules (Already Added in v3.5.9)
```javascript
CRITICAL FORMATTING RULES:
• Use HTML entities for special characters:
  - Use &trade; for trademark symbol (™)
  - Use &eacute; for é in "Café"
  - Use &rsquo; for apostrophes (')
• Double-check all spelling
```

### 3. Service List Control
Find this section and edit as needed:
```javascript
Available Be Well Services List:
• Chiropractic care
• Dry needling
• Be Well Café (food, smoothies, supplements)
// ADD OR REMOVE SERVICES HERE
```

### 4. Output Structure
Tell Claude exactly what sections you want:
```javascript
Your Output Structure:
1. Client Details
2. Personalized Greeting
3. Core Service Recommendations
4. Next Steps
5. Disclaimer
```

---

## 🎨 Example Customizations

### Want More Personal Touch?
```javascript
// Add to prompt:
TONE REQUIREMENTS:
- Use warm, encouraging language
- Reference the patient's name at least 3 times
- Acknowledge their specific concerns with empathy
- Example: "John, I understand your struggle with chronic back pain..."
```

### Want Stricter Service Recommendations?
```javascript
// Add to prompt:
SERVICE RECOMMENDATION RULES:
- ONLY recommend services if patient explicitly mentioned related symptoms
- Maximum 3 service categories per report
- Always explain WHY you're recommending each service
- Never recommend all services generically
```

### Want Different Report for Incomplete Forms?
```javascript
// This is already added in v3.5.9:
${hasMinimalData ? `
IMPORTANT: This appears to be a test submission or incomplete form.
Generate a brief response encouraging full assessment completion.
` : ''}
```

---

## 🔧 Advanced Customizations

### Add Conditional Logic
```javascript
// In the prompt:
IF patient mentions chronic pain:
  - Prioritize musculoskeletal services
  - Mention chiropractic first
  
IF patient is over 50:
  - Emphasize longevity services
  - Include anti-aging support
```

### Add Example Reports
```javascript
EXAMPLE OF PERFECT OUTPUT:
<h1>Welcome to Your Wellness Journey, Sarah!</h1>
<p>Thank you for taking the time to complete your BioSync&trade; assessment...</p>
[Full example report]

NEVER DO THIS:
- Generic greetings without using name
- Recommending services not in our list
- Making medical diagnoses
```

### Control Report Length
```javascript
REPORT LENGTH REQUIREMENTS:
- Minimum: 500 words
- Maximum: 1000 words
- Focus on quality over quantity
- Be concise but thorough
```

---

## 🚨 Common Issues & Fixes

### Problem: Encoding Issues (Café shows as CafÃ©)
**Solution**: Already fixed in v3.5.9 with HTML entities

### Problem: Generic Reports
**Solution**: Add more specific rules about personalization

### Problem: Wrong Services Mentioned
**Solution**: Update the service list in the prompt

### Problem: Too Long/Short Reports
**Solution**: Add length requirements to prompt

---

## 📋 Testing Your Changes

1. **Quick Test**:
   - Submit a form at: https://bewelllifestylecenters.com/biosync-intake.html
   - View report at: https://bewelllifestylecenters.com/staff/biosync-reports.html

2. **Check Logs**:
   - Netlify Dashboard → Functions → generate-biosync-report → View logs

3. **Different Scenarios**:
   - Test with minimal data
   - Test with full comprehensive data
   - Test with specific health conditions

---

## 💡 Pro Tips

1. **Keep a Backup**: Always backup before major changes
   ```bash
   cp netlify/functions/generate-biosync-report.js netlify/functions/backup-$(date +%Y%m%d).js
   ```

2. **Version Your Prompts**: Add version numbers in comments
   ```javascript
   // Prompt Version: 2.0 - Added personalization rules
   ```

3. **Test Incrementally**: Make small changes and test before big overhauls

4. **Document Changes**: Keep notes on what worked/didn't work

---

## 🔐 Security Notes

- Never put sensitive data in prompts
- Don't include patient names in the prompt template
- Keep API keys in environment variables only

---

## 📞 Need Help?

If Claude isn't following your instructions:
1. Check for typos in the prompt
2. Make sure you're editing the right file
3. Verify changes deployed (check Netlify logs)
4. Test with different form data

Remember: The prompt is Claude's ONLY source of instructions. Whatever you write there, Claude will follow!