# BioSync Claude AI Prompt Configuration Guide

**Version**: v3.5.8
**Date**: August 3, 2025
**Status**: ACTIVE

## 📍 Where the Claude Prompt Lives

**File**: `/netlify/functions/generate-biosync-report.js`
**Lines**: 17-90 (approximately)

## 🎯 Current Prompt Configuration

The Claude AI prompt is configured to:

1. **Act as Be Well BioSync™ AI Health Coordinator**
2. **Only recommend service categories** (not specific treatments)
3. **Never diagnose or prescribe**
4. **Only suggest Be Well services from approved list**
5. **Include proper disclaimers**

## 🛠️ How to Modify the Prompt

### To Add New Restrictions:
```javascript
5. Important Rules
   • NEVER diagnose, prescribe, or mention specific protocols at this stage.
   • NEVER mention medications, peptides, or supplement names.
   • [ADD YOUR NEW RULE HERE]
```

### To Add/Remove Services:
```javascript
Available Be Well Services List:
• Chiropractic care
• Dry needling
• [ADD NEW SERVICE HERE]
• [REMOVE BY DELETING LINE]
```

### To Change Report Structure:
Modify the "Your Output Structure" section with your desired format.

## 📝 Testing Your Changes

1. **Make Changes Locally**:
   ```bash
   cd /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/
   code netlify/functions/generate-biosync-report.js
   ```

2. **Commit and Push**:
   ```bash
   git add -A
   git commit -m "Update BioSync Claude prompt"
   git push origin main
   ```

3. **Test with Real Submission**:
   - Go to: https://bewelllifestylecenters.com/biosync-intake.html
   - Submit test form
   - Check report output

## ⚠️ Current Limitations

1. **No Email Notifications** - Environment variables not configured:
   - EMAIL_USER
   - EMAIL_PASS

2. **Temporary Report Storage** - Using base64 data URLs

## 🔧 Environment Variables (Netlify Dashboard)

Required:
- `ANTHROPIC_API_KEY` ✅ (Already configured)

Optional for email:
- `EMAIL_USER` - Gmail account
- `EMAIL_PASS` - App-specific password
- `OPS_EMAIL` - Where to send notifications (default: info@bewelllifestylecenters.com)

## 📊 How to View Generated Reports

1. **Staff Portal**: https://bewelllifestylecenters.com/staff/biosync-reports.html
2. **Direct Report URL**: Provided after each submission

## 🚨 Important Notes

- Changes deploy automatically when pushed to GitHub
- Netlify functions take ~1-2 minutes to update
- Check Netlify Functions logs for errors
- Claude API uses model: claude-3-haiku-20240307
- Max tokens: 4000

## 💡 Best Practices

1. Always backup before making changes
2. Test with dummy data first
3. Monitor Claude API usage/costs
4. Keep prompt concise but clear
5. Include all necessary context in prompt

---

**Remember**: The prompt directly controls what Claude outputs. Be specific about what you want and don't want!