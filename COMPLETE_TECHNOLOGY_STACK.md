# 🛠️ COMPLETE TECHNOLOGY STACK - BE WELL LIFESTYLE CENTERS
**Date:** July 9, 2025  
**Project ID:** WELLBE-BIOSYNC-2025  
**Purpose:** Complete inventory of all supporting technologies and their roles

---

## 🌐 **PRIMARY WEBSITE & HOSTING**

### **1. NETLIFY** 
**Role:** Main website hosting and deployment platform
**URL:** https://bewelllifestylecenters.com
**Purpose:**
- Hosts all HTML/CSS/JS files globally via CDN
- Runs 10+ serverless functions for business operations
- Automatic deployment from GitHub commits
- Domain management with SSL/TLS certificates
- Environment variables storage for API keys

**Key Features:**
- Zero-downtime deployments
- Global CDN for fast loading
- Form handling and submissions
- Custom domain with bewelllifestylecenters.com
- Branch previews for testing

---

## 💾 **CODE MANAGEMENT & VERSION CONTROL**

### **2. GITHUB**
**Role:** Primary code repository and version control
**URL:** https://github.com/scozzetto/wellbe-biosync-portal
**Purpose:**
- Stores all source code (private repository)
- Tracks all changes and history
- Triggers automatic Netlify deployments
- Dependabot security scanning
- Branch protection for main branch

**Key Features:**
- Private repository for healthcare data security
- Automatic vulnerability scanning
- Integration with Netlify for CI/CD
- Complete commit history and rollback capability

### **3. DOCKER DESKTOP**
**Role:** Container platform for self-hosted services
**Version:** Docker Desktop for Apple Silicon
**Purpose:**
- Runs GitLab CE server locally
- Provides isolated environment for development
- Container management and monitoring
- Local testing environment

**Key Features:**
- Apple Silicon (ARM64) optimized
- Container orchestration
- Volume management for persistent data
- Resource monitoring and limits

### **4. GITLAB CE (SELF-HOSTED)**
**Role:** Secondary secure code repository
**URL:** http://localhost (Docker container)
**Purpose:**
- Complete independence from external Git services
- Enterprise-grade security for healthcare data
- HIPAA compliant source code storage
- Audit trails and activity logging
- CI/CD pipeline capabilities

**Key Features:**
- Docker container ID: e22574eb794e
- Complete privacy (no external access)
- Enterprise security features
- Automated backups
- Issue tracking and project management

---

## ☁️ **CLOUD STORAGE & BACKUP**

### **5. DROPBOX**
**Role:** Automated backup and cloud storage
**App:** bewellbe-data-sync
**Purpose:**
- Automated backups every 30 minutes
- Complete project file synchronization
- Session and conversation backups
- Git repository state preservation
- Recovery documentation storage

**Key Features:**
- Automated backup scripts
- File versioning and history
- Cross-platform access
- Disaster recovery capabilities
- API integration for automation

---

## 🗄️ **DATABASE & BACKEND SERVICES**

### **6. SUPABASE**
**Role:** Cloud database and real-time services
**Purpose:**
- Task management system database
- Staff authentication and user management
- Real-time synchronization across devices
- Member data storage and management
- Secure API endpoints

**Key Features:**
- PostgreSQL database
- Real-time subscriptions
- Row-level security (RLS)
- Automatic backups
- API auto-generation

### **7. STRIPE**
**Role:** Payment processing and subscription management
**Purpose:**
- Processes all membership payments
- Manages subscription tiers and billing
- Webhook integration for payment events
- Customer data and payment history
- Secure payment link generation

**Key Features:**
- PCI compliant payment processing
- 4 membership tiers ($149, $299, $499, $799)
- Webhook event processing
- Customer portal integration
- Fraud detection and prevention

---

## 🔧 **DEVELOPMENT & AUTOMATION TOOLS**

### **8. SQUARE**
**Role:** Appointment booking and café integration
**Purpose:**
- Online appointment scheduling
- Café ordering system
- Payment processing for services
- Customer management
- Integration with website booking forms

**Key Features:**
- Embedded booking widgets
- Payment processing
- Customer notifications
- Calendar synchronization
- Reporting and analytics

### **9. FORMASSEMBLY**
**Role:** Advanced form processing and lead capture
**Purpose:**
- Complex form handling
- Lead qualification and routing
- Data validation and processing
- Integration with CRM systems
- HIPAA compliant form submissions

**Key Features:**
- Conditional logic forms
- Data encryption
- Salesforce integration
- Email notifications
- Form analytics

---

## 🚀 **AUTOMATION & MONITORING**

### **10. AUTOMATED BACKUP SCRIPTS**
**Role:** Continuous data protection
**Location:** /Users/silviomac/wellbe/scripts/
**Purpose:**
- Auto-backup every 30 minutes to Dropbox
- Git repository state preservation
- Session conversation backups
- System health monitoring
- Recovery documentation updates

