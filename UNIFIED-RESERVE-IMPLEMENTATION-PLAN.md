# Be Well Reserve - Unified Payment System Implementation Plan
## Complete Analysis & Step-by-Step Implementation

### 🎯 GOAL: One Simple Payment System
Transform three confusing systems (Gift Cards, Wallet, Shadow) into ONE unified "Be Well Reserve"

---

## 📊 Current System Analysis

### Payment Integration Points Found:
1. **POS System** (`/staff/cafe-pos.html`)
   - Has gift card payment
   - Has Reserve Card payment (recently added)
   - Needs: Unified Reserve button

2. **Customer Kiosk** (`/customer/cafe-kiosk.html`)
   - Currently: Card payments only
   - Needs: Reserve payment option

3. **Service Booking** (`/book-appointment-new.html`)
   - Currently: Stripe payments only
   - Needs: Reserve payment option

4. **Online Shop** (`/order-online.html`)
   - Currently: Stripe checkout
   - Needs: Reserve payment integration

5. **Master Patient Database** (`/staff/master-patient-database.html`)
   - Has: Reserve card issuance
   - Needs: Add/deduct funds interface

### Database Structure Analysis:
```sql
-- Current: THREE separate systems
gift_cards (balance tracking)
gift_card_transactions (history)
wallet_accounts (patient wallets)
wallet_buckets (promo, purchased, gift_card_shadow)
wallet_transactions (wallet history)

-- New: ONE unified system
reserve_accounts (
  patient_id PRIMARY KEY,
  total_balance_cents,
  gift_balance_cents,
  purchased_balance_cents,
  promo_balance_cents
)

reserve_transactions (
  id, account_id, amount_cents, 
  balance_type, description, created_at
)
```

---

## 🛠️ Implementation Steps

### Phase 1: Backend Unification (No UI Changes)
1. **Create Unified Balance View**
   ```sql
   CREATE VIEW patient_reserve_balance AS
   SELECT 
     patient_id,
     COALESCE(gift_total, 0) + 
     COALESCE(wallet_purchased, 0) + 
     COALESCE(wallet_promo, 0) as total_balance_cents,
     COALESCE(gift_total, 0) as gift_balance_cents,
     COALESCE(wallet_purchased, 0) as purchased_balance_cents,
     COALESCE(wallet_promo, 0) as promo_balance_cents
   FROM patients
   LEFT JOIN (gift card totals...)
   LEFT JOIN (wallet totals...);
   ```

2. **Create Unified Transaction Function**
   - Single function to deduct from any balance type
   - Spending priority: Promo → Gift → Purchased
   - Automatic balance selection

3. **Create Add/Deduct Funds API**
   - `/api/reserve/add-funds`
   - `/api/reserve/deduct-funds`
   - `/api/reserve/get-balance`

### Phase 2: Master Patient Database Updates
1. **Add Reserve Management Section**
   - Current Balance Display (total + breakdown)
   - Add Funds button (amount, type selector)
   - Deduct Funds button (amount, reason)
   - Transaction History view

2. **Quick Actions**
   - "Add $25 Promo Credit"
   - "Add $50 Gift Credit"
   - "Add $100 Purchased Credit"

### Phase 3: Payment Integration Updates

#### POS System Update:
- Replace two buttons (Gift Card, Reserve Card) with one "Pay with Reserve"
- Show available balance when selected
- Automatic fund selection

#### Kiosk Integration:
- Add "Pay with Reserve" option
- Phone number lookup for balance
- PIN verification for security

#### Service Booking Integration:
- Add Reserve payment option at checkout
- Show balance before payment
- Fall back to card if insufficient

#### Online Shop Integration:
- Check Reserve balance at checkout
- Apply as discount/payment method
- Handle partial payments

### Phase 4: UI/UX Simplification
1. **Rename Everything**
   - "Wallet" → "Reserve" everywhere
   - "Gift Card Balance" → "Reserve Credits"
   - One consistent terminology

2. **Single Balance Display**
   ```
   Be Well Reserve: $250.00
   (Gift: $100 | Purchased: $120 | Promo: $30)
   ```

3. **Universal Payment Button**
   - Same "Pay with Reserve" everywhere
   - Consistent look and behavior

---

## 🔒 Safety Measures

### Data Protection:
1. **Full Backup Before Start**
2. **Migration in Test Mode First**
3. **Rollback Plan Ready**
4. **Audit Trail for All Changes**

### Testing Plan:
1. **Unit Tests**: Each function tested independently
2. **Integration Tests**: Full payment flows
3. **User Acceptance**: Staff testing before go-live
4. **Parallel Run**: Both systems briefly active

### Gradual Rollout:
1. **Week 1**: Backend + Master Patient Database
2. **Week 2**: POS Integration
3. **Week 3**: Kiosk + Service Booking
4. **Week 4**: Online Shop + Cleanup

---

## 📋 Pre-Implementation Checklist

### Before Starting:
- [ ] Complete system backup
- [ ] Document current balances
- [ ] Create test patients
- [ ] Prepare rollback scripts
- [ ] Staff communication plan

### Required Decisions:
1. **Spending Priority**: Promo → Gift → Purchased (recommended)
2. **Refund Policy**: Return to original fund type
3. **Transfer Rules**: Can patients transfer between fund types?
4. **Expiration**: Do promo credits expire?
5. **Security**: PIN required for Reserve payments?

### Success Metrics:
- [ ] All payment points accept Reserve
- [ ] Single balance visible everywhere
- [ ] Add/deduct funds working
- [ ] Transaction history accurate
- [ ] No data loss during migration

---

## 🚀 Implementation Order

### Day 1-2: Foundation
1. Create database views
2. Build unified API endpoints
3. Create balance calculation functions
4. Test with sample data

### Day 3-4: Master Patient Database
1. Add Reserve management UI
2. Implement add/deduct functions
3. Create transaction history
4. Test thoroughly

### Day 5-6: Payment Integrations
1. Update POS system
2. Add to Kiosk
3. Integrate with booking
4. Add to online shop

### Day 7: Testing & Polish
1. Full system testing
2. UI consistency check
3. Staff training materials
4. Documentation update

### Day 8: Launch
1. Final backup
2. Go live
3. Monitor closely
4. Quick fixes if needed

---

## ⚡ Quick Start Actions

### Immediate Changes (Safe):
1. Add "total_reserve_balance" to patient view
2. Create balance lookup endpoint
3. Update reserve-payment-modal.js to show unified balance
4. Add Reserve section to Master Patient Database

### Next Steps:
1. Review this plan
2. Approve approach
3. Start with Phase 1
4. Test thoroughly
5. Proceed to next phase

---

## 📝 Notes

- **No Breaking Changes**: Current systems continue working during transition
- **Incremental Updates**: Each phase independently valuable
- **Data Integrity**: All transactions preserved and traceable
- **User Experience**: Simpler for both staff and patients
- **Future Proof**: Easy to add new payment types later

This plan ensures a smooth transition to a unified Reserve system without disrupting current operations.