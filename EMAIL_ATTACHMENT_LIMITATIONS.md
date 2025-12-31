# Email Attachment Limitations - Be Well Accounting Reports

## Current Email Functionality

The Be Well website uses two methods for sending accounting reports via email:

1. **"Send to Accounting" Button** - Opens default email client
2. **"Send via Gmail" Button** - Opens Gmail in browser

## Why Automatic Attachments Are Not Possible

Both email methods use URL-based approaches that cannot automatically attach files due to browser security restrictions:

### Default Email Client (mailto:)
```javascript
mailto:accounting@infinitymgtsys.com?subject=Report&body=Message
```
- Uses `mailto:` protocol
- Can only populate to, subject, and body fields
- Cannot attach files programmatically

### Gmail Web Interface
```javascript
https://mail.google.com/mail/?view=cm&to=email&subject=Report&body=Message
```
- Uses Gmail's compose URL
- Can only populate to, subject, and body fields
- Cannot attach files through URL parameters

## Current Workflow

1. User clicks "Download PDF & Save to Dropbox"
2. PDF is saved to Dropbox at: `/Be Well accounting reports/YYYY/MM/filename.pdf`
3. PDF is also downloaded to user's computer
4. User clicks "Send to Accounting" or "Send via Gmail"
5. Email opens with pre-filled subject and body
6. User manually attaches the downloaded PDF

## Alternative Solutions (Would Require Major Changes)

To enable automatic email attachments, you would need:

1. **Backend Email Service**
   - SendGrid, AWS SES, or similar
   - Server-side email sending
   - API credentials and configuration
   - Cost: $10-100+/month depending on volume

2. **Complete Workflow Redesign**
   - Remove client-side email buttons
   - Add server endpoint for email sending
   - Handle authentication and security
   - Manage email delivery status

## Recommendation

The current implementation is the industry standard for web applications. The workflow of:
1. Download/save PDF
2. Open email client
3. Manually attach file

Is used by most web-based accounting and reporting systems for security and compatibility reasons.