**Key Scripts:**
- `auto-backup.sh` - Main backup automation
- `session-backup.sh` - Conversation preservation
- `health-check.js` - System monitoring
- `backup-verify.sh` - Backup integrity checking

### **11. NETLIFY FUNCTIONS**
**Role:** Serverless backend processing
**Location:** netlify/functions/
**Purpose:**
- Stripe webhook processing
- Member lookup and authentication
- Database operations
- Salesforce synchronization
- Inventory management

**Key Functions:**
- `stripe-webhook.js` - Payment processing
- `member-lookup.js` - Customer portal
- `dropbox-manager.js` - Backup automation
- `salesforce-sync.js` - CRM integration

---

## 🔐 **SECURITY & COMPLIANCE**

### **12. SSL/TLS CERTIFICATES**
**Role:** Secure communications
**Provider:** Netlify/Let's Encrypt
**Purpose:**
- HTTPS encryption for all traffic
- Secure API communications
- Customer data protection
- PCI compliance for payments

### **13. ENVIRONMENT VARIABLES**
**Role:** Secure credential management
**Storage:** Netlify dashboard
**Purpose:**
- API keys and secrets storage
- Database connection strings
- Third-party service credentials
- Configuration management

**Key Variables:**
- Stripe API keys
- Supabase credentials
- Dropbox access tokens
- Square API credentials

---

## 📊 **ANALYTICS & MONITORING**

### **14. BUILT-IN ANALYTICS**
**Role:** Business intelligence and reporting
**Purpose:**
- Patient retention analytics
- Revenue tracking and reporting
- Appointment flow analysis
- Staff performance metrics
- System usage statistics

**Key Dashboards:**
- Patient Retention Analytics
- Front Desk Dashboard
- Staff Admin Dashboard
- Inventory Management
- Task Management System

### **15. NETLIFY ANALYTICS**
**Role:** Website performance monitoring
**Purpose:**
- Traffic analysis and reporting
- Performance monitoring
- Error tracking and debugging
- Deployment status monitoring
- Function execution metrics

---

## 🔄 **INTEGRATION ECOSYSTEM**

### **16. SALESFORCE (PLANNED)**
**Role:** Customer relationship management
**Purpose:**
- Patient data centralization
- Marketing automation
- Lead tracking and nurturing
- Customer service management
- Business intelligence

### **17. AGENTFORCE (PLANNED)**
**Role:** AI-powered customer service
**Purpose:**
- Automated customer inquiries
- Appointment scheduling assistance
- FAQ and information delivery
- Lead qualification
- 24/7 customer support

---

## 🛡️ **SECURITY ARCHITECTURE SUMMARY**

### **Data Protection Layers:**
1. **Private GitHub Repository** - Source code protection
2. **Self-Hosted GitLab** - Complete data sovereignty
3. **Encrypted Dropbox Storage** - Secure backup storage
4. **Supabase RLS Policies** - Database access control
5. **Netlify Environment Variables** - Secure credential storage
6. **SSL/TLS Encryption** - All communications encrypted
7. **Stripe PCI Compliance** - Payment security
8. **HIPAA Compliance** - Healthcare data protection

### **Backup & Recovery Strategy:**
- **Primary:** GitHub repository
- **Secondary:** Self-hosted GitLab
- **Tertiary:** Dropbox automated backups
- **Quaternary:** Local file system
- **Recovery Time:** < 15 minutes for website restoration

---

## 🎯 **BUSINESS CONTINUITY PLAN**

### **If Any Service Fails:**
1. **Netlify Down** → Deploy from GitHub to alternative host
2. **GitHub Down** → Use self-hosted GitLab repository
3. **Dropbox Down** → Use local backups and GitLab
4. **Supabase Down** → Fall back to localStorage
5. **Stripe Down** → Manual payment processing
6. **Docker Down** → Use GitHub for development

### **Recovery Priority:**
1. Website hosting (revenue-critical)
2. Payment processing (revenue-critical)
3. Database services (operations)
4. Development environment (feature work)
5. Analytics and reporting (business intelligence)

---

## 📋 **MAINTENANCE SCHEDULE**

### **Daily:**
- Automated backups to Dropbox
- System health checks
- GitLab container monitoring

### **Weekly:**
- Security updates review
- Backup integrity verification
- Performance metrics analysis

### **Monthly:**
- Docker image updates
- Dependency security scanning
- Documentation updates

---

**🔒 COMPLETE TECHNOLOGY STACK DOCUMENTED**  
**📅 UPDATE AFTER ANY MAJOR CHANGES**  
**🎯 UNIQUE IDENTIFIER: WELLBE-BIOSYNC-2025**

---

*Last Updated: July 9, 2025*  
*Next Review: July 16, 2025*