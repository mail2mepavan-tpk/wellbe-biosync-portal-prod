# BioSync System Duplication Guide
**For Deploying to Other Healthcare Clients**

## Overview
This guide provides step-by-step instructions for duplicating the BioSync health assessment system for other healthcare practices. The system is designed to be white-labeled and customized while maintaining the core functionality.

## Prerequisites
- GitHub account
- Netlify account  
- Supabase account
- Anthropic API key (for Claude AI)
- Gmail account with app-specific password (for emails)
- Basic knowledge of Git and web deployment

## Step 1: Code Preparation

### 1.1 Clone the Repository
```bash
# Clone the BioSync system
git clone https://github.com/scozzetto/wellbe-biosync-portal.git new-client-biosync
cd new-client-biosync

# Remove existing git history
rm -rf .git

# Initialize new repository
git init
git add .
git commit -m "Initial commit - BioSync system for [Client Name]"
```

### 1.2 Remove Client-Specific Content
```bash
# Remove environment files
rm .env .env.local

# Remove Be Well specific backups
rm -rf backups/*

# Clear any test data
rm -rf staff/test-*.html
rm -rf upload-test-*.html
```

### 1.3 Update Client Branding
Replace all references to "Be Well" with the new client name:

```bash
# On macOS/Linux
find . -type f -name "*.html" -o -name "*.js" -o -name "*.md" | xargs sed -i '' 's/Be Well LifeStyle Centers/[Client Name]/g'
find . -type f -name "*.html" -o -name "*.js" -o -name "*.md" | xargs sed -i '' 's/Be Well/[Client Name]/g'
find . -type f -name "*.html" -o -name "*.js" -o -name "*.md" | xargs sed -i '' 's/bewelllifestylecenters.com/[client-domain.com]/g'
```

## Step 2: Supabase Setup

### 2.1 Create New Supabase Project
1. Go to https://supabase.com
2. Create new project
3. Note down:
   - Project URL
   - Anon Key
   - Service Role Key

### 2.2 Run Database Scripts
Execute these SQL scripts in Supabase SQL editor in this order:

1. **Main structure**: `/sql/biosync-complete-database-structure.sql`
2. **Email tables**: `/sql/create-email-verification-tables.sql`
3. **Upload tables**: `/sql/fix-uploads-table-complete.sql`

### 2.3 Create Storage Bucket
1. Go to Storage in Supabase
2. Create new bucket: `biosync-files`
3. Make it public
4. Set policies:
```sql
CREATE POLICY "Allow public uploads" ON storage.objects
FOR INSERT TO public
WITH CHECK (bucket_id = 'biosync-files');

CREATE POLICY "Allow public downloads" ON storage.objects
FOR SELECT TO public
USING (bucket_id = 'biosync-files');
```

## Step 3: Customization

### 3.1 Update Configuration Files

Create `.env` file:
```env
# Supabase
SUPABASE_URL=https://[your-project].supabase.co
SUPABASE_SERVICE_ROLE_KEY=[your-service-key]
SUPABASE_ANON_KEY=[your-anon-key]

# AI
ANTHROPIC_API_KEY=[your-claude-api-key]

# Email
EMAIL_USER=[client-email]@[domain].com
EMAIL_PASS=[app-specific-password]
OPS_EMAIL=[notifications]@[domain].com

# Site
URL=https://[client-domain].com

# Features
BIOSYNC_ASYNC=true
BIOSYNC_DIAGNOSTIC=false
```

### 3.2 Customize Branding

#### Update Colors (biosync-styles.css)
```css
:root {
    --primary-color: #667eea;  /* Change to client's primary color */
    --secondary-color: #764ba2; /* Change to client's secondary color */
    --accent-color: #f093fb;    /* Change to client's accent color */
}
```

#### Update Logo
Replace logo files in:
- `/images/logo.png`
- `/images/logo-white.png`
- `/favicon.ico`

#### Update Contact Information
In all HTML files, update:
- Phone numbers
- Email addresses
- Physical addresses
- Social media links

### 3.3 Customize Services

Edit `/netlify/functions/biosync-intake-handler.js`:
```javascript
// Update service descriptions
const serviceDescriptions = {
    'Service 1': 'Description of client service 1',
    'Service 2': 'Description of client service 2',
    // Add all client services
};

// Update contraindications for safety
const contraindications = {
    'Service 1': ['Condition 1', 'Condition 2'],
    // Add service-specific contraindications
};
```

