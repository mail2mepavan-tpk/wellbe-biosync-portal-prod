# 🚨 EMERGENCY RECOVERY GUIDE - BE WELL SYSTEMS
**QUICK REFERENCE FOR SYSTEM RESTORATION**

## 🎯 MAGIC RECOVERY COMMANDS

### **Step 1: Navigate to Project**
```bash
cd /Users/silviomac/wellbe
```

### **Step 2: Verify Correct Project**
```bash
grep "WELLBE-BIOSYNC-2025" CLAUDE.md
```
**Expected Output:** Should find the unique project identifier

### **Step 3: Check All Systems**
```bash
# Website status
curl -I https://bewelllifestylecenters.com

# GitLab server
./check-gitlab-status.sh

# Docker containers
export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"
docker ps

# Git repositories
git status && git remote -v

# Recent changes
git log --oneline -10
```

## 🔧 COMMON FIXES

### **If Website is Down:**
```bash
# Check Netlify deployment
# Visit: https://app.netlify.com
# Trigger redeploy from GitHub
```

### **If GitLab Server Won't Start:**
```bash
export PATH="/Applications/Docker.app/Contents/Resources/bin:$PATH"
docker start gitlab
# Wait 5 minutes, then check:
./check-gitlab-status.sh
```

### **If Docker Desktop Not Running:**
```bash
open /Applications/Docker.app
# Wait for Docker to start, then retry GitLab commands
```

## 📁 CRITICAL FILES TO READ

1. **COMPLETE_SYSTEM_ARCHITECTURE_BACKUP.md** - This file (comprehensive)
2. **CLAUDE.md** - Project status and current state
3. **SYSTEM_STATUS.md** - Operational status
4. **SECURE_GIT_SETUP.md** - GitLab server setup guide

## 🔑 KEY INFORMATION

### **Platforms:**
- **Website:** https://bewelllifestylecenters.com (Netlify)
- **GitHub:** https://github.com/scozzetto/wellbe-biosync-portal (Private)
- **GitLab:** http://localhost (Docker container)
- **Dropbox:** /Apps/bewellbe-data-sync/bewellbe-data/

### **Docker Container:**
- **Name:** gitlab
- **ID:** e22574eb794e
- **Status Check:** `docker ps | grep gitlab`

### **Backup Locations:**
- **Dropbox:** Automated backups every 30 minutes
- **GitHub:** Private repository backup
- **GitLab:** Self-hosted secure repository
- **Local:** ~/gitlab-server/ directory

## 🎯 TELL CLAUDE THIS TO RECOVER CONTEXT:

*"Find everything you need to know about the Be Well LifeStyle Centers webpage and catch yourself back up to speed. We have GitHub (private), GitLab self-hosted server, Netlify hosting, Stripe payments, Supabase database, and Dropbox backups. Check COMPLETE_SYSTEM_ARCHITECTURE_BACKUP.md and CLAUDE.md for full context."*

## 📞 IF ALL ELSE FAILS:
1. Read COMPLETE_SYSTEM_ARCHITECTURE_BACKUP.md (this directory)
2. Check Dropbox: /Apps/bewellbe-data-sync/bewellbe-data/latest-backup
3. GitHub repository: https://github.com/scozzetto/wellbe-biosync-portal
4. Contact Netlify/Stripe support if needed

**🏆 BUSINESS CONTINUES - ALL SYSTEMS HAVE REDUNDANCY**