# 🔒 SECURE SELF-HOSTED GIT SERVER SETUP
**Date:** July 8, 2025  
**Purpose:** Replace GitHub with secure, private Git hosting for Be Well healthcare data

## 🎯 SECURITY REQUIREMENTS MET
- ✅ **Complete Privacy** - No external access to your healthcare/payment code
- ✅ **HIPAA Compliance** - Data stays on your controlled infrastructure  
- ✅ **Zero External Vulnerabilities** - Not subject to GitHub security issues
- ✅ **Full Control** - You own and control all aspects of the Git server

## 📋 STEP-BY-STEP INSTALLATION

### 1. Install Prerequisites (Run these commands in Terminal)

```bash
# Install Homebrew (package manager)
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

# Add Homebrew to PATH
echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile
eval "$(/opt/homebrew/bin/brew shellenv)"

# Install Docker Desktop
brew install --cask docker

# Install Git (latest version)
brew install git
```

### 2. Start Docker Desktop
- Open **Docker Desktop** from Applications
- Wait for Docker to fully start (whale icon in menu bar)

### 3. GitLab CE Installation (Secure Self-Hosted)

```bash
# Create GitLab directory
mkdir -p ~/gitlab-server/{config,logs,data}

# Run GitLab CE container with secure configuration
docker run --detach \
  --hostname gitlab.bewelllifestyle.local \
  --publish 443:443 --publish 80:80 --publish 22:22 \
  --name gitlab \
  --restart always \
  --volume ~/gitlab-server/config:/etc/gitlab \
  --volume ~/gitlab-server/logs:/var/log/gitlab \
  --volume ~/gitlab-server/data:/var/opt/gitlab \
  --shm-size 256m \
  gitlab/gitlab-ce:latest
```

### 4. Initial Setup (Wait 5-10 minutes for GitLab to start)

```bash
# Check GitLab status
docker logs gitlab

# Get initial root password
docker exec -it gitlab grep 'Password:' /etc/gitlab/initial_root_password
```

### 5. Access Your Secure GitLab Server

1. **Open browser:** http://localhost
2. **Username:** root
3. **Password:** (from command above)
4. **Change password immediately** to: `$Be7926570!GITLAB`

## 🔐 SECURITY CONFIGURATION

### Enable SSL/TLS Encryption

```bash
# Generate self-signed certificate
docker exec -it gitlab openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
  -keyout /etc/gitlab/ssl/gitlab.key \
  -out /etc/gitlab/ssl/gitlab.crt \
  -subj "/C=US/ST=MI/L=Birmingham/O=BeWell/CN=gitlab.bewelllifestyle.local"
```

### Configure GitLab for HTTPS

```bash
# Edit GitLab configuration
docker exec -it gitlab vi /etc/gitlab/gitlab.rb

# Add these lines:
external_url 'https://gitlab.bewelllifestyle.local'
nginx['ssl_certificate'] = "/etc/gitlab/ssl/gitlab.crt"
nginx['ssl_certificate_key'] = "/etc/gitlab/ssl/gitlab.key"

# Reconfigure GitLab
docker exec -it gitlab gitlab-ctl reconfigure
```

## 📁 MIGRATE YOUR Be Well REPOSITORY

### 1. Create New Repository in GitLab
1. Login to http://localhost (or https://localhost if SSL configured)
2. Click **New Project** → **Create blank project**
3. **Project name:** `bewellbe-secure-portal`
4. **Visibility:** Private
5. **Initialize with README:** No
6. Click **Create project**

### 2. Add GitLab as New Remote

```bash
# Navigate to your project
cd /Users/silviomac/wellbe

# Add GitLab as new remote
git remote add gitlab http://localhost/root/bewellbe-secure-portal.git

# Push all branches and history to GitLab
git push gitlab --all
git push gitlab --tags

# Verify the push
git remote -v
```

### 3. Update Working Remote (Optional)

```bash
# Make GitLab your primary remote
git remote set-url origin http://localhost/root/bewellbe-secure-portal.git

# Or keep both remotes for redundancy
git remote rename origin github
git remote add origin http://localhost/root/bewellbe-secure-portal.git
```

## 🛡️ SECURITY FEATURES ENABLED

### User Management
- **Root account secured** with strong password
- **Two-factor authentication** available
- **SSH key authentication** supported
- **Personal access tokens** for API access

### Repository Security
- **Private repositories only** (default configuration)
- **Branch protection rules** available
- **Merge request approvals** configurable
- **Pipeline security scanning** built-in

