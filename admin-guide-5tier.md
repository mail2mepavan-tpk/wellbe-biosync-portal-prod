# 👥 Be Well 5-Tier Permission System - Admin Guide

## 🎯 Quick Reference

### Role Hierarchy (Highest to Lowest)
1. **🔴 Administrative** (Tier 5) - Full system control
2. **🟠 Management** (Tier 4) - Operational oversight  
3. **🟢 General Employee** (Tier 3) - Standard staff
4. **🔵 Accounting** (Tier 2) - Financial access only
5. **🟤 IT Support** (Tier 1) - Technical access only

### 🚀 Quick Actions
- **Assign Role**: Staff Management → Select User → Change Role
- **View Permissions**: Staff Management → Role Permissions
- **Check Audit Log**: Admin Tools → Audit Logs
- **Emergency Stop**: Press `Ctrl+Shift+K` (Kill Switch)

---

## 📋 Role Comparison Chart

| Feature | IT Support | Accounting | General Employee | Management | Administrative |
|---------|------------|------------|------------------|------------|----------------|
| **Patient Check-in** | ❌ | View Only | ✅ | ✅ | ✅ |
| **Financial Data** | ❌ | ✅ | ❌ | ✅ | ✅ |
| **User Management** | ❌ | ❌ | ❌ | Limited | ✅ |
| **Code Access** | ✅ | ❌ | ❌ | Review Only | ✅ |
| **Reports** | Tech Only | Financial | Basic | All | All |
| **Audit Logs** | Own Only | Financial | ❌ | ✅ | ✅ |
| **System Settings** | ❌ | ❌ | ❌ | View Only | ✅ |

---

## 🔐 Detailed Role Permissions

### 1️⃣ IT Support (Technical Staff)
**Purpose**: Maintain website and technical systems without accessing patient/financial data

✅ **CAN:**
- View and propose code changes
- Access error logs and system status
- Submit technical proposals
- View technical documentation
- Access IT tools and diagnostics

❌ **CANNOT:**
- View patient information
- Access financial data
- Manage users
- Approve proposals
- View general audit logs

**Typical Users**: Web developers, IT contractors, technical support

---

### 2️⃣ Accounting (Financial Staff)
**Purpose**: Handle financial reporting and billing without system administration

✅ **CAN:**
- View all financial reports
- Export accounting data
- Access patient billing info
- Generate financial reports
- View financial audit logs

❌ **CANNOT:**
- Modify patient records
- Access technical systems
- Manage users
- Change system settings
- View non-financial data

**Typical Users**: Bookkeepers, accountants, billing staff

---

### 3️⃣ General Employee (Standard Staff)
**Purpose**: Day-to-day operations and patient interaction

✅ **CAN:**
- Check in patients
- Manage appointments
- Access knowledge base
- Use inventory system
- Create tasks and notes

❌ **CANNOT:**
- View financial reports
- Access user management
- See audit logs
- Modify system settings
- Access technical tools

**Typical Users**: Front desk, medical assistants, general staff

---

### 4️⃣ Management (Supervisors)
**Purpose**: Oversee operations and staff

✅ **CAN:**
- Everything General Employees can do
- View all reports
- Manage staff (Tier 3 and below)
- Review IT proposals
- Access audit logs
- Export data

❌ **CANNOT:**
- Manage IT/Accounting roles
- Change system settings
- Access code directly
- Delete audit logs
- Modify database

**Typical Users**: Office managers, supervisors, team leads

---

### 5️⃣ Administrative (Super Admin)
**Purpose**: Complete system control and oversight

✅ **CAN DO EVERYTHING**, including:
- Manage all user roles
- System configuration
- Database management
- Override any restriction
- Emergency controls
- Full audit access

**Typical Users**: Owners, system administrators

---

## 🎮 How to Manage Roles

### Assigning a Role
1. Navigate to **Staff Management**
2. Find the user (search or browse)
3. Click **Edit** next to their name
4. Select new role from dropdown
5. Click **Save Changes**
6. Confirm the change

### Important Rules
- You can only manage users at lower tiers
- Changes are logged in audit system
- Users are logged out when role changes
- Always verify role after assignment

### Best Practices
✅ **DO:**
- Assign lowest necessary role
- Review roles quarterly
- Document role changes
- Use Management role for supervisors

❌ **DON'T:**
- Give Administrative to non-owners
- Share login credentials
- Bypass role restrictions
- Ignore security alerts

---

## 🚨 Emergency Procedures

### Kill Switch Activation
**When to use**: Critical security breach, data corruption, system malfunction

**How to activate**:
1. Press `Ctrl+Shift+K`
2. Confirm activation
3. Enter reason
4. System reverts to 3-tier immediately

**What happens**:
- All 5-tier features disabled
- Active sessions terminated
- Users forced to re-login
- Administrators notified
- Recovery snapshot created

### Rollback Procedure
If 5-tier system causes issues:

1. **Immediate**: Activate kill switch
2. **Investigate**: Check audit logs
3. **Fix**: Address the issue
4. **Test**: Verify fix on staging
5. **Re-enable**: Deactivate kill switch

---

## 📊 Common Scenarios

### Scenario 1: New Employee Starts
```
Role: General Employee
Steps: Create account → Assign General Employee → Provide training
```

### Scenario 2: Promoting to Supervisor
```
Current: General Employee
New Role: Management
Steps: Edit user → Change to Management → Notify user
```

### Scenario 3: Contractor IT Access
```
Role: IT Support
Steps: Create limited account → Set IT Support → Monitor proposals
```

### Scenario 4: Accountant Access
```
Role: Accounting
Steps: Create account → Assign Accounting → Limit to financial
```

---

## ❓ FAQ

**Q: Can I create custom roles?**
A: Not in the 5-tier system. Use the predefined tiers.

**Q: User can't access expected feature?**
A: Check their role and compare to permission chart above.

**Q: How to see who changed a role?**
A: Check Audit Logs → Filter by "permission_change"

**Q: Can users have multiple roles?**
A: No, one role per user. Choose the highest needed.

**Q: What if I assign wrong role?**
A: Change it immediately. All changes are logged.

---

## 🔍 Troubleshooting

### User sees "Access Denied"
1. Verify their role is correct
2. Check feature flag is enabled
3. Have them logout/login
4. Check audit logs for errors

### Role change not taking effect
1. User must logout and login
2. Clear browser cache
3. Check for kill switch activation
4. Verify in user management

### Can't assign certain roles
1. Check your own role level
2. Can't assign equal/higher tiers
3. Administrative only can assign all

---

## 📱 Quick Contact

**Technical Issues**: Contact IT Support role users
**Permission Questions**: Contact your Manager
**Emergency**: Use kill switch, then call Silvio

---

*Last Updated: January 26, 2025*
*Version: 1.0*