# Be Well Reserve™ Wallet System - Staff Training Guide

## Table of Contents
1. [Overview](#overview)
2. [Common Scenarios](#common-scenarios)
3. [PIN Management](#pin-management)
4. [Handling Locked Cards](#handling-locked-cards)
5. [Making Adjustments](#making-adjustments)
6. [Reversing Transactions](#reversing-transactions)
7. [Troubleshooting](#troubleshooting)
8. [Security Best Practices](#security-best-practices)

---

## Overview

The Be Well Reserve™ wallet system allows patients to store and use credits for services. Each patient can have a Reserve card with a 4-digit PIN for security.

**Key Points:**
- Cards start with 6034 (production) or 7034 (testing)
- PINs are 4 digits
- 5 wrong PIN attempts = 30-minute lockout
- All actions are logged for security

---

## Common Scenarios

### 1. Patient Forgot Their PIN
**Solution**: Reset their PIN in the Master Patient Database

**Steps:**
1. Go to Master Patient Database
2. Search for the patient
3. Click "Wallet Info" button
4. Click "Reset PIN"
5. Have patient enter new 4-digit PIN twice
6. Click "Update PIN"

**What to tell the patient**: "I can help you reset your PIN right now. You'll need to choose a new 4-digit PIN."

### 2. Card Shows "Temporarily Locked"
**Cause**: 5 wrong PIN attempts

**Solution**: Wait 30 minutes OR reset PIN

**What to tell the patient**: "Your card has been temporarily locked for security after too many incorrect PIN attempts. It will unlock automatically in 30 minutes, or I can reset your PIN now."

### 3. Patient Says They Were Charged Wrong Amount
**Solution**: Use the adjustment tool

**Steps:**
1. Go to Wallet Adjustments
2. Search for patient's wallet
3. Select adjustment type (Add Credit for refund)
4. Enter amount and detailed reason
5. Submit adjustment

**What to tell the patient**: "I can correct that for you right away. Let me add the credit back to your account."

---

## PIN Management

### Setting a New PIN
- Must be exactly 4 digits
- Cannot be sequential (1234, 4321)
- Patient should memorize it
- We cannot retrieve forgotten PINs

### PIN Security Rules
- ✅ DO: Have patient enter PIN privately
- ✅ DO: Look away when they type
- ❌ DON'T: Write down their PIN
- ❌ DON'T: Say PIN out loud
- ❌ DON'T: Use obvious PINs (0000, 1111)

### After 4 Failed Attempts
**Warning appears**: "One more incorrect attempt will lock this card"
- Advise patient to be certain of PIN
- Offer to reset if they're unsure

---

## Handling Locked Cards

### Temporary Lock (30 minutes)
**When it happens**: After 5 wrong PIN attempts

**Options**:
1. **Wait it out**: Card unlocks automatically after 30 minutes
2. **Reset PIN**: Immediate solution, creates new PIN

### Checking Lock Status
In Master Patient Database:
- Look for "🔒 LOCKED" indicator
- Shows time until unlock
- Shows retry count (X/5 attempts)

### What Patients See
- "This card is temporarily locked due to too many invalid attempts. Please contact the front desk."

---

## Making Adjustments

### When to Make Adjustments
- Service compensation
- Price corrections
- Promotional credits
- Refunds/returns
- Fixing errors

### Adjustment Limits
- Maximum single adjustment: $500
- All adjustments are logged
- Requires detailed reason

### Best Practices
1. Always document WHY
2. Be specific in notes
3. Double-check amounts
4. Verify patient identity

### Common Adjustment Reasons
- **Service Compensation**: "Long wait time - $25 credit"
- **Price Match**: "Matched competitor price - $15 adjustment"
- **Refund**: "Cancelled appointment - full refund"
- **Error Correction**: "Duplicate charge - reversing $50"

---

## Reversing Transactions

### When to Reverse
- Duplicate charges
- Wrong patient charged
- Cancelled services
- Processing errors

### How to Reverse
1. Go to Transaction History
2. Find the transaction (last 24 hours only)
3. Click "Reverse" button
4. Confirm the action

### Important Notes
- Creates opposite transaction
- Original transaction stays in history
- Both show in reports
- Cannot reverse a reversal

---

## Troubleshooting

### "Invalid card number or PIN"
**Possible causes:**
1. Wrong PIN entered
2. Card not active
3. Card doesn't exist

**Check**: Patient record for correct card number

### "Card not active"
**Causes:**
- Card blocked
- Card replaced
- Never activated

**Solution**: Check wallet status in Master Patient Database

### Balance Doesn't Look Right
**Steps:**
1. Check Transaction History
2. Look for recent adjustments
3. Verify last few transactions
4. Make adjustment if needed

### Can't Find Patient's Wallet
**Check:**
- Spelling of name
- Phone number search
- Email search
- Ask for card number

---

## Security Best Practices

### Daily Procedures
1. **Start of Day**: Review locked accounts
2. **Throughout Day**: Monitor failed attempts
3. **End of Day**: Check adjustment report

### Red Flags to Watch For
- Multiple locked cards from same device
- Unusual adjustment patterns
- Large adjustment amounts
- Repeated PIN resets

### Protecting Patient Data
- Never share card numbers
- Don't write down PINs
- Lock your screen when away
- Log out at end of shift

### If You Suspect Fraud
1. Do NOT confront anyone
2. Document what you observed
3. Notify manager immediately
4. Preserve all records

### Password Security
- Change password every 90 days
- Use strong passwords
- Don't share login credentials
- Report suspicious activity

---

## Quick Reference Card

### Common Tasks
| Task | Where to Go | Quick Steps |
|------|------------|-------------|
| Reset PIN | Master Patient Database | Find patient → Wallet Info → Reset PIN |
| Make adjustment | Wallet Adjustments | Search wallet → Enter amount → Add reason |
| Check balance | Master Patient Database | Find patient → View wallet balance |
| Reverse charge | Transaction History | Find transaction → Click Reverse |
| View auth attempts | Transaction History | Check recent failed logins |

### Error Messages
| Patient Sees | What It Means | Your Action |
|--------------|---------------|-------------|
| "Invalid card number or PIN" | Wrong PIN or card issue | Check retry count, offer reset |
| "Card temporarily locked" | 5 failed attempts | Reset PIN or wait 30 min |
| "Card not active" | Blocked/replaced card | Check wallet status |

### Important Numbers
- Max PIN attempts: 5
- Lockout duration: 30 minutes
- Max adjustment: $500
- Reversal window: 24 hours

---

## Training Checklist

Before working with wallets, ensure you can:

- [ ] Reset a patient's PIN
- [ ] Make an adjustment with proper documentation
- [ ] Find and reverse a transaction
- [ ] Explain the lockout policy to patients
- [ ] Identify security red flags
- [ ] Access transaction history
- [ ] Search for patients by name/phone/email

---

**Remember**: When in doubt, ask a manager. It's better to double-check than to make an error with patient funds.

**For Technical Support**: Contact IT support with:
- Patient name (not card number)
- Time of issue
- Error message seen
- Steps already tried