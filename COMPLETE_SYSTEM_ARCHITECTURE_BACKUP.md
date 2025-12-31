# 🏗️ BE WELL COMPLETE SYSTEM ARCHITECTURE BACKUP
**Date:** July 8, 2025  
**Project ID:** WELLBE-BIOSYNC-2025  
**Purpose:** Complete system recovery guide for Claude and team continuity

---

## 🎯 SYSTEM OVERVIEW
Be Well Lifestyle Centers operates a comprehensive digital ecosystem with **6 interconnected platforms** providing redundant backup and operational capabilities.

### 🔍 **MAGIC RECOVERY PHRASE**
*"Find everything you need to know about the Be Well LifeStyle Centers webpage and catch yourself back up to speed"*

**Recovery Commands:**
```bash
cd /Users/silviomac/wellbe
grep "WELLBE-BIOSYNC-2025" CLAUDE.md
git log --oneline -10
./check-gitlab-status.sh
```

---

## 🏢 PLATFORM ARCHITECTURE

### **1. PRIMARY PRODUCTION PLATFORM - NETLIFY** 
🌐 **Live Website:** https://bewelllifestylecenters.com

#### **Core Functions:**
- **Frontend Hosting:** All HTML/CSS/JS files served globally
- **Serverless Functions:** 10+ functions for business operations
- **Auto-Deployment:** GitHub integration with instant deployment
- **Domain Management:** Custom domain with SSL/TLS encryption
- **Environment Variables:** Secure storage for API keys and secrets

#### **Critical Files:**
```
netlify/functions/
├── stripe-webhook.js          # Payment processing
├── member-lookup.js           # Member portal backend  
├── member-database.js         # Member data operations
├── salesforce-sync.js         # CRM integration
├── create-checkout-session.js # Stripe checkout
├── create-membership-session.js # Membership creation
├── dropbox-manager.js         # Backup automation
└── [3 additional functions]
```

#### **Business Systems Hosted:**
- **Main Website** (index.html) - Services, booking, payments
- **Member Portal** (member-portal.html) - Customer self-service
- **Patient Check-in** (patient-checkin.html) - iPad kiosk system
- **Front Desk Dashboard** (front-desk-dashboard.html) - Staff operations
- **Staff Knowledge Base** (staff-knowledge-base.html) - Procedures
- **Inventory Management** (inventory-management.html) - 200+ items
- **Vendor Dashboard** (vendor-dashboard.html) - Supplier management
- **Recipe Tracker** (recipe-inventory-tracker.html) - Café operations
- **Staff Admin** (staff-admin-dashboard.html) - User management
- **Task Management** (task-management.html) - Operations tracking
- **Texting Templates** (texting-templates.html) - Communication
- **Orders Dashboard** (orders-dashboard.html) - Purchasing
- **Patient Retention Analytics** (patient-retention-analytics.html) - KPI tracking

#### **Recovery Information:**
- **Deployment:** Automatic from GitHub main branch
- **Build Command:** None (static site)
- **Functions Directory:** netlify/functions
- **Environment Variables:** Configured in Netlify dashboard

---

### **2. SOURCE CODE MANAGEMENT - DUAL GIT SYSTEM**

#### **A. GitHub (Private Repository - Backup)**
🔒 **Repository:** https://github.com/scozzetto/wellbe-biosync-portal

**Security Status:**
- ✅ **Private Repository** - Healthcare data protected (July 8, 2025)
- ✅ **Dependabot Alerts** - Vulnerability scanning enabled
- ✅ **Branch Protection** - Main branch protected
- ✅ **Auto-Deploy** - Netlify integration active

**Access:** 
- **Owner:** scozzetto (Silvio)
- **Collaborators:** Private access only
- **Deploy Key:** Netlify automated deployment

#### **B. Self-Hosted GitLab CE (Primary Security)**
🛡️ **Server:** http://localhost (Docker container)

**Security Features:**
- ✅ **Complete Privacy** - No external access
- ✅ **Enterprise Security** - Free security scanning
- ✅ **HIPAA Compliant** - Healthcare data on controlled infrastructure
- ✅ **Audit Trails** - Complete activity logging
- ✅ **CI/CD Pipelines** - Automated testing and deployment

