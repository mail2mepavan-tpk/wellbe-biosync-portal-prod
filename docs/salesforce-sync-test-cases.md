# Salesforce Check-In Sync Test Cases

## Test Case 1: First-Time Visitor
**Scenario:** New patient checks in for the first time

**Steps:**
1. Patient enters phone: (248) 555-0001
2. System searches Salesforce - no match found
3. System prompts for name: "John Smith"
4. Patient selects service: "Chiropractic"
5. Patient completes check-in

**Expected Results:**
- New Contact created in Salesforce with normalized phone: 2485550001
- Check_In__c record created linked to new Contact
- Supabase record shows `sf_sync_status: 'success'`
- Both Salesforce IDs stored in Supabase

**Edge Cases:**
- Test with international format: +1 (248) 555-0001
- Test with extensions: 248-555-0001 x123
- Test with letters: 248-555-WELL

---

## Test Case 2: Returning Client (Exact Match)
**Scenario:** Existing patient returns

**Steps:**
1. Patient enters phone: 248-555-0002
2. System finds Contact "Jane Doe" in Salesforce
3. System shows: "Is this you, Jane Doe?"
4. Patient clicks "Yes"
5. Patient selects service and completes check-in

**Expected Results:**
- No new Contact created
- Check_In__c created linked to existing Contact
- Previous visit history available
- Sync completes in < 3 seconds

---

## Test Case 3: Multiple Contacts Same Phone
**Scenario:** Family members share phone number

**Database Setup:**
- Contact 1: Mom Smith (248-555-0003)
- Contact 2: Dad Smith (248-555-0003)
- Contact 3: Teen Smith (248-555-0003)

**Steps:**
1. Patient enters phone: 248-555-0003
2. System finds 3 matches
3. System shows selection screen with all names
4. Patient selects correct person
5. Completes check-in

**Expected Results:**
- Disambiguation screen shows all 3 options
- Check-in links to selected Contact only
- Supabase shows `sf_sync_status: 'needs_disambiguation'` initially
- After selection, updates to `success`

---

## Test Case 4: Salesforce API Down
**Scenario:** Salesforce unavailable during check-in

**Steps:**
1. Simulate API timeout (block Salesforce URL)
2. Patient completes check-in normally
3. Monitor sync queue

**Expected Results:**
- Check-in saves to Supabase immediately
- Patient sees success message (no delay)
- Sync queue shows `status: 'pending'`
- Retry attempts logged with exponential backoff
- When API returns, sync completes automatically

**Monitoring:**
- Check retry_count increments
- Verify next_retry_at follows schedule: 1min, 5min, 15min, 1hr, 6hr

---

## Test Case 5: Invalid Phone Number
**Scenario:** Patient enters invalid phone

**Test Inputs:**
- "123" (too short)
- "248-555-12345" (too long)
- "hello" (not a number)
- Empty string

**Expected Results:**
- Validation message: "Please enter a valid 10-digit phone number"
- No Salesforce API call made
- Patient can retry with correct format

---

## Test Case 6: Sync Conflict Resolution
**Scenario:** Contact created in Salesforce while sync pending

**Steps:**
1. Patient checks in with new phone
2. Block sync temporarily
3. Manually create same Contact in Salesforce
4. Unblock sync

**Expected Results:**
- Sync detects existing Contact (by phone)
- Links to existing instead of creating duplicate
- No duplicate Contact created
- Audit log shows conflict resolved

---

## Test Case 7: High Volume Testing
**Scenario:** 50 patients check in within 5 minutes

**Steps:**
1. Simulate rapid check-ins from multiple kiosks
2. Mix of new and returning patients
3. Monitor API call count
4. Check sync queue performance

**Success Criteria:**
- All check-ins save instantly to Supabase
- Queue processes in batches (10 at a time)
- No API rate limit errors
- All syncs complete within 15 minutes
- Dashboard shows accurate counts

---

## Test Case 8: Data Validation
**Scenario:** Special characters and edge cases

**Test Names:**
- "O'Brien" (apostrophe)
- "García-López" (accents and hyphen)
- "van der Berg" (spaces and lowercase)
- "李明" (non-Latin characters)

**Expected Results:**
- All characters properly escaped for Salesforce
- No SQL injection possible
- Names display correctly in both systems

---

## Test Case 9: Network Interruption
**Scenario:** Network fails mid-sync

**Steps:**
1. Start check-in sync
2. Disconnect network after Contact creation
3. Reconnect network
4. Check final state

**Expected Results:**
- Contact exists in Salesforce
- Check-In creation retried
- No orphaned records
- Final state consistent

---

## Test Case 10: Manual Retry Function
**Scenario:** Admin manually retries failed sync

**Steps:**
1. Create failed sync (invalid Salesforce data)
2. Fix data issue
3. Admin clicks "Retry" in monitor
4. Verify sync completes

**Expected Results:**
- Single check-in retried (not bulk)
- New attempt logged
- Success after data fixed
- UI updates immediately

---

## Regression Test Checklist

Before each deployment, verify:

- [ ] Existing check-in flow unaffected
- [ ] Front desk dashboard loads normally
- [ ] Historical data still accessible
- [ ] Print reports include Salesforce sync status
- [ ] Location filtering still works
- [ ] Supabase-only mode works if Salesforce disabled
- [ ] No performance degradation
- [ ] Error messages are user-friendly
- [ ] Audit logs capture all operations
- [ ] Monitor dashboard loads for all user roles

---

## Performance Benchmarks

Target metrics:
- Check-in completion: < 5 seconds
- Salesforce sync: < 10 seconds (background)
- Dashboard load: < 2 seconds
- Bulk retry (50 records): < 2 minutes
- Monitor refresh: < 1 second