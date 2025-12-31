# Be Well Wallet API Specifications v1.0

**Status**: DEV-ONLY Foundation Layer  
**Created**: November 19, 2025  
**Purpose**: Unified wallet orchestration layer on top of existing systems

---

## 🎯 **API Design Principles**

1. **Non-Destructive**: Never modifies existing gift card or credits systems
2. **Deterministic**: Predictable spend order (promo → purchased → gift card → external)
3. **Auditable**: Complete transaction log with before/after balances
4. **Dev-Safe**: Clear separation between dev wallet layer and production systems

---

## 📋 **Core API Endpoints**

### 1. **GET /api/wallet/:patient_id**
**Purpose**: Retrieve complete wallet information for a patient

#### Request
```http
GET /api/wallet/f47ac10b-58cc-4372-a567-0e02b2c3d479
Authorization: Bearer {service_role_token}
```

#### Response (Success)
```json
{
  "success": true,
  "data": {
    "patient_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "wallet_id": "a8b2c3d4-e5f6-7890-1234-567890abcdef",
    "balances": {
      "promo_cents": 2000,
      "purchased_cents": 5000, 
      "gift_card_shadow_cents": 0,
      "total_cents": 7000,
      "total_display": "$70.00"
    },
    "breakdown": [
      {
        "bucket": "promo",
        "amount_cents": 2000,
        "amount_display": "$20.00",
        "source": "affiliate_rewards",
        "expires_at": "2026-01-19T00:00:00Z"
      },
      {
        "bucket": "purchased", 
        "amount_cents": 5000,
        "amount_display": "$50.00",
        "source": "credit_purchase",
        "expires_at": null
      },
      {
        "bucket": "gift_card",
        "amount_cents": 0,
        "amount_display": "$0.00", 
        "source": "existing_gift_cards",
        "expires_at": null
      }
    ],
    "last_updated": "2025-11-19T15:30:45.123Z"
  }
}
```

#### Response (Patient Not Found)
```json
{
  "success": true,
  "data": {
    "patient_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "wallet_id": null,
    "balances": {
      "promo_cents": 0,
      "purchased_cents": 0,
      "gift_card_shadow_cents": 0,
      "total_cents": 0,
      "total_display": "$0.00"
    },
    "breakdown": [],
    "last_updated": null,
    "message": "No wallet found - will be created on first transaction"
  }
}
```

---

### 2. **POST /api/wallet/load**
**Purpose**: Load credits into a patient's wallet (purchased or promo)

#### Request (Load Purchased Credits)
```http
POST /api/wallet/load
Content-Type: application/json
Authorization: Bearer {service_role_token}

{
  "patient_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "type": "purchased",
  "amount_cents": 10000,
  "note": "Credit purchase via POS",
  "external_ref": "POS-2025-1119-001",
  "source_details": {
    "payment_method": "credit_card",
    "transaction_id": "stripe_ch_abc123"
  }
}
```

#### Request (Load Promo Credits)
```http
POST /api/wallet/load
Content-Type: application/json
Authorization: Bearer {service_role_token}

{
  "patient_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479", 
  "type": "promo",
  "amount_cents": 2000,
  "note": "Affiliate referral bonus",
  "external_ref": "AFFILIATE-REF-456",
  "expires_at": "2026-01-19T00:00:00Z",
  "source_details": {
    "affiliate_code": "PARTNER123",
    "campaign": "november_referral"
  }
}
```

#### Response (Success)
```json
{
  "success": true,
  "data": {
    "transaction_id": "txn_789abc123def456",
    "wallet_id": "a8b2c3d4-e5f6-7890-1234-567890abcdef",
    "type": "load_purchased",
    "amount_cents": 10000,
    "amount_display": "$100.00",
    "balances_after": {
      "promo_cents": 2000,
      "purchased_cents": 15000,
      "gift_card_shadow_cents": 0,
      "total_cents": 17000,
      "total_display": "$170.00"
    },
    "created_at": "2025-11-19T15:30:45.123Z"
  }
}
```

#### Response (Error)
```json
{
  "success": false,
  "error": {
    "code": "INVALID_AMOUNT",
    "message": "Amount must be between $1 and $5000",
    "details": {
      "min_cents": 100,
      "max_cents": 500000,
      "provided_cents": 0
    }
  }
}
```