**Container Information:**
- **Docker Container ID:** e22574eb794e
- **Image:** gitlab/gitlab-ce:latest
- **Data Volume:** ~/gitlab-server/data
- **Config Volume:** ~/gitlab-server/config
- **Logs Volume:** ~/gitlab-server/logs

**Recovery Commands:**
```bash
# Check GitLab status
export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"
docker ps --filter name=gitlab
./check-gitlab-status.sh

# Get initial password (first time)
docker exec -it gitlab grep 'Password:' /etc/gitlab/initial_root_password

# Start GitLab if stopped
docker start gitlab

# Full GitLab restart
docker restart gitlab
```

---

### **3. CLOUD BACKUP SYSTEM - DROPBOX**
☁️ **App:** bewellbe-data-sync  
📁 **Path:** `/Apps/bewellbe-data-sync/bewellbe-data/`

#### **Backup Structure:**
```
/Apps/bewellbe-data-sync/bewellbe-data/
├── auto-backup-TIMESTAMP/          # Full project backups every 30 minutes
│   ├── wellbe-project-files/        # Complete file copies
│   ├── git-status.txt              # Git repository state
│   ├── recent-commits.txt          # Last 10 commits
│   └── backup-info.md              # Backup metadata
├── sessions/                       # Claude conversation backups
│   ├── session-TIMESTAMP/          # Individual session saves
│   └── latest-session/             # Symlink to most recent
├── gitlab-backups/                 # GitLab server backups
│   ├── backup_TIMESTAMP/           # GitLab data exports
│   └── gitlab-config-backup/       # Configuration backups
└── conversation-backups/           # Automated conversation saves
    ├── backup-TIMESTAMP.json       # Conversation state
    └── latest-backup.json          # Most recent backup
```

#### **Backup Automation:**
- **Auto-Backup Script:** `/Users/silviomac/wellbe/scripts/auto-backup.sh`
- **Session Backup:** `/Users/silviomac/wellbe/scripts/session-backup.sh`
- **Frequency:** Every 30 minutes + manual triggers
- **Retention:** Last 20 backups kept automatically

#### **Access Token:**
- **Stored:** Netlify environment variables
- **Function:** dropbox-manager.js for automated uploads
- **Manual Access:** Via Dropbox app or web interface

---

### **4. DATABASE & TASK MANAGEMENT - SUPABASE**
🗄️ **Platform:** Supabase Cloud Database  
🔗 **Integration:** Real-time task management and data sync

#### **Database Schema:**
```sql
-- Task Management System
tasks (
  id, user_id, title, description, priority, 
  status, due_date, created_at, updated_at
)

-- Staff Authentication
staff_users (
  id, username, email, role, permissions,
  last_login, created_at, active
)

-- Member Data (if applicable)
members (
  id, email, stripe_customer_id, membership_tier,
  credits, status, created_at
)
```

#### **Real-time Features:**
- **Live Sync:** Task updates across all connected devices
- **Notifications:** Real-time alerts for task changes
- **Offline Support:** Local storage with sync on reconnect
- **Authentication:** Secure user management

#### **Recovery Information:**
- **Project URL:** [Supabase project dashboard]
- **API Keys:** Stored in Netlify environment variables
- **Database Backups:** Automatic Supabase backups
- **Local Fallback:** localStorage-based task management

---

### **5. PAYMENT PROCESSING - STRIPE**
💳 **Platform:** Stripe Payment Links + Webhooks

#### **Active Payment Links:**
- **Restore ($149):** https://buy.stripe.com/eVq6oI3KEbHrais8DtgQE01
- **Revive ($299):** https://buy.stripe.com/14A8wQepi5j362c7zpgQE02  
- **Renew ($499):** https://buy.stripe.com/bJe9AU2GAeTD8akbPFgQE03
- **Total Wellness ($799):** https://buy.stripe.com/fZu8wQ80U6n776gf1RgQE04

#### **Webhook System:**
- **Endpoint:** https://bewelllifestylecenters.com/.netlify/functions/stripe-webhook
- **Secret:** whsec_nd23AdWIDWOL4o7eBZOLBDq1J4Ps5YT8
- **Events Processed:**
  - checkout.session.completed
  - customer.subscription.created
  - customer.subscription.deleted
  - customer.subscription.updated

