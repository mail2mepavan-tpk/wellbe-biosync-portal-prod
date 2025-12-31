# Unified Payment System Design: Be Well Reserve
## Simplifying Gift Cards, Wallet, and Reserve into ONE System

### Executive Summary
Currently, Be Well has three separate payment systems that confuse staff and patients:
1. Gift Cards (separate system)
2. Wallet/Reserve (different system)
3. Gift Card Shadow (shows balance but can't use it)

**Solution**: Unify everything into "Be Well Reserve" - one simple payment system.

---

## Current Problems
- **Staff Confusion**: Three different interfaces to check/process payments
- **Patient Confusion**: "Do I have a gift card, wallet, or Reserve?"
- **Technical Debt**: Maintaining three separate systems
- **Integration Issues**: Gift cards can't be used everywhere wallets work
- **Shadow Bucket Nonsense**: Shows gift card balance but can't spend it

---

## Proposed Solution: One Unified System

### 1. Single Balance Display
```
Patient: John Doe
Be Well Reserve Balance: $250.00

Breakdown:
- Gift Cards: $100.00
- Purchased: $120.00  
- Promotional: $30.00
```

### 2. Single Payment Interface
- One "Pay with Reserve" button everywhere
- Automatically uses all available funds
- No need to choose between gift card vs wallet

### 3. Database Simplification

#### Current (Complex):
```sql
-- Three separate systems
gift_cards (id, balance, card_number...)
gift_card_transactions (...)
wallet_accounts (id, patient_id...)
wallet_buckets (promo, purchased, gift_card_shadow...)
wallet_transactions (...)
```

#### New (Simple):
```sql
-- One unified system
reserve_accounts (
  id,
  patient_id,
  total_balance_cents,
  gift_balance_cents,     -- From gift cards
  purchased_balance_cents, -- Direct purchases
  promo_balance_cents     -- Promotional credits
)

reserve_transactions (
  id,
  account_id,
  amount_cents,
  type, -- 'gift_card', 'purchase', 'promo', 'spend'
  description,
  created_at
)
```

### 4. Migration Plan

#### Phase 1: Backend Unification (2 days)
1. Create new unified tables
2. Migrate existing balances
3. Create spending priority rules (promo → gift → purchased)

#### Phase 2: Frontend Simplification (2 days)
1. Single "Reserve Balance" display
2. One payment button across all systems
3. Unified transaction history

#### Phase 3: Cleanup (1 day)
1. Remove old gift card interfaces
2. Archive old tables
3. Update documentation

---

## Benefits

### For Patients:
- **Simple**: One balance to track
- **Clear**: See all funds in one place
- **Universal**: Use anywhere in the system

### For Staff:
- **Efficient**: One system to learn
- **Fast**: Single lookup for all funds
- **Accurate**: No confusion about payment types

### For Business:
- **Lower Costs**: Maintain one system instead of three
- **Better Reporting**: Unified financial data
- **Future-Proof**: Easy to add new funding types

---

## Implementation Examples

### Before (Current):
```javascript
// Check three different places
const giftCardBalance = await checkGiftCards(patientId);
const walletBalance = await checkWallet(patientId);
const shadowBalance = await syncShadow(patientId);
// Try to figure out what to use...
```

### After (Unified):
```javascript
// One simple check
const reserve = await getReserveBalance(patientId);
// Use it anywhere
await payWithReserve(patientId, amount);
```

---

## Quick Wins (Can Do Today)

1. **Rename Everything to "Reserve"**
   - Change "Wallet" → "Reserve" in UI
   - Change "Gift Card Balance" → "Reserve Gift Balance"

2. **Single Balance Display**
   - Show combined total prominently
   - Show breakdown in smaller text

3. **Hide Complexity**
   - Staff sees one "Reserve" system
   - Backend handles the complexity

---

## Timeline

- **Week 1**: Design approval & backend development
- **Week 2**: Frontend updates & testing
- **Week 3**: Staff training & soft launch
- **Week 4**: Full rollout & cleanup

---

## Questions to Answer

1. **Spending Priority**: Which funds get used first?
   - Recommended: Promotional → Gift Cards → Purchased

2. **Refunds**: How do refunds work?
   - Recommended: Return to original funding source

3. **Reporting**: How to track different fund types?
   - Recommended: Tag transactions by source

---

## Conclusion

Unifying gift cards, wallet, and Reserve into one "Be Well Reserve" system will:
- Eliminate confusion
- Reduce maintenance
- Improve user experience
- Save development time

The current three-system approach is unnecessarily complex. One unified system is the way forward.