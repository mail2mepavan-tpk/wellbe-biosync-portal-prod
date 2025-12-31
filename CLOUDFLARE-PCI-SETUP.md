# Cloudflare PCI Configuration Guide
## Be Well Lifestyle Centers

### Step 1: Set Minimum TLS Version to 1.2

1. **Login to Cloudflare Dashboard**
   - Go to https://dash.cloudflare.com
   - Select the `bewelllifestylecenters.com` domain

2. **Navigate to SSL/TLS Settings**
   - Click on `SSL/TLS` in the left sidebar
   - Click on `Edge Certificates` tab

3. **Set Minimum TLS Version**
   - Find "Minimum TLS Version" setting
   - Change from "TLS 1.0" to "TLS 1.2"
   - Click Save

4. **Verify the Change**
   - The setting should now show "TLS 1.2"
   - This blocks all TLS 1.0 and 1.1 connections

---

### Step 2: Configure Firewall Rules for Port 53

1. **Navigate to Security**
   - Click on `Security` in the left sidebar
   - Click on `WAF` (Web Application Firewall)

2. **Create Custom Firewall Rule**
   - Click on `Create rule` button
   - Configure as follows:

   **Rule name**: Block Non-Standard Ports
   
   **When incoming requests match**:
   - Field: `Source Port`
   - Operator: `equals`
   - Value: `53`
   
   **Then**: `Block`
   
   **Deploy**: Click `Deploy` button

3. **Alternative: Use Managed Rules**
   - Go to `Security` → `WAF` → `Managed rules`
   - Enable "Cloudflare Managed Ruleset"
   - Set sensitivity to "High"

---

### Step 3: Additional Security Settings (Recommended)

1. **Enable HSTS**
   - `SSL/TLS` → `Edge Certificates`
   - Enable "Always Use HTTPS"
   - Enable "Automatic HTTPS Rewrites"

2. **Security Level**
   - `Security` → `Settings`
   - Set Security Level to "High"

3. **Enable Bot Fight Mode**
   - `Security` → `Bots`
   - Enable "Bot Fight Mode"

---

### Step 4: Verify Configuration

1. **TLS Verification**
   - Visit: https://www.ssllabs.com/ssltest/
   - Enter: bewelllifestylecenters.com
   - Run test
   - Verify only TLS 1.2 and 1.3 are supported

2. **Port Scan Verification**
   - Use online port scanner or run:
   ```bash
   nmap -p 53 bewelllifestylecenters.com
   ```
   - Port 53 should show as "filtered" or "closed"

---

### Step 5: Document for PCI Auditor

Take screenshots of:
1. TLS minimum version setting showing "TLS 1.2"
2. Firewall rule blocking port 53
3. SSL Labs test results
4. Any additional security settings enabled

---

## Expected Results After Configuration:

- ✅ No TLS 1.0 or 1.1 connections accepted
- ✅ Port 53 traffic blocked at edge
- ✅ Enhanced security posture
- ✅ PCI DSS compliance for network requirements

---

**Important**: These changes take effect immediately but may take 5-10 minutes to propagate globally due to Cloudflare's distributed network.

**Support**: If you need help, Cloudflare support can assist with PCI compliance settings.