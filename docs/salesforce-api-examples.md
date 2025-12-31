# Salesforce API Examples for Be Well Check-In Integration

## Authentication

### Get Access Token
```bash
curl -X POST https://login.salesforce.com/services/oauth2/token \
  -d "grant_type=password" \
  -d "client_id=YOUR_CONSUMER_KEY" \
  -d "client_secret=YOUR_CONSUMER_SECRET" \
  -d "username=YOUR_USERNAME" \
  -d "password=YOUR_PASSWORD_AND_SECURITY_TOKEN"
```

### Refresh Token
```bash
curl -X POST https://login.salesforce.com/services/oauth2/token \
  -d "grant_type=refresh_token" \
  -d "client_id=YOUR_CONSUMER_KEY" \
  -d "client_secret=YOUR_CONSUMER_SECRET" \
  -d "refresh_token=YOUR_REFRESH_TOKEN"
```

## Contact Operations

### Search Contact by Phone
```bash
curl -X GET "https://YOUR_INSTANCE.salesforce.com/services/data/v59.0/query/?q=SELECT+Id,FirstName,LastName,Email,Phone,MobilePhone+FROM+Contact+WHERE+Phone='2485551234'+OR+MobilePhone='2485551234'" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json"
```

### Create New Contact
```bash
curl -X POST https://YOUR_INSTANCE.salesforce.com/services/data/v59.0/sobjects/Contact \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "FirstName": "John",
    "LastName": "Doe",
    "Phone": "2485551234",
    "Email": "john.doe@example.com",
    "LeadSource": "Walk-In",
    "Description": "Auto-created from check-in kiosk"
  }'
```

## Check-In Operations

### Create Check-In Record
```bash
curl -X POST https://YOUR_INSTANCE.salesforce.com/services/data/v59.0/sobjects/Check_In__c \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "Contact__c": "003XX000004TMM2",
    "Check_In_DateTime__c": "2025-01-15T10:30:00.000Z",
    "Location__c": "Birmingham",
    "Primary_Service__c": "Chiropractic",
    "Status__c": "Waiting",
    "External_ID__c": "supabase-uuid-here",
    "First_Visit__c": false,
    "Source__c": "Kiosk"
  }'
```

### Update Check-In Status
```bash
curl -X PATCH https://YOUR_INSTANCE.salesforce.com/services/data/v59.0/sobjects/Check_In__c/a00XX0000008OzK \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "Status__c": "Completed"
  }'
```

## Bulk Operations

### Query Multiple Check-Ins
```bash
curl -X GET "https://YOUR_INSTANCE.salesforce.com/services/data/v59.0/query/?q=SELECT+Id,Contact__r.Name,Location__c,Status__c,Check_In_DateTime__c+FROM+Check_In__c+WHERE+Check_In_DateTime__c=TODAY+AND+Location__c='Birmingham'" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

## Error Handling

### Common Error Responses

#### Duplicate Value
```json
{
  "message": "duplicate value found: External_ID__c duplicates value on record with id: a00XX0000008OzK",
  "errorCode": "DUPLICATE_VALUE",
  "fields": ["External_ID__c"]
}
```

#### Invalid Field Value
```json
{
  "message": "Location__c: bad value for restricted picklist field: Downtown",
  "errorCode": "INVALID_OR_NULL_FOR_RESTRICTED_PICKLIST",
  "fields": ["Location__c"]
}
```

#### Session Expired
```json
{
  "message": "Session expired or invalid",
  "errorCode": "INVALID_SESSION_ID"
}
```

## Best Practices

1. **Always use External_ID__c** for upsert operations to prevent duplicates
2. **Normalize phone numbers** before searching (remove all non-digits)
3. **Use SOSL for fuzzy matching** when exact phone match fails
4. **Implement retry logic** with exponential backoff for rate limits
5. **Cache access tokens** and refresh only when needed
6. **Log all API calls** for debugging and audit trails