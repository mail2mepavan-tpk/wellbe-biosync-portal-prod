# ANTI-ALZHEIMER'S FULL DOCUMENTATION
## Be Well LifeStyle Centers - Complete System Recovery Guide
### Version 3.9.20 - December 4, 2024

---

# 🚨 CRITICAL RECOVERY INFORMATION

## CURRENT SYSTEM STATUS
- **Version**: 3.9.20 (December 4, 2024)
- **Last Major Update**: Business Lab website complete overhaul + Gift card system name-based lookup
- **Working Directory**: `/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/`
- **Backup Created**: complete-system-backup-20241204-[timestamp].tar.gz

## RECENT SESSION WORK (December 4, 2024)

### 1. GIFT CARD SYSTEM COMPLETION ✅
**User Request**: "ok take the easy and safe items and finish them"
**Completed**:
- Gift card lookup by customer name (completely rewritten)
- Bulk gift card creator (1-100 cards with CSV export)
- Gift card reports with analytics
- Gift card data export to CSV
- Staff portal integration with all tools

### 2. RESERVE PAYMENT INTEGRATION ✅
**User Request**: "we should be able to use these funds on the POS, the kiosk, and the services as well as the online shop"
**Completed**:
- POS integration with Reserve Card payment method
- Reserve balance lookup by patient name
- Modal-based payment system
- Test environment created
**Pending**:
- Kiosk integration
- Service booking integration
- Online shop integration

### 3. BUSINESS LAB WEBSITE UPDATE ✅
**User Request**: Complete website overhaul for The Business Lab (NOT Be Well)
**Completed**:
- New homepage with updated content
- Investor pitch page (/investors.html)
- Clinic conversion page (/switch.html)
- Updated navigation and redirects
- All changes pushed to GitHub

### 4. ADMIN TOOLS EXPLANATION ✅
**User Question**: "What is this for. As a matter fact with all of this stuff."
**Provided**: Complete breakdown of all admin portal tools and their purposes

---

# 📊 COMPLETE SYSTEM ARCHITECTURE

## Technology Stack
- **Frontend**: HTML5, CSS3, JavaScript (Vanilla)
- **Backend**: Supabase (PostgreSQL)
- **Hosting**: Netlify
- **Payments**: Stripe
- **AI**: Claude 3.5 Sonnet (BioSync reports)
- **CRM**: Salesforce integration
- **Version Control**: Git/GitHub

## Database Schema (Supabase)

### Core Tables
```sql
-- Patients table
patients (
  id, first_name, last_name, email, phone, date_of_birth,
  address, city, state, zip, emergency_contact,
  medical_history, created_at, updated_at
)

-- Wallet/Reserve System
wallet_accounts (
  id, patient_id, wallet_number, is_active, created_at
)

wallet_buckets (
  id, wallet_account_id, bucket_type (promo/purchased/gift_card_shadow),
  balance, created_at, updated_at
)

wallet_transactions (
  id, wallet_account_id, transaction_type, amount,
  balance_after, description, metadata, created_at
)

-- Gift Cards
gift_cards (
  id, card_number, original_amount, balance, is_active,
  purchaser_name, purchaser_email, purchaser_phone,
  recipient_name, recipient_email, expires_at,
  last_used, created_at, updated_at
)

gift_card_transactions (
  id, gift_card_id, transaction_type, amount,
  balance_after, notes, created_at
)

-- Appointments
appointments (
  id, patient_id, provider_id, service_id, location,
  appointment_date, status, notes, created_at
)

-- Activity Logger
activity_logs (
  id, activity_type, activity_description, 
  user_id, metadata, created_at
)
```

## Key Features & Access Points

### 1. PATIENT PORTALS
- **Login**: https://bewelllifestylecenters.com/patient-portal.html
- **Features**: Appointments, test results, billing, documents, messages

### 2. STAFF PORTAL
- **Login**: https://bewelllifestylecenters.com/secure-staff-portal.html
- **Admin Section**: Complete suite of management tools

### 3. GIFT CARD SYSTEM
- **Lookup**: Search by customer name (not card number)
- **Bulk Creation**: Generate up to 100 cards at once
- **Reports**: Analytics and usage tracking
- **Export**: Full data export to CSV

### 4. RESERVE/WALLET SYSTEM
- **Architecture**: Multi-bucket system (promo, purchased, gift_card_shadow)
- **Payment Modal**: Integrated across POS, kiosk, services, shop
- **Balance Lookup**: Search by patient name

### 5. MOBILE APP (PWA)
- **URL**: https://bewell-staff-mobile.netlify.app
- **Features**: Check-ins, quick access, location-based

