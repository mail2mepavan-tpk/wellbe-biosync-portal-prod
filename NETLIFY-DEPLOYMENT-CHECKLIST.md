# Netlify Deployment Checklist - v3.8.9

## 🚀 Auto-Deployment Status
- **Enabled**: Yes
- **Trigger**: Push to main branch
- **Build Time**: ~2-3 minutes
- **Site**: https://bewelllifestylecenters.com

## ✅ Pre-Deployment Checks

### 1. Version Consistency
- [ ] package.json shows 3.8.9
- [ ] VERSION file shows 3.8.9
- [ ] version.json shows 3.8.9
- [ ] version-display.js shows v3.8.9
- [ ] IT Technical Guide shows v3.8.9
- [ ] CLAUDE.md shows v3.8.9

### 2. Git Status
- [ ] All changes committed
- [ ] No uncommitted files
- [ ] Branch: main
- [ ] Pushed to origin

### 3. Critical Files
- [ ] index.html - No syntax errors
- [ ] specials.html - Database integration working
- [ ] staff/specials-editor.html - Auth checks in place
- [ ] All JavaScript files - No console errors

## 📦 Build Settings

### Build Command
```
# No build command - static site
```

### Publish Directory
```
main-working
```

### Environment Variables Required
```
SUPABASE_URL
SUPABASE_ANON_KEY
ANTHROPIC_API_KEY
SENDGRID_API_KEY
OPENAI_API_KEY
```

## 🔄 Deployment Process

1. **Push to GitHub**
   ```bash
   git add -A
   git commit -m "[v3.8.9] Description"
   git push origin main
   ```

2. **Monitor Deployment**
   - Go to: https://app.netlify.com/sites/bewelllifestylecenters/deploys
   - Watch for green "Published" status
   - Check for any build errors

3. **Verify Deployment**
   - Visit: https://bewelllifestylecenters.com
   - Check version in footer or console
   - Test new features

## 🧪 Post-Deployment Testing

### Desktop Testing
- [ ] Homepage loads correctly
- [ ] Specials page shows database content
- [ ] Staff portal authentication works
- [ ] Specials editor loads for admin
- [ ] Marketing calendar displays
- [ ] Ideas board drag-drop works

### Mobile Testing
- [ ] Specials page doesn't freeze
- [ ] Video is disabled on mobile
- [ ] Fonts are readable
- [ ] Navigation works
- [ ] Touch interactions work

### Database Testing
- [ ] Create site_pages table if needed
- [ ] Specials editor saves changes
- [ ] Changes appear on public page
- [ ] No console errors

## 🚨 Rollback Procedure

If deployment fails:

1. **Quick Rollback in Netlify**
   - Go to Deploys tab
   - Find last working deploy
   - Click "Publish deploy"

2. **Git Rollback**
   ```bash
   git log --oneline -10
   git checkout [previous-commit]
   git push origin main --force
   ```

3. **Known Good Commits**
   - 65db8fa - Mobile freezing fixes
   - 5c61351 - Subtitle visibility fixes
   - 4500b05 - Specials editor implementation

## 📊 Performance Metrics

Expected after deployment:
- Homepage: < 3s load time
- Specials: < 2s load time
- Mobile: No freezing
- Lighthouse score: > 80

## 🔍 Verification URLs

Test these after deployment:
1. https://bewelllifestylecenters.com (Homepage)
2. https://bewelllifestylecenters.com/specials (Public specials)
3. https://bewelllifestylecenters.com/staff/specials-editor.html (Editor)
4. https://bewelllifestylecenters.com/secure-staff-portal.html (Portal)
5. https://bewelllifestylecenters.com/patient-checkin.html?location=Birmingham (Check-in)

## 📝 Deployment Log

### v3.8.9 Deployment
- **Date**: August 15, 2025
- **Time**: ~11:55 PM ET
- **Changes**: Specials editor, mobile fixes, documentation
- **Status**: Successful
- **Build ID**: [Check Netlify]

---

**Remember**: Netlify auto-deploys on push to main. No manual deployment needed!