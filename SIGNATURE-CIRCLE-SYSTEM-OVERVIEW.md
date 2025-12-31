# Signature Circle System Overview

## Dual-Purpose QR Code System

Each member receives ONE QR code that serves TWO functions:

### 1. **Payment Card (In-Office Use)**
When scanned at Be Well locations:
- Identifies the member
- Applies automatic 10% discount to all services
- Deducts payment from their Signature Circle balance
- Auto-reloads $25 when balance drops below $25
- Works exactly like a gift card but with perpetual benefits

### 2. **Referral/Affiliate Link (Sharing)**
When shared with friends:
- QR code contains URL: `https://bewelllifestylecenters.com/join-signature-circle?ref=BSC-XXXX-XXXX`
- Friend scans/clicks → Goes to signup page with referral pre-filled
- Friend joins → Both parties get $10 credit
- Friend gets their own unique QR code to continue the chain
- Single-level referral (no multi-level/pyramid structure)

## System Flow

### A. Member Signup Flow
1. **New member signs up** (with or without referral code)
   - Creates account in master_patients table
   - Generates unique ID: `BSC-XXXX-XXXX`
   - Creates linked gift card with same ID
   - If referred: Both parties get $10 credit

2. **Member receives QR code** containing:
   ```
   Data: https://bewelllifestylecenters.com/join-signature-circle?ref=BSC-XXXX-XXXX
   ```

### B. In-Office Payment Flow
1. **Member shows QR code** at checkout
2. **Staff scans with POS system**
3. **System recognizes** Signature Circle member
4. **Applies 10% discount** automatically
5. **Deducts from balance**
6. **Auto-reload triggers** if balance < $25

### C. Referral Flow
1. **Member shares QR code** (or link) with friend
2. **Friend scans/clicks** → Signup page with referral tracked
3. **Friend completes signup**
4. **Both get $10 credit** added to their accounts
5. **Friend gets their own QR** to share

## Technical Implementation

### Database Structure
```sql
master_patients table additions:
- signature_circle_id (BSC-XXXX-XXXX)
- signature_circle_status (active/inactive)
- signature_circle_referrer_id (who referred them)
- signature_circle_auto_reload (boolean)
- etc.

gift_cards table:
- Uses signature_circle_id as card_number
- card_type = 'signature_circle'
- Tracks balance and transactions

signature_circle_referrals table:
- Tracks who referred whom
- Credits applied
- Referral dates
```

### QR Code Generation
- Library: QRCode.js
- Data format: Full URL (not just ID)
- Size: 200x200px
- Colors: Be Well green (#3e5b3d)

### POS Integration Points
1. **Scanner reads QR** → Extracts BSC-XXXX-XXXX
2. **Looks up in gift_cards** table
3. **Applies 10% discount** before processing
4. **Processes payment** from card balance
5. **Triggers auto-reload** if needed

### Security Considerations
- Unique IDs are cryptographically random
- Cannot guess or enumerate IDs
- Referral credits only apply once per new member
- Auto-reload requires saved payment method (Stripe)

## Key Benefits
1. **Simplicity**: One QR code for everything
2. **Viral Growth**: Every member becomes an affiliate
3. **Recurring Revenue**: Auto-reload keeps funds flowing
4. **Customer Loyalty**: 10% discount encourages regular visits
5. **Easy Sharing**: QR code works digitally or printed

## Implementation Checklist
- [x] Database schema designed
- [x] Member dashboard created
- [x] Signup/referral page built
- [ ] POS system integration
- [ ] Stripe auto-reload setup
- [ ] Staff training materials
- [ ] Member onboarding flow
- [ ] QR code scanner testing