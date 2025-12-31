# BE WELL STAFF LOGIN CREDENTIALS
**Updated:** July 26, 2025  
**Version:** v3.4.1

## 🔐 WORKING LOGIN CREDENTIALS

### Management Level Access:
1. **Admin Account**
   - Username: `admin`
   - Password: `750Shelby`
   - Role: Management (full access)

2. **Silvio Account**
   - Username: `silvio`
   - Password: `$Be7926570`
   - Role: Management (full access)

3. **SJC543 Account** (FIXED)
   - Username: `sjc543`
   - Password: `$Silco6$7`
   - Role: Management (full access)

### Admin Level Access:
1. **Birmingham Front Desk**
   - Username: `bhamfront`
   - Password: `$Be7926570`
   - Role: Admin (operations access)

## 🔧 WHAT WAS FIXED
The login issue was caused by staff-auth.html using hardcoded credentials that didn't include sjc543. The fix:
1. Updated staff-auth.html to use auth-system.js authentication first
2. Added sjc543 to the fallback hardcoded accounts
3. Both auth-system.js and staff-auth.html now recognize sjc543

## 📋 ACCESS LEVELS

### Management Role:
- Full access to all systems
- Can create/edit/delete users
- Access to all reports and analytics
- All administrative functions

### Admin Role:
- Access to operational systems
- Front desk management
- Inventory management
- Task management
- Cannot modify user accounts

## 🚨 TROUBLESHOOTING

If login still fails:
1. Clear browser cache and cookies
2. Try in incognito/private browsing mode
3. Check browser console for errors (F12)
4. Ensure JavaScript is enabled

## 💡 LOGIN URL
https://bewelllifestylecenters.com/staff-auth.html

**Note:** These credentials are for the staff portal only. Member login uses email-only authentication.