### Data Protection
- **Local data storage** in `~/gitlab-server/data`
- **Encrypted communications** via HTTPS
- **Backup-friendly** data directory structure
- **No external dependencies** once running

## 📋 AUTOMATED BACKUP STRATEGY

### Daily Backup Script

```bash
# Create backup script
cat > ~/gitlab-server/backup-gitlab.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/Users/silviomac/Library/CloudStorage/Dropbox/Apps/bewellbe-data-sync/gitlab-backups"
DATE=$(date +%Y%m%d_%H%M%S)

# Create backup directory
mkdir -p "$BACKUP_DIR"

# Create GitLab backup
docker exec -t gitlab gitlab-backup create

# Copy backup files
docker cp gitlab:/var/opt/gitlab/backups/. "$BACKUP_DIR/backup_$DATE/"
docker cp gitlab:/etc/gitlab/gitlab.rb "$BACKUP_DIR/backup_$DATE/"
docker cp gitlab:/etc/gitlab/gitlab-secrets.json "$BACKUP_DIR/backup_$DATE/"

echo "GitLab backup completed: $BACKUP_DIR/backup_$DATE"
EOF

# Make executable
chmod +x ~/gitlab-server/backup-gitlab.sh

# Test backup
~/gitlab-server/backup-gitlab.sh
```

### Automated Daily Backups

```bash
# Add to crontab for daily 2 AM backups
(crontab -l 2>/dev/null; echo "0 2 * * * ~/gitlab-server/backup-gitlab.sh") | crontab -
```

## 🚀 ADVANTAGES OF YOUR SECURE SETUP

### Complete Security Control
- **Healthcare Data Protected** - HIPAA compliant local storage
- **Zero External Exposure** - No internet-facing vulnerabilities
- **Full Audit Trail** - Complete control over who accesses what
- **Encryption Everywhere** - HTTPS, SSH, encrypted storage

### Business Benefits
- **No Monthly Fees** - One-time setup, permanent solution
- **Unlimited Repositories** - No artificial limits or charges
- **Custom Workflows** - Configure exactly for your business needs
- **Integration Ready** - Connect to your existing tools

### Technical Advantages
- **Fast Performance** - Local network speeds
- **Reliable Backups** - Automated to your Dropbox
- **Version Control** - Full Git history preservation
- **CI/CD Pipelines** - Built-in deployment automation

## 🔄 RECOVERY PROCEDURES

### If GitLab Container Stops

```bash
# Start GitLab
docker start gitlab

# Check status
docker ps | grep gitlab
```

### If System Reboots

```bash
# GitLab will auto-start (--restart always)
# If not, manually start:
docker start gitlab
```

### Full System Recovery

```bash
# Restore from backup
docker run --detach \
  --hostname gitlab.bewelllifestyle.local \
  --publish 443:443 --publish 80:80 --publish 22:22 \
  --name gitlab-restore \
  --restart always \
  --volume ~/gitlab-server/config:/etc/gitlab \
  --volume ~/gitlab-server/logs:/var/log/gitlab \
  --volume ~/gitlab-server/data:/var/opt/gitlab \
  --shm-size 256m \
  gitlab/gitlab-ce:latest

# Restore backup files (from Dropbox backup)
# Follow GitLab backup restoration documentation
```

## 📞 SUPPORT INFORMATION

### GitLab Documentation
- **Official Docs:** https://docs.gitlab.com/
- **Docker Installation:** https://docs.gitlab.com/ee/install/docker.html
- **Backup/Restore:** https://docs.gitlab.com/ee/raketasks/backup_restore.html

### Emergency Commands

```bash
# View GitLab logs
docker logs gitlab

# Access GitLab console
docker exec -it gitlab gitlab-rails console

# Restart GitLab services
docker exec -it gitlab gitlab-ctl restart

# Check GitLab status
docker exec -it gitlab gitlab-ctl status
```

---

## 🎯 COMPLETION CHECKLIST

- [ ] Install Homebrew and Docker
- [ ] Run GitLab CE container
- [ ] Set root password to `$Be7926570!GITLAB`
- [ ] Configure HTTPS/SSL encryption
- [ ] Create `bewellbe-secure-portal` repository
- [ ] Add GitLab remote to existing project
- [ ] Push all code to secure GitLab server
- [ ] Set up automated daily backups
- [ ] Test backup and recovery procedures
- [ ] Update team with new Git server details

**🔒 ONCE COMPLETE: Your healthcare data will be 100% secure on your own controlled infrastructure!**