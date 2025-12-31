# Be Well Authentication System Update

This update transforms the Be Well authentication system from using hardcoded users to pulling from the Supabase database, and adds password reset functionality.

## Changes Made

### 1. Database Updates
- Created `members` table to store member users
- Created `password_reset_tokens` table for password reset functionality
- Updated staff authentication to use database instead of hardcoded values

### 2. Authentication Function Updates
**File: `/netlify/functions/secure-auth-with-logging.js`**
- Removed all hardcoded users
- Now queries Supabase for both staff and member authentication
- Added password reset endpoints
- Maintains all existing logging functionality

### 3. Login Page Updates
**File: `/secure-login.html`**
- Added password visibility toggle (eye icon) to password fields
- Added "Forgot password?" link for staff login
- Included Font Awesome for icons

### 4. New Password Reset Pages
**File: `/password-reset.html`**
- Request password reset form
- Allows selection of account type (staff/member)
- In development mode, displays the reset link (in production, this would be emailed)

**File: `/reset-password.html`**
- Password reset confirmation page
- Validates token from URL
- Enforces strong password requirements
- Shows password visibility toggles

### 5. Staff Management Updates
**File: `/secure-staff-management.html`**
- Added password visibility toggle to password change field

### 6. Client Library Updates
**File: `/secure-auth-client.js`**
- Added `resetPassword()` method
- Added `confirmPasswordReset()` method

## Database Setup Instructions

1. Run the main authentication update SQL:
```sql
-- Run in Supabase SQL Editor
-- File: supabase-auth-update.sql
```

2. After the initial setup, you'll need to update the staff passwords. The placeholder hashes in the SQL need to be replaced with actual bcrypt hashes of the passwords.

## Password Requirements

The new password reset system enforces:
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter  
- At least one number
- At least one special character (!@#$%^&*)

## Default Credentials

**Staff Accounts:**
- Username: `admin`, Password: `750Shelby`
- Username: `silvio`, Password: `$Be7926570`
- Username: `bhamfront`, Password: `$Be7926570`
- Username: `sjc543`, Password: `$Silco6$7`

**Member Accounts (email-only login):**
- `test@bewell.com`
- `silvio@bewelllifestylecenters.com`
- `test321@stripetest.ca`

## Password Reset Flow

1. User clicks "Forgot password?" on login page
2. User enters account type and email
3. System generates a secure token (expires in 1 hour)
4. In development: Link is displayed on screen
5. In production: Link would be emailed to user
6. User clicks link and sets new password
7. Password is updated in database

## Security Features

- All passwords are hashed using bcrypt (10 rounds)
- Password reset tokens expire after 1 hour
- Tokens are single-use only
- All authentication attempts are logged
- JWT tokens for session management

## Migration Notes

When deploying:
1. Run the SQL scripts in Supabase
2. Deploy the updated Netlify function
3. Deploy the updated HTML files
4. Test authentication with existing credentials
5. Test password reset functionality

## Future Enhancements

- Email integration for password reset links
- Two-factor authentication
- Password strength meter
- Account lockout after failed attempts
- Remember me functionality