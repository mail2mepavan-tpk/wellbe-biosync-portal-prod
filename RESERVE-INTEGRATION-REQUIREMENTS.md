# RESERVE ENGINE INTEGRATION REQUIREMENTS

## 🔴 POS INTEGRATION (`/staff/cafe-pos.html`)

### Current State:
- Reserve payment commented out (lines 15-18)
- Uses Stripe for all payments
- No Reserve balance display

### Required Changes:

1. **Uncomment Reserve Integration:**
   ```javascript
   // Line 15-18: Uncomment existing Reserve code
   ```

2. **Add Reserve Balance Display:**
   ```javascript
   // In payment modal, before payment options:
   const reserveBalance = await fetch(`/.netlify/functions/reserve-balance?patient_id=${customerId}`);
   const balanceData = await reserveBalance.json();
   if (balanceData.success && balanceData.total_cents > 0) {
       showReserveOption(balanceData);
   }
   ```

3. **Add Pay with Reserve Button:**
   ```javascript
   // In payment options:
   <button onclick="payWithReserve()" class="btn-reserve">
     Pay with Reserve ($${(balanceData.total_cents/100).toFixed(2)} available)
   </button>
   ```

4. **Implement Reserve Payment Flow:**
   ```javascript
   async function payWithReserve() {
       // 1. Show PIN prompt
       const pin = await promptForPin();
       
       // 2. Authenticate
       const auth = await fetch('/.netlify/functions/wallet-auth', {
           method: 'POST',
           body: JSON.stringify({ 
               patient_id: customerId, 
               pin: pin 
           })
       });
       
       if (!auth.success) {
           showError('Invalid PIN');
           return;
       }
       
       // 3. Process payment
       const result = await fetch('/.netlify/functions/reserve-spend', {
           method: 'POST',
           body: JSON.stringify({
               patient_id: customerId,
               amount_cents: orderTotal * 100,
               source: 'POS',
               idempotency_key: `pos-${orderId}-${Date.now()}`
           })
       });
       
       if (result.success) {
           completeOrder();
       }
   }
   ```

---

## 🟡 KIOSK INTEGRATION (`/customer/cafe-kiosk.html`)

### Current State:
- No Reserve integration
- Stripe terminal only
- No card reader input

### Required Changes:

1. **Add Reserve Card Input:**
   ```javascript
   // In payment step:
   <div class="reserve-option">
     <button onclick="useReserveCard()">Pay with Reserve Card</button>
   </div>
   ```

2. **Card Number Entry:**
   ```javascript
   async function useReserveCard() {
       // Show card input modal
       const cardNumber = await promptCardNumber(); // 16 digits
       const pin = await promptPin(); // 4 digits
       
       // Authenticate
       const auth = await fetch('/.netlify/functions/wallet-auth', {
           method: 'POST',
           body: JSON.stringify({
               wallet_number: cardNumber,
               pin: pin
           })
       });
       
       if (auth.success) {
           processReservePayment(auth.wallet_id);
       }
   }
   ```

3. **Handle Insufficient Funds:**
   ```javascript
   if (result.code === 'INSUFFICIENT_FUNDS') {
       showError(`Insufficient funds. Balance: $${(result.total_cents/100).toFixed(2)}`);
       offerAlternatePayment();
   }
   ```

---

## 🟢 BOOKING INTEGRATION (`/book-appointment-new.html`)

### Current State:
- Stripe payment for deposits
- No Reserve option

### Required Changes:

1. **Add Reserve Check in Step 5:**
   ```javascript
   // After calculating deposit amount:
   if (isAuthenticated && patientId) {
       const balance = await checkReserveBalance(patientId);
       if (balance >= depositAmount) {
           addReservePaymentOption();
       }
   }
   ```

2. **Modify Payment Handler:**
   ```javascript
   // In create-booking-payment-auth.js:
   if (paymentMethod === 'reserve') {
       const spendResult = await reserveEngine.spend({
           patient_id: patientId,
           amount_cents: depositCents,
           source: 'BOOKING',
           idempotency_key: `booking-${appointmentId}`,
           metadata: {
               appointment_id: appointmentId,
               service: serviceName,
               provider: providerName
           }
       });
       
       if (spendResult.success) {
           // Mark appointment as deposit paid
           await updateAppointmentStatus(appointmentId, 'deposit_paid');
       }
   }
   ```

---

## 🔵 SHOP INTEGRATION (`/shop.html`)

### Current State:
- Basic cart functionality
- No checkout implementation

### Required Changes:

1. **Add Reserve to Checkout:**
   ```javascript
   // In checkout modal:
   const paymentMethods = [
       { id: 'card', label: 'Credit Card' },
       { id: 'reserve', label: 'Reserve Balance' }
   ];
   ```

2. **Check Balance Before Checkout:**
   ```javascript
   if (selectedMethod === 'reserve') {
       const balance = await getReserveBalance();
       if (balance < cartTotal) {
           showError('Insufficient Reserve balance');
           return;
       }
   }
   ```

3. **Process Reserve Payment:**
   ```javascript
   const payment = await processReservePayment({
       amount: cartTotal,
       items: cartItems,
       source: 'SHOP',
       orderId: generateOrderId()
   });
   ```

---

## 🔐 SECURITY REQUIREMENTS FOR ALL INTEGRATIONS

1. **Always Require PIN:**
   - Never allow Reserve spend without PIN verification
   - Use `/wallet-auth` endpoint first

2. **Idempotency Keys:**
   - Format: `{source}-{orderId}-{timestamp}`
   - Prevents double charges on retry

3. **Error Handling:**
   - Show user-friendly messages
   - Log detailed errors for debugging
   - Offer alternate payment on failure

4. **Balance Display:**
   - Always show current balance before payment
   - Update after successful transaction

---

## 📊 TESTING CHECKLIST FOR EACH INTEGRATION

- [ ] Can view Reserve balance
- [ ] PIN prompt appears
- [ ] Correct PIN allows payment
- [ ] Wrong PIN shows error
- [ ] Insufficient funds handled gracefully
- [ ] Success updates balance
- [ ] Transaction appears in history
- [ ] Idempotency prevents double charge
- [ ] Errors logged properly

---

## 🚀 RECOMMENDED INTEGRATION ORDER

1. **POS First** (Most critical, staff-facing)
2. **Booking Second** (Revenue generating)  
3. **Kiosk Third** (Customer self-service)
4. **Shop Last** (Enhancement)

Each integration should be tested for 1 week before moving to the next.