# Accounting Reports Enhancement Plan
**Date**: November 30, 2025
**Requested by**: User needs real-time and historical reporting with comprehensive breakdowns

## 📊 CURRENT STATE ANALYSIS

### Existing Reports
1. **Unified Revenue Report** - Good foundation, shows all revenue sources
2. **Analytics Dashboard** - Has charts but limited period options
3. **Daily Settlement** - Wallet-focused, not comprehensive
4. **Cafe Analytics** - Separate system, not integrated into main accounting
5. **Shop Orders** - Management interface, limited reporting

### Key Gaps Identified
- No preset weekly/monthly/yearly views
- Services and retail not properly broken down
- Online vs in-office retail not differentiated
- Real-time data requires manual date selection
- No automated period summaries

## 🎯 PROPOSED SOLUTION: Comprehensive Revenue Dashboard

### 1. **NEW: Master Revenue Dashboard** (`/accounting/revenue-dashboard.html`)
A single, comprehensive dashboard that combines all revenue streams with flexible period views.

#### Features:
- **Quick Period Selection**:
  - Today (real-time)
  - Yesterday
  - This Week
  - Last Week
  - This Month
  - Last Month
  - This Quarter
  - This Year
  - Custom Date Range

- **Revenue Breakdowns**:
  1. **Services**
     - By service type (Chiropractic, Massage, etc.)
     - By practitioner
     - By location
     - By payment method
  
  2. **Retail - In Office**
     - Supplements
     - Products
     - Other retail items
  
  3. **Retail - Online** (if shop_orders table exists)
     - E-commerce sales
     - Shipping revenue
  
  4. **Cafe Sales**
     - By location
     - By category
     - Top items

- **Comparison Views**:
  - Period over period (this week vs last week)
  - Year over year comparisons
  - Location comparisons
  - Trend analysis

- **Export Options**:
  - CSV export
  - PDF reports
  - Email scheduling
  - Automated end-of-period reports

### 2. **Enhancement to Daily Accounting Report**
Update the existing daily accounting report to automatically include:
- Cafe sales breakdown
- Retail sales (in-office vs online)
- Service category summaries
- Location-specific totals

### 3. **Database Schema Updates Needed**
```sql
-- Add to accounting_daily_entries if not exists
ALTER TABLE accounting_daily_entries 
ADD COLUMN IF NOT EXISTS retail_in_office DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS retail_online DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS service_breakdown JSONB;

-- Create period summary table
CREATE TABLE IF NOT EXISTS accounting_period_summaries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    period_type TEXT NOT NULL, -- 'week', 'month', 'quarter', 'year'
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    location_id TEXT,
    total_services DECIMAL(10,2),
    total_cafe DECIMAL(10,2),
    total_retail_office DECIMAL(10,2),
    total_retail_online DECIMAL(10,2),
    service_breakdown JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 4. **Implementation Priority**

#### Phase 1: Core Dashboard (Immediate)
1. Create Master Revenue Dashboard with basic period selection
2. Integrate existing data sources (services, cafe, retail)
3. Add real-time data fetching
4. Basic CSV export

#### Phase 2: Advanced Features (Week 2)
1. Period comparison charts
2. Automated summaries
3. Email reporting
4. Advanced filtering

#### Phase 3: Integration (Week 3)
1. Update daily accounting workflow
2. Add retail breakdown to export process
3. Historical data migration
4. Staff training materials

## 📋 TECHNICAL REQUIREMENTS

### Data Sources
1. **Real-time queries**: Direct Supabase queries for current data
2. **Historical data**: From accounting_daily_entries table
3. **Cafe data**: From cafe_orders table
4. **Retail data**: From orders table (in-office) and shop_orders (online)
5. **Service data**: From appointments and patient_check_ins

### UI Components
1. Period selector (dropdown + custom range)
2. Location filter
3. Interactive charts (Chart.js)
4. Data tables with sorting/filtering
5. Export buttons
6. Print-friendly layouts

## 🚀 IMMEDIATE ACTIONS

1. **Create Basic Revenue Dashboard**
   - Start with daily/weekly/monthly views
   - Pull from existing data sources
   - Basic table display

2. **Update Export Process**
   - Add retail breakdown fields
   - Separate online vs in-office
   - Include in daily summaries

3. **Fix Cafe Integration**
   - Ensure cafe data flows to all reports
   - Add to daily accounting totals

## 📊 EXPECTED OUTCOMES

1. **For Daily Operations**:
   - Real-time visibility of all revenue streams
   - Quick period comparisons
   - No manual calculations needed

2. **For Accounting**:
   - Automated period-end reports
   - Consistent data across all reports
   - Easy export for external accounting

3. **For Management**:
   - Trend analysis
   - Performance metrics
   - Strategic insights

## 🔧 EXISTING INFRASTRUCTURE TO LEVERAGE

1. **Wallet Financial Reports** - Use as template for period selection
2. **Analytics Dashboard** - Reuse charting components
3. **Unified Revenue Report** - Extend data fetching logic
4. **Accounting Database Integration** - Enhance for new fields

This plan provides a comprehensive solution while building on existing infrastructure.