# Be Well LifeStyle Centers - Complete Infrastructure Report

## Overview
This document provides a comprehensive overview of all systems, storage locations, and infrastructure components that power the Be Well website.

## 🌐 Live Website
- **URL**: https://bewelllifestylecenters.com
- **Hosting**: Netlify (automatic deployment from GitHub)
- **SSL**: Automatic HTTPS provided by Netlify

## 📁 Data Storage Systems

### 1. **Supabase (Cloud Database) - PRIMARY DATA STORE**
- **Purpose**: Real-time cloud database for all critical business data
- **URL**: https://supabase.com/dashboard/project/atkfcwdmmwayzyixlpum
- **What's Stored**:
  - ✅ Tasks (task management system)
  - ✅ Staff authentication and user data
  - ✅ Patient check-in records
  - ✅ Retention analytics data
  - ✅ Notes (separate project: ecobmlezbqjbmsmhjwgi)
  - ✅ Shop orders and customer data
  - ✅ Weekly analysis data
- **Backup**: Automatic daily backups by Supabase
- **Access**: Row-level security with authentication

### 2. **localStorage (Browser Storage) - SECONDARY/LEGACY**
- **Purpose**: Temporary storage and offline fallback
- **What's Stored**:
  - ⚠️ Staff data (needs migration to Supabase)
  - ⚠️ Patient check-ins (backup only)
  - ⚠️ Inventory data (needs migration)
  - ⚠️ Analytics cache (needs migration)
  - ⚠️ Member portal data (needs migration)
  - ⚠️ Checklists (needs migration)
  - ✅ Session data and temporary UI state
  - ✅ Backup conversations
- **Limitation**: Only accessible on same device/browser

### 3. **Netlify (Website Hosting & Functions)**
- **GitHub Repository**: https://github.com/scozzetto/wellbe-biosync-portal
- **Dashboard**: https://app.netlify.com
- **What's Stored**:
  - Static website files (HTML, CSS, JS)
  - Serverless functions (API endpoints)
  - Environment variables (API keys - secure)
  - Form submissions (contact forms)
  - Deploy history and logs
- **Features**:
  - Automatic deployment on git push
  - CDN distribution
  - Serverless functions for backend logic
  - Environment variable management

### 4. **GitHub (Version Control)**
- **Repository**: https://github.com/scozzetto/wellbe-biosync-portal (PRIVATE)
- **What's Stored**:
  - Complete source code
  - Version history
  - Commit logs
  - Branch history
  - Issue tracking
- **Backup**: Distributed version control (multiple copies)

### 5. **Dropbox (Backup System)**
- **Path**: `/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/`
- **What's Stored**:
  - Complete project backups (timestamped)
  - Session backups for continuity
  - Emergency recovery files
  - CLAUDE.md recovery instructions
- **Automated Backups**:
  - Every commit triggers backup
  - Manual backups available
  - 7-day retention policy

### 6. **Docker (Local Development - OPTIONAL)**
- **Purpose**: Local GitLab server for enhanced security
- **Container ID**: e22574eb794e (if running)
- **What's Stored**:
  - Alternative git repository (if activated)
  - Enhanced security features
  - Complete audit trail
- **Status**: Available but not required

## 🔐 Security Systems

### 1. **Authentication**
- **System**: Custom auth-system.js with Supabase backend
- **Features**:
  - Username/password authentication
  - Role-based permissions (Management/Admin/Staff)
  - Session management (8-hour timeout)
  - Account lockout protection
  - Encrypted session storage

### 2. **API Security**
- **Environment Variables**: Stored in Netlify (Phase 2 - In Progress)
  - SUPABASE_URL
  - SUPABASE_ANON_KEY
  - SUPABASE_NOTES_URL
  - SUPABASE_NOTES_ANON_KEY
- **Security Headers**: Configured in netlify.toml
  - HSTS (force HTTPS)
  - CSP (content security policy)
  - X-Frame-Options (clickjacking protection)
  - Permissions Policy

### 3. **Input Sanitization**
- **File**: security-utils.js
- **Features**:
  - XSS protection (DOMPurify)
  - SQL injection prevention
  - Input validation
  - Rate limiting
  - CSRF protection

## 💳 Payment Systems

### 1. **Stripe**
- **Purpose**: Membership payments and shop checkout
- **Integration**: 
  - Payment Links for memberships
  - Checkout API for shop
  - Webhook for payment confirmations
- **Data Flow**: Payment → Stripe → Webhook → Supabase

### 2. **Square**
- **Purpose**: In-person payments and booking
- **Integration**: Embedded booking widget
- **Gift Cards**: Linked from website

## 📊 Analytics & Monitoring

### 1. **Patient Retention Analytics**
- **Storage**: Supabase (retention_analytics table)
- **Features**: Real-time metrics, charts, date range analysis

### 2. **Error Monitoring**
- **System**: Sentry integration (when configured)
- **Backup**: Console logging for debugging

### 3. **Automated Backups**
- **System**: automated-backup.js
- **Schedule**: Daily automatic backups
- **Retention**: 7 days of backups

## 🔄 Data Flow Architecture

```
User Input → Frontend (HTML/JS) → Validation (security-utils.js)
    ↓
Config Loader → Netlify Function → Environment Variables
    ↓
Supabase API ← → Cloud Database
    ↓
Real-time Sync → All Devices
    ↓
Automated Backup → localStorage + Dropbox
```

## 📱 Multi-Location Support
- **Birmingham**: Primary location (default)
- **Berkley**: Secondary location
- **UWM Campus**: University location
- **Implementation**: Location-specific dashboards and check-in systems

## 🚨 Critical Information

### Needs Immediate Attention:
1. **Set Netlify Environment Variables** (see NETLIFY-ENV-SETUP.md)
2. **Migrate 6 systems from localStorage to Supabase**
3. **Remove hardcoded passwords**

### Backup Recovery:
- **Primary**: Restore from GitHub
- **Secondary**: Restore from Dropbox backups
- **Emergency**: Use CLAUDE.md instructions

### Support Contacts:
- **Netlify**: https://www.netlify.com/support/
- **Supabase**: https://supabase.com/support
- **GitHub**: https://support.github.com

## 📋 Next Steps

1. **Complete Phase 2 Security**:
   - Set environment variables in Netlify
   - Test configuration loading
   - Remove hardcoded API keys

2. **Phase 3 Data Migration**:
   - Plan localStorage → Supabase migrations
   - Create migration scripts
   - Test thoroughly before deployment

3. **Phase 4 Authentication**:
   - Remove hardcoded passwords
   - Implement proper password hashing
   - Add password reset functionality

---

**Last Updated**: July 15, 2025
**Version**: 2.10.1
**Status**: Phase 2 Security Implementation In Progress