### 6. BIOSYNC AI REPORTS
- **Endpoint**: /api/generate-biosync-report
- **Model**: Claude 3.5 Sonnet
- **Output**: Comprehensive PDF health reports

---

# 🛠️ COMMON OPERATIONS

## Git Commands
```bash
# Check status
git status

# Add all changes
git add .

# Commit with message
git commit -m "Update message here"

# Push to GitHub
git push origin main
```

## Navigation
```bash
# Go to main working directory
cd /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/

# List all anti-Alzheimer's docs
ls -la ANTI-ALZHEIMERS*.md

# Read latest instructions
cat CLAUDE.md
```

## Testing
```bash
# Start local server
python3 -m http.server 8000

# Test Reserve payment
open http://localhost:8000/staff/reserve-payment-example.html

# Test gift cards
open http://localhost:8000/staff/gift-card-lookup.html
```

---

# 🔥 CRITICAL ISSUES & SOLUTIONS

## 1. Reserve Payment Not Loading
**Problem**: "ReservePaymentSystem not loaded"
**Solution**: Ensure script order in HTML:
```html
<script src="/js/reserve-payment-modal.js"></script>
<script>
    // Your code here
</script>
```

## 2. Gift Card Lookup
**Problem**: User wanted lookup by name, not card number
**Solution**: Complete rewrite to search customers:
```javascript
.or(`purchaser_name.ilike.%${searchTerm}%,purchaser_email.ilike.%${searchTerm}%,purchaser_phone.ilike.%${searchTerm}%`)
```

## 3. Tools Not Visible
**Problem**: Admin tools not showing in portal
**Solution**: Always git push after changes

---

# 📁 FILE STRUCTURE

```
/main-working/
├── index.html                      # Homepage
├── patient-portal.html            # Patient login
├── secure-staff-portal.html       # Staff portal
├── /admin/
│   ├── reserve-dashboard.html     # Reserve system overview
│   ├── daily-settlement.html      # Financial reports
│   └── transaction-monitor.html   # Real-time monitoring
├── /staff/
│   ├── gift-card-lookup.html      # Search by customer name
│   ├── bulk-gift-cards.html      # Create multiple cards
│   ├── gift-card-reports.html    # Analytics
│   ├── reserve-balance-lookup.html # Patient Reserve search
│   └── cafe-pos.html             # POS with Reserve integration
├── /js/
│   ├── reserve-payment-modal.js  # Payment UI component
│   ├── activity-logger.js        # Activity tracking
│   └── supabase-client.js       # Database connection
└── /api/
    └── generate-biosync-report.js # AI health reports
```

---

# 🚀 PENDING TASKS

## High Priority
1. **Gift Card Checkout Integration** (8 hours)
   - Most critical missing piece
   - Needed for online redemption

2. **Reserve Payment Integration**
   - ✅ POS - COMPLETE
   - ⏳ Kiosk - PENDING
   - ⏳ Service Booking - PENDING
   - ⏳ Online Shop - PENDING

## Medium Priority
- Automated email notifications
- Advanced reporting dashboards
- Mobile app enhancements

---

# 💡 IMPORTANT NOTES

1. **Always Check CLAUDE.md First**: Contains latest instructions
2. **Backup Regularly**: Use tar command provided
3. **Test Before Pushing**: Ensure functionality works
4. **Patient Data Security**: HIPAA compliance required
5. **Multi-Location Support**: Birmingham, Berkley, UWM

---

# 🔧 TROUBLESHOOTING

## If You Crash
1. Read this file first
2. Check main CLAUDE.md
3. Review recent git commits
4. Look for ANTI-ALZHEIMERS*.md files
5. Check backup directory

## Common Errors
- **Supabase Connection**: Check API keys
- **Stripe Integration**: Verify webhook endpoints
- **Modal Not Loading**: Check script order
- **Data Not Showing**: Verify database queries

---

# 📞 CONTACT & SUPPORT

- **Email**: support@bewelllifestylecenters.com
- **Phone**: (248) 775-5058
- **Locations**: Birmingham, Berkley, Royal Oak (UWM)

---

## Version History
- v3.9.20 (2024-12-04): Business Lab website update, gift card name search
- v3.9.19 (2024-10-09): Retail ordering fix, activity logger update
- v3.9.18 (2024-09-27): Patient balances fix
- v3.9.17 (2024-09-08): Peptide/supplement protocol books

---

**Remember**: This is a medical practice management system. Always prioritize:
- Patient data security
- System stability
- Accurate documentation
- Regular backups

Last updated: December 4, 2024 by Claude