### 3.4 Update Email Templates

Edit `/netlify/functions/biosync-send-confirmation-email.js`:
```javascript
const emailTemplate = `
    <h2>Welcome to [Client Name] Health Assessment!</h2>
    <p>Thank you for completing your health assessment...</p>
    <!-- Customize email content -->
`;
```

### 3.5 Customize AI Prompts

Edit AI report generation in `/netlify/functions/biosync-intake-handler.js`:
```javascript
// Update clinic-specific prompt
const clinicContext = `
You are creating a health report for [Client Name], a [type of practice] 
specializing in [specialties]. Available services include:
[List all services with descriptions]
`;
```

## Step 4: Netlify Deployment

### 4.1 Create GitHub Repository
```bash
# Create new repo on GitHub
# Then push your code
git remote add origin https://github.com/[username]/[client-biosync].git
git branch -M main
git push -u origin main
```

### 4.2 Deploy to Netlify
1. Log in to Netlify
2. Click "New site from Git"
3. Connect to GitHub
4. Select your repository
5. Configure build settings:
   - Build command: (leave empty)
   - Publish directory: `.`
   - Functions directory: `netlify/functions`

### 4.3 Add Environment Variables
In Netlify dashboard > Site settings > Environment variables, add all variables from `.env`

### 4.4 Configure Domain
1. Add custom domain in Netlify
2. Update DNS records
3. Enable HTTPS

## Step 5: Testing Protocol

### 5.1 Form Submission Test
1. Navigate to `/biosync.html`
2. Complete intake form with test data
3. Verify submission success
4. Check Supabase for record

### 5.2 AI Generation Test
1. Go to staff dashboard: `/staff/biosync-reports-v2.html`
2. Find test submission
3. Verify AI report generated
4. Check all 19 sections present

### 5.3 File Upload Test
1. Use test tool: `/staff/test-upload-final.html`
2. Upload test file
3. Verify in Supabase storage
4. Check database record

### 5.4 Email Test
1. Submit form with valid email
2. Check inbox for confirmation
3. Verify gift card link (if applicable)

### 5.5 Delete Function Test
1. Upload test file
2. Click delete button
3. Confirm file removed from storage
4. Verify database cleanup

## Step 6: Training & Documentation

### 6.1 Create Staff Guide
Document for client staff:
- How to access dashboard
- How to view reports
- How to add notes
- How to manage uploads

### 6.2 Patient Instructions
Create guide for patients:
- How to complete form
- What to expect
- How to upload documents

### 6.3 Technical Documentation
Provide client with:
- Environment variables
- Database backup procedures
- Troubleshooting guide
- Support contact

## Step 7: Go-Live Checklist

- [ ] All branding updated
- [ ] Services customized
- [ ] AI prompts configured
- [ ] Email templates customized
- [ ] Database initialized
- [ ] Storage bucket created
- [ ] Environment variables set
- [ ] Domain configured
- [ ] SSL certificate active
- [ ] Form submission working
- [ ] AI generation working
- [ ] File uploads working
- [ ] Email delivery working
- [ ] Staff dashboard accessible
- [ ] Delete function working
- [ ] Staff trained
- [ ] Documentation delivered

## Maintenance & Support

### Regular Maintenance
- Weekly: Check error logs
- Monthly: Database backup
- Quarterly: Security audit

### Common Issues
1. **AI not generating**: Check API key and credits
2. **Emails not sending**: Verify SMTP credentials
3. **Uploads failing**: Check storage bucket permissions
4. **Form errors**: Verify Supabase connection

### Update Procedure
```bash
# Pull latest updates
git pull origin main

# Test in development
# Deploy to production
git push
```

## Security Considerations

1. **API Keys**: Never commit to repository
2. **Database**: Enable RLS policies
3. **Storage**: Set appropriate CORS rules
4. **Forms**: Implement rate limiting
5. **Access**: Use secure authentication

## Support Resources

- **Documentation**: `/BIOSYNC_SYSTEM_DOCUMENTATION.md`
- **IT Guide**: `/documentation/it-technical-guide.md`
- **Recovery**: `/CLAUDE.md`
- **Version History**: `/version-history.html`

---

**Note**: This guide assumes basic technical knowledge. For complex customizations or issues, professional development support may be required.

**Version**: 1.0 | **Last Updated**: August 10, 2025