---

### 3. **POST /api/wallet/spend**
**Purpose**: Spend from wallet with automatic bucket allocation

#### Request
```http
POST /api/wallet/spend
Content-Type: application/json
Authorization: Bearer {service_role_token}

{
  "patient_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "amount_cents": 8500,
  "note": "Chiropractic session payment",
  "external_ref": "APPT-2025-1119-012",
  "service_details": {
    "service_type": "chiropractic",
    "practitioner": "Dr. Smith",
    "appointment_id": "appt_xyz789"
  }
}
```

#### Response (Full Payment from Wallet)
```json
{
  "success": true,
  "data": {
    "transaction_id": "txn_spend_456def789",
    "wallet_id": "a8b2c3d4-e5f6-7890-1234-567890abcdef",
    "total_amount_cents": 8500,
    "total_amount_display": "$85.00",
    "payment_allocation": [
      {
        "bucket": "promo",
        "amount_cents": 2000,
        "amount_display": "$20.00",
        "transaction_id": "txn_spend_promo_001"
      },
      {
        "bucket": "purchased", 
        "amount_cents": 6500,
        "amount_display": "$65.00",
        "transaction_id": "txn_spend_purchased_001"
      }
    ],
    "remaining_amount_cents": 0,
    "balances_after": {
      "promo_cents": 0,
      "purchased_cents": 8500,
      "gift_card_shadow_cents": 0,
      "total_cents": 8500,
      "total_display": "$85.00"
    },
    "payment_status": "FULLY_PAID",
    "created_at": "2025-11-19T15:30:45.123Z"
  }
}
```

#### Response (Partial Payment - External Payment Required)
```json
{
  "success": true,
  "data": {
    "transaction_id": "txn_spend_partial_789",
    "wallet_id": "a8b2c3d4-e5f6-7890-1234-567890abcdef",
    "total_amount_cents": 15000,
    "total_amount_display": "$150.00",
    "payment_allocation": [
      {
        "bucket": "promo",
        "amount_cents": 2000,
        "amount_display": "$20.00",
        "transaction_id": "txn_spend_promo_002"
      },
      {
        "bucket": "purchased",
        "amount_cents": 8500,
        "amount_display": "$85.00", 
        "transaction_id": "txn_spend_purchased_002"
      }
    ],
    "remaining_amount_cents": 4500,
    "remaining_amount_display": "$45.00",
    "balances_after": {
      "promo_cents": 0,
      "purchased_cents": 0,
      "gift_card_shadow_cents": 0,
      "total_cents": 0,
      "total_display": "$0.00"
    },
    "payment_status": "PARTIAL_PAID",
    "external_payment_required": {
      "amount_cents": 4500,
      "amount_display": "$45.00",
      "suggested_methods": ["credit_card", "cash", "check"]
    },
    "created_at": "2025-11-19T15:30:45.123Z"
  }
}
```

#### Response (Insufficient Funds)
```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_FUNDS",
    "message": "Wallet balance insufficient for payment",
    "details": {
      "requested_cents": 20000,
      "requested_display": "$200.00",
      "available_cents": 8500,
      "available_display": "$85.00",
      "shortfall_cents": 11500,
      "shortfall_display": "$115.00"
    }
  }
}
```

---

### 4. **POST /api/wallet/adjust**
**Purpose**: Manual balance adjustments (admin/dev only)

#### Request
```http
POST /api/wallet/adjust
Content-Type: application/json
Authorization: Bearer {service_role_token}

{
  "patient_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  "bucket": "purchased",
  "amount_cents": -1000,
  "note": "Manual adjustment for duplicate charge",
  "external_ref": "ADMIN-ADJ-001",
  "admin_user": "staff@bewelllifestylecenters.com",
  "reason": "duplicate_charge_reversal"
}
```

#### Response
```json
{
  "success": true,
  "data": {
    "transaction_id": "txn_adjust_001",
    "wallet_id": "a8b2c3d4-e5f6-7890-1234-567890abcdef",
    "adjustment_type": "manual_adjustment",
    "bucket": "purchased",
    "amount_cents": -1000,
    "amount_display": "-$10.00",
    "balances_after": {
      "promo_cents": 0,
      "purchased_cents": 7500,
      "gift_card_shadow_cents": 0,
      "total_cents": 7500,
      "total_display": "$75.00"
    },
    "created_at": "2025-11-19T15:30:45.123Z"
  }
}
```