#### **Member Portal Integration:**
- **Customer Lookup:** Via Stripe Customer ID
- **Credit Tracking:** Membership tier-based credits
- **Magic Link Auth:** Email-based secure login
- **Data Sync:** Stripe → Member Portal via webhooks

---

### **6. CONTAINERIZED SERVICES - DOCKER**
🐳 **Platform:** Docker Desktop (Apple Silicon)  
📦 **Container Management:** Self-hosted services

#### **Active Containers:**
```bash
# GitLab CE Server
CONTAINER ID: e22574eb794e
IMAGE: gitlab/gitlab-ce:latest
PORTS: 80:80, 443:443, 22:22
VOLUMES: ~/gitlab-server/{config,logs,data}
STATUS: Running, auto-restart enabled
```

#### **Docker Environment:**
- **Installation Path:** /Applications/Docker.app
- **Binary Path:** /Applications/Docker.app/Contents/Resources/bin/docker
- **Version:** Docker 28.3.0, build 38b7060
- **Platform:** Apple Silicon (ARM64)

#### **Management Commands:**
```bash
# Add Docker to PATH
export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"

# Container management
docker ps                           # List running containers
docker logs gitlab                  # View GitLab logs
docker start gitlab                 # Start GitLab
docker restart gitlab               # Restart GitLab
docker exec -it gitlab bash         # Access GitLab shell

# System monitoring
docker stats                        # Resource usage
docker system df                    # Disk usage
docker system prune                 # Clean up unused data
```

---

## 🔄 SYSTEM INTERCONNECTIONS

### **Data Flow Architecture:**
```
[Customer Payment] → [Stripe] → [Webhook] → [Netlify Function] → [Member Database]
                                     ↓
[Member Portal] ← [Member Lookup] ← [Stripe Customer Data]
                                     ↓
[Code Changes] → [GitLab/GitHub] → [Auto-Deploy] → [Netlify] → [Live Website]
                                     ↓
[Auto-Backup] → [Dropbox] → [Recovery Documentation] → [Claude Context]
                                     ↓
[Task Management] → [Supabase] → [Real-time Sync] → [Staff Dashboards]
```

### **Redundancy Strategy:**
1. **Code Storage:** GitLab (primary) + GitHub (backup) + Dropbox (archive)
2. **Website Hosting:** Netlify (primary) + Local GitLab (development)
3. **Database:** Supabase (primary) + localStorage (fallback)
4. **Backups:** Dropbox (automated) + Local (manual) + Git (versioned)
5. **Documentation:** Multiple MD files across all platforms

---

## 🛡️ SECURITY ARCHITECTURE

### **Security Layers:**
1. **Private Repositories:** GitHub private + Self-hosted GitLab
2. **Encrypted Communications:** HTTPS everywhere + SSL certificates
3. **Secure Storage:** Environment variables + Encrypted databases
4. **Access Control:** Role-based permissions + Two-factor auth
5. **Healthcare Compliance:** HIPAA-compliant data handling
6. **Audit Trails:** Complete logging across all platforms

### **Key Security Features:**
- ✅ **Private Git Repositories** - Source code protected
- ✅ **Self-Hosted GitLab** - Zero external dependencies
- ✅ **Encrypted Webhooks** - Stripe signature verification
- ✅ **Environment Variables** - Secrets stored securely
- ✅ **HTTPS Everywhere** - All communications encrypted
- ✅ **Database Security** - Supabase RLS policies
- ✅ **Local Data Control** - Critical data on local infrastructure

---

## 🚨 DISASTER RECOVERY PROCEDURES

### **If Claude Crashes/Restarts:**
1. **Navigate to project:** `cd /Users/silviomac/wellbe`
2. **Verify project:** `grep "WELLBE-BIOSYNC-2025" CLAUDE.md`
3. **Check systems:** `./check-gitlab-status.sh`
4. **Read documentation:** This file + CLAUDE.md + SYSTEM_STATUS.md
5. **Check recent work:** `git log --oneline -10`

### **If Website Goes Down:**
1. **Check Netlify status:** Visit Netlify dashboard
2. **Check GitLab:** `docker ps | grep gitlab`
3. **Check DNS:** Verify domain configuration
4. **Redeploy:** Push to GitHub triggers auto-deploy

