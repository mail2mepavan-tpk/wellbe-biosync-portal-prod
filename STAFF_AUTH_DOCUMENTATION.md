# Be Well Staff Authentication System - Complete Documentation

## 🎯 Overview

The Be Well authentication system has been unified to ensure all staff can login immediately after creation. This document explains how the system works and how to manage staff.

## 🔐 How Authentication Works

1. **Database-First**: All authentication checks the Supabase database
2. **Bcrypt Hashing**: All passwords are hashed using bcrypt before storage
3. **Immediate Access**: Staff can login as soon as they're created
4. **Unified System**: No more localStorage-only users or disconnected systems

## 📋 Managing Staff

### Creating New Staff

1. Go to `/manage-staff-unified.html`
2. Fill in the form:
   - **Username**: Lowercase only, no spaces (e.g., `johndoe`)
   - **Password**: Minimum 6 characters
   - **Email**: Optional, defaults to `username@bewelllifestylecenters.com`
   - **Full Name**: Optional, defaults to username
   - **Role**: Choose from staff, admin, or management
3. Click "Create Staff Member"
4. Staff can login immediately at `/secure-login.html`

### Editing Staff

1. Click "Edit" next to any staff member
2. Update their information (username cannot be changed)
3. Leave password blank to keep current password
4. Click "Update Staff Member"

### Deleting Staff

1. Click "Delete" next to any staff member
2. Confirm the deletion
3. Staff is soft-deleted (marked inactive, not removed)

## 🔧 Troubleshooting

### Staff Can't Login

1. **Check Username**: Must be exact match, all lowercase
2. **Check Password**: Case-sensitive, exact match
3. **Check Active Status**: User must be active
4. **Check Role**: Must be lowercase (staff, admin, or management)

### Use Debug Tools

- **Auth Debug Dashboard**: `/auth-debug-dashboard.html`
- **Test Specific Hash**: `/test-specific-hash.html`
- **Generate Password Hash**: `/fix-password-hash.html`

### Common Issues

1. **"Invalid credentials"**
   - User doesn't exist in database
   - Password is incorrect
   - User is inactive

2. **Role Issues**
   - Role must be lowercase
   - Valid roles: staff, admin, management

3. **Password Hash Issues**
   - Must be bcrypt format ($2a$10$...)
   - Must be 60 characters long
   - Generate using the tools above

## 🚀 Migration from Old System

If you have staff in localStorage from the old system:

1. Go to `/manage-staff-unified.html`
2. Click "Check for Old Staff"
3. Click "Migrate Old Staff"
4. Verify migration success
5. Delete old localStorage data when prompted

## 📊 Database Schema

```sql
CREATE TABLE staff (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    full_name VARCHAR(255),
    role VARCHAR(50) CHECK (role IN ('staff', 'admin', 'management', 'custom')),
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    last_login TIMESTAMP,
    login_attempts INTEGER DEFAULT 0,
    created_by VARCHAR(50)
);
```

## 🔒 Security Best Practices

1. **Strong Passwords**: Enforce minimum 6 characters (consider increasing)
2. **Unique Usernames**: Each staff member needs a unique username
3. **Regular Audits**: Review staff list regularly
4. **Remove Inactive Staff**: Delete accounts for staff who leave
5. **Role-Based Access**: Assign appropriate roles based on responsibilities

## 📝 Quick Reference

### Working Credentials (Already Set Up)
- `admin` / `750Shelby` (management role)
- `bhamfront` / `$Be7926570` (admin role)

### API Endpoints
- **Staff Management**: `/.netlify/functions/staff-management`
- **Authentication**: `/.netlify/functions/secure-auth-with-logging`
- **Password Hash**: `/.netlify/functions/generate-password-hash`

### Key Files
- **Unified Staff Management**: `/manage-staff-unified.html`
- **Login Page**: `/secure-login.html`
- **Debug Tools**: `/auth-debug-dashboard.html`

## ✅ System Status

The authentication system is now:
- ✅ Unified - Single source of truth (Supabase)
- ✅ Secure - Bcrypt password hashing
- ✅ Immediate - Staff can login right after creation
- ✅ Reliable - No more localStorage confusion
- ✅ Debuggable - Comprehensive tools available

## 🆘 Need Help?

1. Check the debug dashboard first
2. Verify user exists in database
3. Ensure role is lowercase
4. Generate fresh password hash if needed
5. Test with known working credentials

Remember: The system is now stable and unified. Any staff created through the manage-staff-unified.html page will be able to login immediately!