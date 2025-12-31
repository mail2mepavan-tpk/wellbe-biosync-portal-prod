# Email Marketing System Recovery - September 1, 2025

## 🚨 RECOVERY INFORMATION
If the email marketing system breaks, use this document to restore it.

## ✅ CURRENT STATUS: WORKING
- Date: September 1, 2025
- Version: v19
- All features functional:
  - Template creation with modal
  - Image upload to emails
  - Close buttons (X and Cancel)
  - Auto-close after template creation

## 📁 BACKUP LOCATION
```
/backups/email-marketing-working-20250901/
```

## 🔧 FIXES APPLIED TODAY

### 1. **TinyMCE Removal**
- Removed TinyMCE integration causing CSP errors
- Replaced with contenteditable divs
- Enhanced image upload functionality

### 2. **Modal Issues Fixed**
- Fixed auto-opening on page load (added `style="display: none;"`)
- Fixed close buttons with direct inline JavaScript
- Fixed duplicate CSS causing display issues

### 3. **JavaScript Syntax Error**
- Fixed duplicate 'modal' variable declaration
- Changed second instance to 'templateModal'

### 4. **Image Upload Enhanced**
- Added visual feedback during upload
- Better error handling
- Automatic editor detection
- Success notifications

## 📋 KEY FILES

### Frontend Files:
- `/staff/email-marketing.html` - Main interface (v19)
- `/staff/js/email-marketing.js` - Core functionality

### Backend Functions:
- `/netlify/functions/email-marketing-templates.js` - Template CRUD
- `/netlify/functions/email-marketing-send.js` - Email sending
- `/netlify/functions/email-marketing-campaigns.js` - Campaign management
- `/netlify/functions/email-marketing-recipients.js` - Recipient management
- `/netlify/functions/email-marketing-lists.js` - List management
- `/netlify/functions/email-marketing-patients.js` - Patient data

## 🔄 HOW TO RESTORE

If system breaks, restore from backup:

```bash
cd "/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working"

# Restore frontend
cp ../backups/email-marketing-working-20250901/email-marketing.html staff/
cp ../backups/email-marketing-working-20250901/email-marketing.js staff/js/

# Restore backend
cp ../backups/email-marketing-working-20250901/netlify-functions/*.js netlify/functions/
```

## 🎯 QUICK FIXES

### If modal won't close:
Check line 848 and 928 in email-marketing.html:
```html
onclick="document.getElementById('new-template-modal').style.display='none'"
```

### If templates show "Loading...":
Check for JavaScript errors in console. Common issue: duplicate variable declarations.

### If image upload fails:
1. Check console for "handleImageUpload called"
2. Verify file size < 5MB
3. Check editor detection logs

## 🔐 AUTHENTICATION
System uses localStorage authentication:
- Checks for 'user' object in localStorage
- Validates role: admin, manager, staff
- No password required once logged in

## 💾 DATABASE
Uses Supabase tables:
- `email_templates` - Email templates
- `email_campaigns` - Campaign history
- `email_lists` - Recipient lists
- `email_recipients` - Individual recipients
- `email_campaign_analytics` - Campaign metrics

## 📝 NOTES
- System works without TinyMCE
- Uses contenteditable for rich text
- Images embedded as base64
- All modals use inline JavaScript for reliability
- Version number in JS import forces cache refresh

## 🚑 EMERGENCY CONTACTS
If you need help recovering:
1. Check this document first
2. Review git history: `git log --oneline | head -20`
3. Check backup folders in ../backups/

---
Last working commit: 132cfde
Recovery document created: September 1, 2025 by Claude