### **If GitLab Server Fails:**
1. **Restart container:** `docker start gitlab`
2. **Check logs:** `docker logs gitlab`
3. **Restore from backup:** Use Dropbox gitlab-backups
4. **Fallback to GitHub:** All code mirrored there

### **If Database Issues:**
1. **Check Supabase status:** Visit dashboard
2. **Use localStorage fallback:** Most systems have local backup
3. **Restore from backup:** Supabase has automatic backups
4. **Check network connectivity:** Verify internet connection

### **If Payment System Fails:**
1. **Check Stripe dashboard:** Verify webhook status
2. **Test webhook endpoint:** Manual webhook testing
3. **Check Netlify functions:** Verify deployment status
4. **Update webhook secret:** If signature verification fails

---

## 📋 SYSTEM HEALTH MONITORING

### **Daily Health Checks:**
```bash
# GitLab server status
./check-gitlab-status.sh

# Website availability
curl -I https://bewelllifestylecenters.com

# Netlify functions
curl -I https://bewelllifestylecenters.com/.netlify/functions/member-lookup

# Git repository status
git status && git remote -v

# Docker container health
export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"
docker ps && docker stats --no-stream gitlab
```

### **Weekly Maintenance:**
- **Backup verification:** Check Dropbox for recent backups
- **Security updates:** Update Docker images and dependencies
- **Performance monitoring:** Review Netlify analytics
- **Database cleanup:** Archive old data if needed
- **Documentation updates:** Keep this file current

---

## 🎯 CONTACT & ACCESS INFORMATION

### **Critical Passwords:**
- **GitLab Root:** `$Be7926570!GITLAB` (after initial setup)
- **GitHub:** [User's existing credentials]
- **Netlify:** [Connected via GitHub OAuth]
- **Stripe:** [User's existing account]
- **Supabase:** [Project-specific credentials]
- **Dropbox:** [App-specific token in environment variables]

### **Support Resources:**
- **GitLab Docs:** https://docs.gitlab.com/
- **Docker Docs:** https://docs.docker.com/
- **Netlify Docs:** https://docs.netlify.com/
- **Stripe Docs:** https://stripe.com/docs
- **Supabase Docs:** https://supabase.com/docs

### **Emergency Contacts:**
- **Domain Registrar:** [Check domain settings]
- **Hosting Provider:** Netlify support
- **Payment Processor:** Stripe support
- **Cloud Storage:** Dropbox support

---

## 🏆 BUSINESS CONTINUITY PLAN

### **Priority Recovery Order:**
1. **Website Functionality** (Revenue-critical)
2. **Payment Processing** (Revenue-critical) 
3. **Member Portal** (Customer service)
4. **Staff Dashboards** (Operations)
5. **Development Environment** (Feature development)
6. **Analytics & Reporting** (Business intelligence)

### **Recovery Time Objectives:**
- **Website:** < 15 minutes (auto-deploy from GitHub)
- **Payment Processing:** < 30 minutes (webhook restoration)
- **GitLab Server:** < 45 minutes (container restart)
- **Complete System:** < 2 hours (full restoration)

### **Data Recovery:**
- **Code:** Available on GitHub + GitLab + Dropbox
- **Customer Data:** Stripe maintains records
- **Task Data:** Supabase automatic backups
- **Configuration:** Environment variables documented
- **Documentation:** This file + multiple backup locations

---

## ✅ VERIFICATION CHECKLIST

**After any system change or recovery, verify:**
- [ ] Website loads: https://bewelllifestylecenters.com
- [ ] Payment links work (test mode)
- [ ] Member portal login functions
- [ ] Staff dashboards accessible
- [ ] GitLab server responding: http://localhost
- [ ] Docker container running: `docker ps | grep gitlab`
- [ ] Git repositories accessible
- [ ] Backups recent and complete
- [ ] All documentation updated

---

**🔒 THIS DOCUMENT CONTAINS COMPLETE SYSTEM RECOVERY INFORMATION**  
**📅 UPDATE AFTER ANY MAJOR SYSTEM CHANGES**  
**🎯 UNIQUE IDENTIFIER: WELLBE-BIOSYNC-2025**

---

*Last Updated: July 8, 2025*  
*Next Review: July 15, 2025*