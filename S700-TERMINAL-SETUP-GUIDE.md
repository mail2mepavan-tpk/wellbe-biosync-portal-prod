# S700 Terminal Setup Guide for Be Well Kiosk

## 🚀 Quick Fix Applied (November 7, 2025)

### 1. Content Security Policy (CSP) Fix
- **File**: `/_headers`
- **Changes**: Added to `connect-src` directive:
  - `https://*.stripe-terminal-local-reader.net:4443` - for HTTPS connections
  - `wss://*.stripe-terminal-local-reader.net` - for WebSocket connections
- **Purpose**: Allows browser to connect to S700 readers on local network via both HTTPS and WebSocket protocols

### 2. Connection Token Endpoint Fix
- **File**: `/netlify/functions/stripe-terminal-connection-token.js`
- **Changes**:
  - Updated location IDs to match production values
  - Added support for both uppercase and lowercase location names
  - Now accepts locationId parameter directly from kiosk

### 3. Current Location IDs (Production)
```javascript
Birmingham: 'tml_GPj1XgZmFrO9Yn'
Berkley: 'tml_GPj1tQJXTDoUNt'
UWM: 'tml_GPj17AJ781btoy'
```

## 🔧 S700 Setup Requirements

### Prerequisites
1. **S700 Reader**: Must be powered on and connected to same network as kiosk
2. **Network**: Both kiosk and S700 must be on same subnet
3. **Stripe Dashboard**: S700 must be registered to correct location

### Network Configuration
1. **S700 IP Address**: Usually `192.168.1.x` (check on device)
2. **Port**: 4443 (HTTPS)
3. **Firewall**: Must allow connections between kiosk and S700

## 🎯 Testing the Connection

### 1. Deploy Changes
```bash
git add .
git commit -m "Fix S700 Terminal CSP and location IDs"
git push
```

### 2. Clear Browser Cache
- Hard refresh: Cmd+Shift+R (Mac) or Ctrl+Shift+F5 (PC)
- Clear site data in Developer Tools

### 3. Check Console
Look for these success messages:
- `✅ Kiosk Stripe libraries loaded successfully`
- `✅ Terminal created, discovering readers...`
- `✅ Successfully connected to S700: [reader name]`

### 4. Common Error Messages
- **"No readers found"**: S700 not on network or wrong location
- **"CSP blocked"**: Clear cache, headers not updated yet
- **"401 Unauthorized"**: Wrong Stripe keys or location ID

## 📱 Using the S700

### Payment Flow
1. Customer taps "Checkout" on kiosk
2. Enters name (or skips for guest)
3. Selects "Tap, Insert or Swipe Card"
4. Terminal shows payment amount
5. Customer uses card on S700
6. Payment processes and receipt prints

### Supported Payment Methods
- ✅ Tap (contactless cards, Apple Pay, Google Pay)
- ✅ Insert (chip cards)
- ✅ Swipe (magnetic stripe)
- ✅ Mobile wallets

## 🚨 Troubleshooting

### S700 Not Connecting
1. **Check Network**:
   - S700 and kiosk on same network?
   - Can you ping S700 IP from kiosk machine?
   
2. **Check Registration**:
   - Log into Stripe Dashboard
   - Go to Terminal → Readers
   - Verify S700 shows at correct location
   
3. **Check Browser**:
   - Open Developer Tools (F12)
   - Look for CSP errors in console
   - Check Network tab for failed requests

### Payment Failures
1. **Amount too low**: Minimum $0.50
2. **Card declined**: Try different card
3. **Network timeout**: Check connection stability

## 🔐 Security Notes

- S700 connections are encrypted (HTTPS)
- Each session requires new connection token
- Payment data never touches kiosk browser
- PCI compliance maintained through Stripe

## 📞 Support Contacts

- **Stripe Terminal Support**: support@stripe.com
- **S700 Hardware Issues**: Contact device manufacturer
- **Integration Issues**: Check console logs first

## 🎉 Success Indicators

When everything is working:
1. Green "S700 Reader Connected" badge appears
2. No CSP errors in console
3. Card reader responds to tap/insert/swipe
4. Payments process successfully
5. Receipts print automatically

---

**Last Updated**: November 7, 2025
**Version**: 3.9.39
**Status**: CSP and location IDs fixed, pending deployment and testing