---

### 5. **GET /api/wallet/:patient_id/transactions**
**Purpose**: Retrieve transaction history for a patient's wallet

#### Request
```http
GET /api/wallet/f47ac10b-58cc-4372-a567-0e02b2c3d479/transactions?limit=50&offset=0&type=spend
Authorization: Bearer {service_role_token}
```

#### Response
```json
{
  "success": true,
  "data": {
    "patient_id": "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "wallet_id": "a8b2c3d4-e5f6-7890-1234-567890abcdef",
    "transactions": [
      {
        "id": "txn_spend_456def789",
        "type": "spend",
        "bucket": "promo",
        "amount_cents": -2000,
        "amount_display": "-$20.00",
        "note": "Chiropractic session payment", 
        "external_ref": "APPT-2025-1119-012",
        "balances_after": {
          "promo_cents": 0,
          "purchased_cents": 8500,
          "gift_card_shadow_cents": 0
        },
        "created_at": "2025-11-19T15:30:45.123Z"
      },
      {
        "id": "txn_load_123abc456",
        "type": "load_purchased",
        "bucket": "purchased", 
        "amount_cents": 10000,
        "amount_display": "$100.00",
        "note": "Credit purchase via POS",
        "external_ref": "POS-2025-1119-001", 
        "balances_after": {
          "promo_cents": 2000,
          "purchased_cents": 15000,
          "gift_card_shadow_cents": 0
        },
        "created_at": "2025-11-19T15:25:30.456Z"
      }
    ],
    "pagination": {
      "limit": 50,
      "offset": 0,
      "total_count": 2,
      "has_more": false
    }
  }
}
```

---

## 🚀 **Netlify Function Implementation Files**

### Required Functions
1. **`/netlify/functions/wallet-get.js`** - GET wallet info
2. **`/netlify/functions/wallet-load.js`** - Load credits  
3. **`/netlify/functions/wallet-spend.js`** - Spend with allocation
4. **`/netlify/functions/wallet-adjust.js`** - Manual adjustments
5. **`/netlify/functions/wallet-transactions.js`** - Transaction history

### Function Architecture
```javascript
// Example structure for wallet-get.js
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

exports.handler = async (event, context) => {
  // CORS handling
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, OPTIONS'
      },
      body: ''
    };
  }

  try {
    const { patient_id } = event.pathParameters;
    
    // Get wallet summary using helper function
    const { data, error } = await supabase
      .rpc('get_wallet_summary', { p_patient_id: patient_id });
    
    if (error) throw error;
    
    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        success: true,
        data: formatWalletResponse(data)
      })
    };
    
  } catch (error) {
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
      },
      body: JSON.stringify({
        success: false,
        error: {
          code: 'WALLET_ERROR',
          message: error.message
        }
      })
    };
  }
};
```

---

## 🛡️ **Security & Validation**

### Authentication
- All endpoints require `service_role` token
- RLS policies enforce service-role access only
- No public API access in dev phase

### Input Validation
- **Amount limits**: $1 - $5000 per transaction
- **Patient ID**: Valid UUID format required
- **External refs**: Max 255 characters
- **Notes**: Max 1000 characters

### Rate Limiting
- 100 requests/minute per IP in dev
- Transaction size limits prevent abuse

---

## 🧪 **Testing Strategy**

### Unit Tests
- Individual function validation
- Balance calculation accuracy
- Transaction ordering logic

### Integration Tests  
- End-to-end wallet workflows
- Database consistency checks
- Error handling scenarios

### Dev Console Testing
- Manual transaction testing
- Balance verification
- API response validation

---

## 📈 **Next Steps**

1. **Create Netlify Functions** (5 functions)
2. **Build Dev Console** (`dev-wallet.html`) 
3. **Test API Endpoints** with sample data
4. **Validate Transaction Logic** (spend order)
5. **Document Integration Points** for future gift card connection

---

*This API specification serves as the foundation for the unified Be Well Wallet system. All endpoints are designed to be non-destructive to existing systems while providing a robust foundation for future integrations.*