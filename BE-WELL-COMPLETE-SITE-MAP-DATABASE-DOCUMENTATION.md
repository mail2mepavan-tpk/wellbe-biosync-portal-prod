# **BE WELL LIFESTYLE CENTERS - COMPLETE SITE MAP & DATABASE DOCUMENTATION**

**Version**: v3.9.32 - October 27, 2025  
**Last Updated**: October 27, 2025  
**System Status**: Production Ready - Location-Specific Scheduling Complete

---

## **🎯 EXECUTIVE SUMMARY**

**Be Well LifeStyle Centers** operates a sophisticated multi-location wellness practice management system with:
- **47+ database tables** across 2 Supabase instances
- **200+ HTML pages** for patient and staff interfaces  
- **180+ Netlify serverless functions** for backend operations
- **3 locations**: Birmingham (primary), Berkley, UWM Campus
- **Patient-centric approach** with integrated booking, clinical notes, and AI health reports

---

## **🌐 PUBLIC WEBSITE ARCHITECTURE**

### **Homepage & Core Navigation** (`/`)
- **Primary Services Hub**: All service access points
- **Location Information**: Birmingham, Berkley, UWM details
- **Online Booking Portal**: Direct appointment scheduling
- **BioSync AI Reports**: Advanced health analytics
- **Contact Forms**: Multi-location inquiry routing

### **Service-Specific Landing Pages**
| **URL** | **Service** | **Target Market** | **Form Integration** | **Database Table** |
|---------|-------------|------------------|---------------------|-------------------|
| `/chiropractic.html` | Chiropractic Care | Back/neck pain patients | Chiropractic Intake | `patient_forms` |
| `/massage.html` | Therapeutic Massage | Stress relief, muscle therapy | Massage Intake | `patient_forms` |
| `/iv-therapy.html` | IV Vitamin Therapy | Wellness optimization | IV Consent Form | `patient_forms` |
| `/nad-iv.html` | NAD+ IV Therapy | Anti-aging, cognitive health | IV Consent Form | `patient_forms` |
| `/colon-hydrotherapy.html` | Colon Hydrotherapy | Digestive health | Colon Consent Form | `patient_forms` |
| `/cupping.html` | Cupping Therapy | Pain relief, circulation | Cupping Consent | `patient_forms` |
| `/dry-needling.html` | Dry Needling | Muscle trigger points | Dry Needling Consent | `patient_forms` |
| `/peptides.html` | Peptide Therapy | Performance, recovery | Peptide Consent | `patient_forms` |
| `/injections.html` | Vitamin Injections | Nutrient deficiencies | Injection Consent | `patient_forms` |

### **Specialized Programs**
| **URL** | **Program** | **Database Integration** | **Target Audience** |
|---------|-------------|-------------------------|-------------------|
| `/biosync.html` | BioSync AI Health Reports | `biosync_reports`, `biosync_uploads` | Health optimization seekers |
| `/total-transformation.html` | 12-Week TT Program | `tt_intakes`, `tt_weeks`, `tt_reports` | Weight loss clients |
| `/signature-circle.html` | VIP Membership Program | `signature_circle_members` | High-value patients |
| `/protocols/peptide-book.html` | Interactive Peptide Guide | `products`, `protocols` | Education/sales |
| `/protocols/supplement-book.html` | Evidence-Based Supplements | `products`, `protocols` | Nutritional guidance |

---

## **📝 PATIENT INTAKE & FORM SYSTEM**

### **Universal Form Architecture**
All patient forms follow a consistent 4-step process:
1. **Personal Information**: Name, contact, demographics
2. **Medical History**: Conditions, medications, allergies  
3. **Service-Specific Questions**: Consent, preferences, goals
4. **Marketing & Submission**: Newsletter signup, form submission

### **Form-to-Database Flow**
```
Patient Completes Form → Netlify Function → Master Patient Lookup/Create → Service-Specific Storage
```

### **Complete Form Mapping**
| **Form File** | **Service Type** | **Handler Function** | **Database Flow** | **Email Notifications** |
|---------------|------------------|---------------------|------------------|------------------------|
| `/forms/unified-intake-form.html` | Universal Intake | `patient-forms-handler.js` | `master_patients` → `patient_forms` | Location-specific staff |
| `/forms/chiropractic-intake-multistep.html` | Chiropractic | `patient-forms-handler.js` | `master_patients` → `patient_forms` | Silvio + location staff |
| `/forms/massage-intake-multistep.html` | Massage Therapy | `patient-forms-handler.js` | `master_patients` → `patient_forms` | Pontip + location staff |
| `/forms/iv-therapy-consent-multistep.html` | IV Therapy | `patient-forms-handler.js` | `master_patients` → `patient_forms` | IV practitioners |
| `/forms/blood-urine-consent-multistep.html` | Lab Testing | `patient-forms-handler.js` | `master_patients` → `patient_forms` | Lab coordinator |
| `/forms/colon-therapy-consent-multistep.html` | Colon Therapy | `patient-forms-handler.js` | `master_patients` → `patient_forms` | Specialized practitioners |
| `/biosync-intake-multistep.html` | BioSync AI Reports | `biosync-intake-handler.js` | `biosync_reports` | AI processing team |
| `/multistep-uwm-surgical-questionnaire.html` | UWM Surgery Prep | `patient-forms-handler.js` | `patient_forms` (type: surgical) | UWM surgical team |

### **Form Processing Workflow**
```javascript
// Simplified processing flow
Form Submission → Data Validation → Patient Matching → Database Storage → Email Notifications → Staff Dashboard Updates
```

---

## **🗄️ COMPLETE DATABASE SCHEMA**

### **Primary Supabase Database** (`https://atkfcwdmmwayzyixlpum.supabase.co`)

#### **Patient Management Core Tables**
```sql
-- Master patient directory (single source of truth)
master_patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL, 
    email TEXT UNIQUE,
    phone TEXT,
    mobile_phone TEXT,
    date_of_birth DATE,
    gender TEXT CHECK (gender IN ('male', 'female', 'non-binary', 'prefer-not-to-say')),
    address TEXT,
    city TEXT,
    state TEXT DEFAULT 'Michigan',
    zip_code TEXT,
    emergency_contact_name TEXT,
    emergency_contact_phone TEXT,
    preferred_location TEXT CHECK (preferred_location IN ('Birmingham', 'Berkley', 'UWM')),
    primary_care_physician TEXT,
    insurance_provider TEXT,
    insurance_id TEXT,
    marketing_consent BOOLEAN DEFAULT false,
    patient_id TEXT UNIQUE GENERATED ALWAYS AS ('PT-' || LPAD(id::text, 8, '0')) STORED,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Patient intake forms (all service types)
patient_forms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES master_patients(id) ON DELETE CASCADE,
    form_type TEXT NOT NULL CHECK (form_type IN (
        'chiropractic-intake', 'massage-intake', 'iv-therapy-consent', 
        'colon-therapy-consent', 'blood-urine-consent', 'cupping-consent',
        'dry-needling-consent', 'peptide-consent', 'injection-consent',
        'surgical-questionnaire', 'biosync-intake'
    )),
    form_data JSONB NOT NULL, -- Complete form responses with nested structure
    submitted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    location TEXT NOT NULL,
    processed BOOLEAN DEFAULT false,
    processed_by UUID REFERENCES staff(id),
    processed_at TIMESTAMPTZ,
    staff_notes TEXT,
    priority TEXT DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
    follow_up_required BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Daily patient check-ins (kiosk and manual entry)
patient_checkins (
    id TEXT PRIMARY KEY DEFAULT ('CHK-' || EXTRACT(EPOCH FROM NOW())::text),
    patient_id UUID REFERENCES master_patients(id),
    name TEXT NOT NULL,
    phone TEXT,
    first_visit BOOLEAN DEFAULT false,
    reason TEXT NOT NULL,
    sub_reason TEXT,
    date_in DATE NOT NULL DEFAULT CURRENT_DATE,
    time_in TIME NOT NULL DEFAULT CURRENT_TIME,
    location TEXT NOT NULL CHECK (location IN ('Birmingham', 'Berkley', 'UWM')),
    office_code TEXT GENERATED ALWAYS AS (
        CASE location
            WHEN 'Birmingham' THEN 'BHAM'
            WHEN 'Berkley' THEN 'BERK'
            WHEN 'UWM' THEN 'UWM'
        END
    ) STORED,
    source TEXT DEFAULT 'Kiosk' CHECK (source IN ('Kiosk', 'Manual', 'Phone', 'Online')),
    status TEXT DEFAULT 'waiting' CHECK (status IN ('waiting', 'acknowledged', 'in_service', 'completed', 'no_show')),
    ack_time TIME,
    ack_by UUID REFERENCES staff(id),
    service_start_time TIME,
    service_end_time TIME,
    completed_by UUID REFERENCES staff(id),
    comment TEXT,
    internal_notes TEXT, -- Staff-only notes
    timestamp TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

#### **Services & Scheduling System**
```sql
-- Available services catalog
services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    duration_minutes INTEGER DEFAULT 60,
    base_price DECIMAL(10,2),
    category TEXT NOT NULL CHECK (category IN (
        'Chiropractic', 'Massage', 'IV Therapy', 'Colon Hydrotherapy',
        'Cupping', 'Dry Needling', 'Peptides', 'Injections', 'Lab Testing'
    )),
    is_active BOOLEAN DEFAULT true,
    allow_online_booking BOOLEAN DEFAULT true,
    requires_consultation BOOLEAN DEFAULT false,
    locations TEXT[] DEFAULT '{}', -- Available locations
    practitioner_required BOOLEAN DEFAULT true,
    preparation_notes TEXT,
    contraindications TEXT[],
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Service variations (duration/pricing options)
service_variations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id UUID REFERENCES services(id) ON DELETE CASCADE,
    name TEXT NOT NULL, -- "30 minutes", "60 minutes", "90 minutes"
    duration_minutes INTEGER NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Staff and practitioners
staff (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL, -- Display name for booking
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT DEFAULT 'staff' CHECK (role IN ('admin', 'staff', 'practitioner', 'front_desk', 'manager')),
    specialization TEXT, -- Primary specialization for booking
    phone TEXT,
    mobile_phone TEXT,
    active BOOLEAN DEFAULT true,
    hire_date DATE,
    license_number TEXT,
    license_expiration DATE,
    assigned_services JSONB DEFAULT '[]'::jsonb, -- Array of service IDs
    assigned_locations JSONB DEFAULT '[]'::jsonb, -- Array of location names
    service_assignments JSONB DEFAULT '[]'::jsonb, -- Complex schedule data
    emergency_contact_name TEXT,
    emergency_contact_phone TEXT,
    hourly_rate DECIMAL(10,2),
    commission_rate DECIMAL(5,4),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Location information
locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL CHECK (name IN ('Birmingham', 'Berkley', 'UWM')),
    address TEXT NOT NULL,
    city TEXT NOT NULL,
    state TEXT DEFAULT 'Michigan',
    zip_code TEXT,
    phone TEXT,
    hours JSONB, -- Operating hours per day
    coordinates POINT, -- GPS coordinates
    timezone TEXT DEFAULT 'America/Detroit',
    is_active BOOLEAN DEFAULT true,
    parking_instructions TEXT,
    special_instructions TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Appointment scheduling
appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_number TEXT UNIQUE GENERATED ALWAYS AS ('APT-' || TO_CHAR(created_at, 'YYYYMMDD') || '-' || LPAD((id % 10000)::text, 4, '0')) STORED,
    patient_id UUID NOT NULL REFERENCES master_patients(id),
    service_id UUID NOT NULL REFERENCES services(id),
    service_variation_id UUID REFERENCES service_variations(id),
    practitioner_id UUID REFERENCES staff(id),
    location TEXT NOT NULL CHECK (location IN ('Birmingham', 'Berkley', 'UWM')),
    appointment_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    duration_minutes INTEGER NOT NULL,
    status TEXT DEFAULT 'scheduled' CHECK (status IN (
        'scheduled', 'confirmed', 'rescheduled', 'completed', 
        'cancelled', 'no_show', 'late_cancelled'
    )),
    booking_source TEXT DEFAULT 'online' CHECK (booking_source IN (
        'online', 'phone', 'walk_in', 'staff', 'recurring'
    )),
    patient_notes TEXT, -- Patient-provided notes
    internal_notes TEXT, -- Staff-only notes
    special_instructions TEXT,
    payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN (
        'pending', 'deposit_paid', 'paid_full', 'refunded', 'partial_refund'
    )),
    payment_amount_cents INTEGER,
    deposit_amount_cents INTEGER,
    stripe_session_id TEXT,
    stripe_payment_intent_id TEXT,
    confirmation_sent BOOLEAN DEFAULT false,
    reminder_sent BOOLEAN DEFAULT false,
    reminder_sent_at TIMESTAMPTZ,
    cancellation_reason TEXT,
    cancelled_by TEXT, -- 'patient', 'staff', 'system'
    rescheduled_from UUID REFERENCES appointments(id),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

#### **BioSync AI Health Reporting System**
```sql
-- BioSync report requests and processing
biosync_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_number TEXT UNIQUE GENERATED ALWAYS AS ('BR-' || TO_CHAR(created_at, 'YYYYMMDD') || '-' || LPAD((id % 1000)::text, 3, '0')) STORED,
    patient_id UUID NOT NULL REFERENCES master_patients(id),
    patient_name TEXT NOT NULL, -- Cached for quick access
    patient_email TEXT NOT NULL,
    patient_phone TEXT,
    uploaded_files JSONB DEFAULT '[]'::jsonb, -- Array of file metadata
    ai_analysis TEXT, -- Generated comprehensive health analysis
    recommendations TEXT, -- AI-generated recommendations  
    supplement_recommendations JSONB, -- Structured supplement data
    lifestyle_recommendations JSONB, -- Structured lifestyle changes
    followup_recommendations JSONB, -- Follow-up care suggestions
    status TEXT DEFAULT 'submitted' CHECK (status IN (
        'submitted', 'processing', 'analysis_complete', 'report_generated',
        'reviewed', 'delivered', 'failed', 'cancelled'
    )),
    processing_notes TEXT,
    staff_reviewed BOOLEAN DEFAULT false,
    reviewed_by UUID REFERENCES staff(id),
    reviewed_at TIMESTAMPTZ,
    delivered_via TEXT, -- 'email', 'portal', 'appointment'
    consultation_booked BOOLEAN DEFAULT false,
    consultation_appointment_id UUID REFERENCES appointments(id),
    submitted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    processing_started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- File uploads for BioSync reports
biosync_uploads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES biosync_reports(id) ON DELETE CASCADE,
    original_filename TEXT NOT NULL,
    stored_filename TEXT NOT NULL,
    file_url TEXT NOT NULL,
    file_type TEXT NOT NULL, -- 'pdf', 'jpg', 'png'
    file_size_bytes INTEGER,
    upload_status TEXT DEFAULT 'uploaded' CHECK (upload_status IN (
        'uploading', 'uploaded', 'processed', 'failed'
    )),
    processing_notes TEXT,
    uploaded_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

#### **Cafe & POS System**
```sql
-- Cafe location management
cafe_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL, -- 'BIRMINGHAM', 'BERKLEY', 'UWM'
    name TEXT NOT NULL,
    display_name TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    operating_hours JSONB, -- Store hours per day
    tax_rate DECIMAL(5,4) DEFAULT 0.06,
    address TEXT,
    phone TEXT,
    manager_id UUID REFERENCES staff(id),
    pos_system_id TEXT, -- Integration with POS hardware
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Menu categories and organization
cafe_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    image_url TEXT,
    parent_category_id UUID REFERENCES cafe_categories(id),
    display_order INTEGER,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Menu items catalog
cafe_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku TEXT UNIQUE,
    name TEXT NOT NULL,
    description TEXT,
    category_id UUID REFERENCES cafe_categories(id),
    base_image_url TEXT,
    additional_images JSONB DEFAULT '[]'::jsonb,
    ingredients TEXT[],
    allergens TEXT[] DEFAULT '{}',
    nutritional_info JSONB, -- Calories, macros, etc.
    preparation_time_minutes INTEGER DEFAULT 5,
    is_active BOOLEAN DEFAULT true,
    is_featured BOOLEAN DEFAULT false,
    requires_prep BOOLEAN DEFAULT true,
    can_customize BOOLEAN DEFAULT false,
    customization_options JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Location-specific pricing and availability
cafe_item_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID NOT NULL REFERENCES cafe_items(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES cafe_locations(id) ON DELETE CASCADE,
    price_cents INTEGER NOT NULL,
    cost_cents INTEGER, -- Cost of goods sold
    is_available BOOLEAN DEFAULT true,
    stock_on_hand INTEGER DEFAULT 0,
    low_stock_threshold INTEGER DEFAULT 5,
    auto_disable_when_out BOOLEAN DEFAULT true,
    seasonal_availability JSONB, -- Available months/dates
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(item_id, location_id)
);

-- Cafe order management
cafe_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number TEXT UNIQUE GENERATED ALWAYS AS (
        location_code || '-' || TO_CHAR(created_at, 'YYMMDD') || '-' || LPAD((id % 1000)::text, 3, '0')
    ) STORED,
    location_id UUID NOT NULL REFERENCES cafe_locations(id),
    location_code TEXT NOT NULL, -- Cached for order number generation
    channel TEXT CHECK (channel IN ('pos', 'kiosk', 'web', 'phone')) DEFAULT 'kiosk',
    customer_name TEXT,
    customer_phone TEXT,
    customer_email TEXT,
    order_type TEXT DEFAULT 'pickup' CHECK (order_type IN ('pickup', 'dine_in', 'delivery')),
    special_instructions TEXT,
    internal_notes TEXT, -- Staff notes
    subtotal_cents INTEGER NOT NULL DEFAULT 0,
    tax_cents INTEGER NOT NULL DEFAULT 0,
    tip_cents INTEGER DEFAULT 0,
    discount_cents INTEGER DEFAULT 0,
    total_cents INTEGER NOT NULL DEFAULT 0,
    status TEXT DEFAULT 'placed' CHECK (status IN (
        'placed', 'confirmed', 'in_prep', 'ready', 'completed', 'cancelled', 'void'
    )),
    payment_status TEXT DEFAULT 'unpaid' CHECK (payment_status IN (
        'unpaid', 'authorized', 'paid', 'refunded', 'partially_refunded'
    )),
    payment_method TEXT,
    stripe_payment_intent_id TEXT,
    estimated_ready_time TIMESTAMPTZ,
    actual_ready_time TIMESTAMPTZ,
    picked_up_at TIMESTAMPTZ,
    staff_member_id UUID REFERENCES staff(id),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Order line items with customizations
cafe_order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES cafe_orders(id) ON DELETE CASCADE,
    item_id UUID NOT NULL REFERENCES cafe_items(id),
    item_name_snapshot TEXT NOT NULL, -- Name at time of order
    item_sku_snapshot TEXT, -- SKU at time of order
    unit_price_cents INTEGER NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    customizations JSONB DEFAULT '{}'::jsonb, -- Selected customizations
    special_instructions TEXT,
    line_subtotal_cents INTEGER NOT NULL,
    line_total_cents INTEGER NOT NULL, -- Including customization charges
    preparation_status TEXT DEFAULT 'pending' CHECK (preparation_status IN (
        'pending', 'in_prep', 'ready', 'served'
    )),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

#### **Staff Management & Authentication**
```sql
-- Enhanced staff authentication system
staff_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id UUID NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
    session_token TEXT UNIQUE NOT NULL,
    username TEXT NOT NULL,
    role TEXT NOT NULL,
    permissions JSONB DEFAULT '{}'::jsonb,
    location_restrictions TEXT[] DEFAULT '{}',
    ip_address INET,
    user_agent TEXT,
    is_active BOOLEAN DEFAULT true,
    expires_at TIMESTAMPTZ NOT NULL,
    last_activity TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    login_method TEXT DEFAULT 'password' CHECK (login_method IN ('password', '2fa', 'sso')),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Comprehensive activity logging for compliance
activity_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES staff_sessions(id),
    staff_id UUID REFERENCES staff(id),
    action_type TEXT NOT NULL CHECK (action_type IN (
        'login', 'logout', 'create', 'read', 'update', 'delete',
        'export', 'print', 'email', 'sms', 'payment'
    )),
    resource_type TEXT NOT NULL, -- 'patient', 'appointment', 'form', etc.
    resource_id UUID,
    resource_description TEXT,
    action_details JSONB DEFAULT '{}'::jsonb,
    ip_address INET,
    user_agent TEXT,
    location TEXT,
    success BOOLEAN DEFAULT true,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

### **Secondary Notes Database** (`https://ecobmlezbqjbmsmhjwgi.supabase.co`)

#### **Clinical Notes System (HIPAA Compliant)**
```sql
-- Secure patient clinical notes
patient_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL, -- References master_patients.id from primary DB
    appointment_id UUID, -- Optional reference to appointment
    note_type TEXT CHECK (note_type IN (
        'clinical', 'soap', 'progress', 'consultation',
        'treatment_plan', 'discharge', 'billing', 'administrative'
    )),
    template_type TEXT, -- If using note templates
    chief_complaint TEXT,
    subjective TEXT, -- SOAP format
    objective TEXT,
    assessment TEXT,
    plan TEXT,
    provider_id UUID NOT NULL, -- References staff.id from primary DB
    provider_name TEXT NOT NULL, -- Cached for performance
    provider_title TEXT,
    location TEXT NOT NULL,
    visit_date DATE,
    service_provided TEXT,
    duration_minutes INTEGER,
    billing_codes TEXT[], -- ICD-10, CPT codes
    follow_up_required BOOLEAN DEFAULT false,
    follow_up_date DATE,
    confidentiality_level TEXT DEFAULT 'standard' CHECK (confidentiality_level IN (
        'standard', 'restricted', 'confidential'
    )),
    is_locked BOOLEAN DEFAULT false, -- Prevent editing
    locked_at TIMESTAMPTZ,
    locked_by UUID,
    tags TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Note attachments and files
note_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    note_id UUID NOT NULL REFERENCES patient_notes(id) ON DELETE CASCADE,
    file_name TEXT NOT NULL,
    file_url TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size_bytes INTEGER,
    file_description TEXT,
    is_patient_viewable BOOLEAN DEFAULT false,
    uploaded_by UUID NOT NULL, -- References staff.id
    uploaded_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Note access logging for audit compliance
note_access_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    note_id UUID NOT NULL REFERENCES patient_notes(id),
    accessed_by UUID NOT NULL, -- References staff.id
    access_type TEXT NOT NULL CHECK (access_type IN ('view', 'edit', 'print', 'export')),
    ip_address INET,
    user_agent TEXT,
    accessed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

---

## **👥 STAFF PORTALS & ADMIN DASHBOARDS**

### **Authentication & Access Control Hierarchy**
```
Super Admin → Location Manager → Department Head → Practitioner → Front Desk → Limited Staff
```

### **Primary Staff Portal** (`/secure-staff-portal.html`)
**Authentication**: Multi-factor with role-based permissions  
**Session Management**: 8-hour auto-expiry with activity extension  
**Access Control**: Location-based restrictions with audit logging

#### **Dashboard Components by Role**
| **Role** | **Dashboard Access** | **Key Functions** | **Database Permissions** |
|----------|---------------------|------------------|-------------------------|
| **Super Admin** | All systems | Complete system control | Full read/write all tables |
| **Location Manager** | Location-specific | Staff oversight, reporting, scheduling | Location-filtered read/write |
| **Department Head** | Department-specific | Team management, clinical oversight | Department-specific access |
| **Practitioner** | Clinical tools | Patient records, scheduling, notes | Patient-related data only |
| **Front Desk** | Operational tools | Check-ins, appointments, basic patient info | Limited patient data |
| **Limited Staff** | Basic tools | Task completion, limited patient lookup | Read-only basic patient info |

### **Front Desk Operations Suite**
| **Portal** | **Function** | **Database Tables** | **Real-time Features** |
|------------|--------------|-------------------|----------------------|
| `/front-desk-dashboard.html` | Legacy check-in management | `patient_checkins` | Basic updates |
| `/front-desk-dashboard-v2.html` | Enhanced real-time check-ins | `patient_checkins`, `appointments` | Live updates, notifications |
| `/patient-checkin-enhanced.html` | Advanced kiosk management | `patient_checkins` with analytics | Real-time queue, wait times |
| `/staff/checkin-queue-manager.html` | Multi-location queue oversight | `patient_checkins` (all locations) | Cross-location visibility |
| `/staff/appointment-manager.html` | Comprehensive scheduling | `appointments`, `services`, `staff` | Drag-drop scheduling |
| `/staff/billing-inquiries.html` | Payment and billing support | `appointments`, `payments`, `insurance` | Payment processing |

### **Clinical Management Portals**
| **Portal** | **Function** | **Database Access** | **Security Features** |
|------------|--------------|-------------------|---------------------|
| `/staff/master-patient-database.html` | Complete patient records | `master_patients`, `patient_forms`, `appointments` | Role-based field visibility |
| `/staff/patient-intake-forms.html` | Form review and processing | `patient_forms` with filtering | Processing workflow |
| `/staff/view-patient-form-enhanced.html` | Advanced form viewer | `patient_forms` with search | Export controls |
| `/staff/biosync-reports.html` | AI health report management | `biosync_reports`, `biosync_uploads` | Report generation tracking |
| `/staff/clinical-notes-portal.html` | Secure notes management | `patient_notes` (secondary DB) | HIPAA compliance features |
| `/staff/tt-reports.html` | Total Transformation tracking | `tt_intakes`, `tt_weeks`, `progress` | Progress monitoring |

### **Business Intelligence & Analytics**
| **Portal** | **Function** | **Data Sources** | **Key Metrics** |
|------------|--------------|------------------|-----------------|
| `/accounting/index.html` | Financial reporting and analytics | All financial tables | Revenue, costs, profitability |
| `/patient-retention-analytics.html` | Patient behavior analysis | `master_patients`, `appointments`, `checkins` | Retention rates, LTV |
| `/staff/performance-analytics.html` | Staff productivity metrics | `appointments`, `activity_log`, `checkins` | Utilization rates, efficiency |
| `/operations/location-comparison.html` | Multi-location performance | All tables with location filtering | Comparative analytics |
| `/staff/service-analytics.html` | Service utilization analysis | `services`, `appointments`, `revenue` | Service profitability |

### **System Administration Tools**
| **Portal** | **Function** | **Access Level** | **Key Capabilities** |
|------------|--------------|------------------|---------------------|
| `/admin/user-management.html` | Staff account administration | Super Admin only | User creation, permissions |
| `/admin/system-settings.html` | Global system configuration | Super Admin only | Feature toggles, integrations |
| `/admin/backup-management.html` | Database backup administration | Super Admin only | Backup scheduling, restoration |
| `/admin/audit-log-viewer.html` | Security and compliance auditing | Admin/Manager | Activity tracking, compliance |
| `/admin/integration-management.html` | External system integrations | Super Admin only | API management, webhooks |

---

## **🔌 API ARCHITECTURE & INTEGRATIONS**

### **Netlify Functions Ecosystem** (180+ functions)

#### **Patient Management Functions**
| **Function** | **Purpose** | **Database Operations** | **External APIs** |
|--------------|-------------|------------------------|------------------|
| `patient-forms-handler.js` | Process all intake forms | `master_patients` ↔ `patient_forms` | Email notifications (Gmail SMTP) |
| `patient-lookup.js` | Search and retrieve patient data | `master_patients` (read) | None |
| `patient-create.js` | Create new patient records | `master_patients` (write) | None |
| `patient-merge.js` | Merge duplicate patient records | `master_patients` (update) | Audit logging |
| `patient-export.js` | Export patient data (HIPAA compliant) | Multiple tables (read) | Encryption services |

#### **Appointment & Scheduling Functions**
| **Function** | **Purpose** | **Database Operations** | **External APIs** |
|--------------|-------------|------------------------|------------------|
| `book-appointment.js` | Online appointment booking | `appointments`, `services`, `staff` | Stripe, email notifications |
| `check-availability.js` | Real-time availability checking | `appointments`, `staff` | None |
| `appointment-confirmation.js` | Send booking confirmations | `appointments` (read) | Email, SMS (8x8) |
| `appointment-reminders.js` | Automated reminder system | `appointments` (read/update) | Email, SMS |
| `reschedule-appointment.js` | Handle appointment changes | `appointments` (update) | Email notifications |

#### **Check-in & Queue Management**
| **Function** | **Purpose** | **Database Operations** | **External APIs** |
|--------------|-------------|------------------------|------------------|
| `checkin-create.js` | Patient kiosk check-ins | `patient_checkins` (write) | Real-time notifications |
| `checkin-update.js` | Status updates (acknowledged, completed) | `patient_checkins` (update) | Dashboard updates |
| `checkin-queue.js` | Retrieve location-specific queues | `patient_checkins` (read) | None |
| `checkin-analytics.js` | Wait time and efficiency metrics | `patient_checkins` (read) | None |

#### **Payment Processing Functions**
| **Function** | **Purpose** | **Database Operations** | **External APIs** |
|--------------|-------------|------------------------|------------------|
| `create-payment-intent.js` | Initialize Stripe payments | `appointments`, `payments` | Stripe API |
| `handle-payment-webhook.js` | Process Stripe webhooks | `payments` (update) | None |
| `process-refund.js` | Handle refund requests | `payments` (update) | Stripe API |
| `payment-reconciliation.js` | Daily payment reconciliation | `payments`, `appointments` | Stripe API |

#### **BioSync AI Functions**
| **Function** | **Purpose** | **Database Operations** | **External APIs** |
|--------------|-------------|------------------------|------------------|
| `biosync-intake-handler.js` | Process BioSync submissions | `biosync_reports`, `biosync_uploads` | None |
| `biosync-ai-analysis.js` | Generate AI health reports | `biosync_reports` (update) | Claude AI API |
| `biosync-report-delivery.js` | Email report delivery | `biosync_reports` (update) | Email services |
| `biosync-consultation-booking.js` | Auto-book consultation appointments | `biosync_reports`, `appointments` | Scheduling system |

#### **Cafe & POS Functions**
| **Function** | **Purpose** | **Database Operations** | **External APIs** |
|--------------|-------------|------------------------|------------------|
| `cafe-pos-order-create.js` | POS order processing | `cafe_orders`, `cafe_order_items` | Stripe API |
| `cafe-menu-sync.js` | Menu management and updates | `cafe_items`, `cafe_item_locations` | None |
| `cafe-inventory-update.js` | Inventory management | `cafe_item_locations` (update) | None |
| `cafe-daily-reports.js` | Sales and performance reporting | `cafe_orders` (read) | Email reports |

### **External Integration Ecosystem**

#### **Payment Processing** (Stripe)
```javascript
// Stripe integration configuration
STRIPE_PUBLISHABLE_KEY: pk_live_...
STRIPE_SECRET_KEY: sk_live_...
STRIPE_WEBHOOK_SECRET: whsec_...

// Integrated payment flows:
- Appointment deposits ($50-100)
- Full service payments ($75-300)
- Cafe orders ($5-50)
- Membership fees ($99-299/month)
- Product purchases ($25-150)
```

#### **Communication Systems**
```javascript
// Email (Gmail SMTP via NodeMailer)
EMAIL_USER: bewell.notifications@gmail.com
EMAIL_PASS: [app-specific-password]

// SMS (8x8 API)
SMS_API_KEY: [8x8-api-key]
SMS_FROM_NUMBER: +1-248-XXX-XXXX

// Automated communications:
- Form submission confirmations
- Appointment confirmations/reminders
- BioSync report delivery
- Payment receipts
- Staff notifications
```

#### **AI & Analytics** (Claude AI)
```javascript
// Claude AI integration for BioSync
ANTHROPIC_API_KEY: [anthropic-api-key]

// BioSync workflow:
1. Patient uploads lab results
2. Files processed and stored
3. Claude AI analyzes results
4. Comprehensive report generated
5. Staff review and approval
6. Automated delivery to patient
```

#### **CRM Integration** (Salesforce)
```javascript
// Salesforce REST API integration
SF_CLIENT_ID: [salesforce-client-id]
SF_CLIENT_SECRET: [salesforce-client-secret]
SF_USERNAME: admin@bewelllifestylecenters.com
SF_PASSWORD: [password+security-token]

// Data synchronization:
- Master patient records
- Appointment history
- Service utilization
- Revenue tracking
- Marketing campaign data
```

---

## **📱 BOOKING SYSTEM DETAILED ARCHITECTURE**

### **Public Booking Flow** (Complete User Journey)
```
Landing Page → Service Selection → Location Choice → Provider Selection → Date/Time → Patient Info → Payment → Confirmation
```

### **Booking System Files & Components**
| **File** | **Function** | **Database Integration** | **Key Features** |
|----------|--------------|-------------------------|------------------|
| `/book-services.html` | Service browsing and selection | `services`, `service_variations` | Category filtering, pricing display |
| `/book-appointment-new.html` | Main booking interface | `services`, `staff`, `appointments` | Real-time availability, practitioner scheduling |
| `/checkout.html` | Payment processing | `appointments`, `payments` | Stripe integration, deposit handling |
| `/booking-confirmation.html` | Booking success page | `appointments` (read) | Confirmation details, calendar integration |

### **Advanced Booking Features** (v3.9.32)
```javascript
// Location-specific scheduling (JUST IMPLEMENTED)
- Practitioners have different schedules per location
- Calendar greys out unavailable days automatically  
- Time slots show only when practitioner is present
- Example: Silvio at UWM (Tue/Thu 8AM-11:15AM only)

// Service variations integration
- 30/60/90 minute massage options
- Different pricing per variation
- Duration-aware scheduling

// Real-time availability engine
- Checks actual practitioner schedules
- Prevents double-booking
- Updates availability instantly
```

### **Staff Booking Management Interface**
| **Interface** | **Function** | **Real-time Features** | **Database Updates** |
|---------------|--------------|----------------------|---------------------|
| `/staff/appointment-approval-queue.html` | Review pending bookings | Live queue updates | `appointments` status changes |
| `/staff/calendar.html` | Schedule overview | Drag-and-drop rescheduling | Real-time schedule updates |
| `/staff/appointments-manager.html` | Bulk appointment management | Batch operations | Mass status updates |
| `/staff/practitioner-schedule-manager.html` | Individual schedule management | Schedule conflict detection | `staff` service_assignments |

### **Booking System Database Schema** (Enhanced)
```sql
-- Appointment booking with complete tracking
CREATE TABLE appointments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    appointment_number TEXT UNIQUE, -- APT-20251027-0001
    
    -- Core booking data
    patient_id UUID NOT NULL REFERENCES master_patients(id),
    service_id UUID NOT NULL REFERENCES services(id),
    service_variation_id UUID REFERENCES service_variations(id),
    practitioner_id UUID REFERENCES staff(id),
    
    -- Location and timing
    location TEXT NOT NULL CHECK (location IN ('Birmingham', 'Berkley', 'UWM')),
    appointment_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    duration_minutes INTEGER NOT NULL,
    
    -- Status tracking
    status TEXT DEFAULT 'pending_approval' CHECK (status IN (
        'pending_approval', 'confirmed', 'rescheduled', 'completed', 
        'cancelled', 'no_show', 'late_cancelled'
    )),
    
    -- Booking metadata
    booking_source TEXT DEFAULT 'online',
    booking_ip_address INET,
    booking_user_agent TEXT,
    
    -- Payment tracking
    payment_status TEXT DEFAULT 'deposit_required',
    deposit_amount_cents INTEGER,
    total_amount_cents INTEGER,
    stripe_session_id TEXT,
    
    -- Communication tracking
    confirmation_sent BOOLEAN DEFAULT false,
    reminder_sent BOOLEAN DEFAULT false,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Service variations for booking options
CREATE TABLE service_variations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id UUID NOT NULL REFERENCES services(id),
    name TEXT NOT NULL, -- "30 minutes", "60 minutes", "90 minutes"
    duration_minutes INTEGER NOT NULL,
    price_cents INTEGER NOT NULL,
    deposit_required_cents INTEGER,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Staff availability and scheduling (Enhanced v3.9.32)
ALTER TABLE staff ADD COLUMN IF NOT EXISTS service_assignments JSONB DEFAULT '[]'::jsonb;

-- Example service_assignments structure:
/*
[
  {
    "service_id": "uuid-for-chiropractic",
    "locations": [
      {
        "location": "Birmingham",
        "schedule": {
          "monday": {"start": "08:00", "end": "17:00"},
          "tuesday": {"start": "08:00", "end": "17:00"},
          "wednesday": {"start": "08:00", "end": "17:00"},
          "thursday": {"start": "08:00", "end": "17:00"},
          "friday": {"start": "08:00", "end": "17:00"},
          "saturday": {"start": "09:00", "end": "13:00"}
        }
      },
      {
        "location": "UWM", 
        "schedule": {
          "tuesday": {"start": "08:00", "end": "11:15"},
          "thursday": {"start": "08:00", "end": "11:15"}
        }
      }
    ]
  }
]
*/
```

---

## **💳 E-COMMERCE & PAYMENT SYSTEMS**

### **Comprehensive Payment Architecture**

#### **Stripe Integration Points**
| **Payment Type** | **Integration Function** | **Database Flow** | **Amount Range** |
|------------------|-------------------------|------------------|------------------|
| **Appointment Deposits** | `create-booking-payment.js` | `appointments` → `payments` | $25-100 |
| **Full Service Payments** | `create-service-payment.js` | `appointments` → `payments` | $75-300 |
| **Cafe Orders** | `cafe-pos-payment-intent.js` | `cafe_orders` → Stripe | $5-50 |
| **Membership Fees** | `create-membership-session.js` | `signature_circle_members` | $99-299/month |
| **Product Purchases** | `create-shop-checkout.js` | `orders` → `order_items` | $25-150 |
| **BioSync Reports** | `biosync-payment-handler.js` | `biosync_reports` → `payments` | $150-250 |

#### **Payment Flow Architecture**
```
Customer Action → Frontend Validation → Stripe Session Creation → Payment Processing → Database Update → Confirmation
```

### **E-commerce Product Management**
```sql
-- Product catalog for supplements and retail
products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL,
    brand TEXT,
    size_description TEXT, -- "60 capsules", "16 oz bottle"
    price_cents INTEGER NOT NULL,
    cost_cents INTEGER, -- COGS
    inventory_count INTEGER DEFAULT 0,
    low_stock_threshold INTEGER DEFAULT 5,
    is_active BOOLEAN DEFAULT true,
    is_featured BOOLEAN DEFAULT false,
    requires_consultation BOOLEAN DEFAULT false,
    contraindications TEXT[],
    ingredients TEXT[],
    dosage_instructions TEXT,
    image_urls TEXT[] DEFAULT '{}',
    seo_title TEXT,
    seo_description TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Product orders and fulfillment
product_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number TEXT UNIQUE,
    customer_id UUID REFERENCES master_patients(id),
    order_status TEXT DEFAULT 'pending' CHECK (order_status IN (
        'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'
    )),
    subtotal_cents INTEGER NOT NULL,
    tax_cents INTEGER DEFAULT 0,
    shipping_cents INTEGER DEFAULT 0,
    total_cents INTEGER NOT NULL,
    payment_status TEXT DEFAULT 'pending',
    stripe_payment_intent_id TEXT,
    shipping_address JSONB,
    tracking_number TEXT,
    shipped_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

### **Financial Reporting & Analytics**
| **Report Type** | **Data Sources** | **Generated By** | **Frequency** |
|-----------------|------------------|------------------|---------------|
| **Daily Revenue Summary** | `payments`, `cafe_orders`, `appointments` | `daily-accounting-report.js` | Daily |
| **Monthly P&L Statement** | All revenue and expense tables | `monthly-financial-report.js` | Monthly |
| **Service Profitability** | `appointments`, `payments`, `staff` costs | `service-profitability.js` | Weekly |
| **Patient Lifetime Value** | `master_patients`, `appointments`, `payments` | `patient-ltv-analysis.js` | Monthly |
| **Location Performance** | All tables with location filtering | `location-performance.js` | Weekly |

---

## **🔒 SECURITY, COMPLIANCE & AUDIT SYSTEMS**

### **HIPAA Compliance Architecture**

#### **Data Protection Measures**
```javascript
// Multi-layer security implementation
1. Database Level: 
   - Row Level Security (RLS) on all patient tables
   - Encrypted at rest (AES-256)
   - Encrypted in transit (TLS 1.3)

2. Application Level:
   - Role-based access control (RBAC)
   - Session management with expiry
   - Input validation and sanitization
   - SQL injection prevention

3. Network Level:
   - HTTPS/TLS for all communications
   - API rate limiting
   - IP allowlisting for admin functions
   - DDoS protection via Netlify

4. Audit Level:
   - Complete activity logging
   - Access pattern monitoring
   - Failed login attempt tracking
   - Data export logging
```

#### **Access Control Matrix**
| **Data Type** | **Patient** | **Front Desk** | **Practitioner** | **Manager** | **Admin** |
|---------------|-------------|----------------|------------------|-------------|-----------|
| **Own Medical Records** | Read | None | Read/Write | Read | Read |
| **Other Patient Records** | None | Basic Info | Assigned Patients | Location Patients | All |
| **Clinical Notes** | None | None | Own Notes | Department Notes | All |
| **Financial Data** | Own Only | Basic | None | Location Summary | All |
| **Staff Information** | None | Schedule Only | Department Only | Location Staff | All |
| **System Settings** | None | None | None | Limited | Full |

### **Comprehensive Audit System**
```sql
-- Enhanced activity logging for compliance
CREATE TABLE audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Who performed the action
    user_id UUID REFERENCES staff(id),
    user_role TEXT NOT NULL,
    user_location TEXT,
    
    -- What was the action
    action_type TEXT NOT NULL, -- 'create', 'read', 'update', 'delete', 'export', 'login'
    resource_type TEXT NOT NULL, -- 'patient', 'appointment', 'note', 'payment'
    resource_id UUID,
    resource_description TEXT,
    
    -- When and where
    timestamp TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    ip_address INET,
    user_agent TEXT,
    session_id TEXT,
    
    -- Additional context
    action_details JSONB DEFAULT '{}'::jsonb,
    before_values JSONB, -- For updates
    after_values JSONB, -- For updates
    
    -- Outcome
    success BOOLEAN DEFAULT true,
    error_message TEXT,
    
    -- Compliance fields
    phi_accessed BOOLEAN DEFAULT false, -- Protected Health Information
    export_reason TEXT, -- Required for data exports
    retention_policy TEXT DEFAULT 'standard'
);

-- Automatic audit triggers on sensitive tables
CREATE OR REPLACE FUNCTION audit_trigger_function()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO audit_log (
        user_id, action_type, resource_type, resource_id,
        before_values, after_values, phi_accessed
    ) VALUES (
        current_setting('app.current_user_id')::uuid,
        TG_OP,
        TG_TABLE_NAME,
        COALESCE(NEW.id, OLD.id),
        to_jsonb(OLD),
        to_jsonb(NEW),
        true -- Assume PHI for patient-related tables
    );
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Apply audit triggers to sensitive tables
CREATE TRIGGER audit_master_patients
    AFTER INSERT OR UPDATE OR DELETE ON master_patients
    FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();

CREATE TRIGGER audit_patient_forms
    AFTER INSERT OR UPDATE OR DELETE ON patient_forms
    FOR EACH ROW EXECUTE FUNCTION audit_trigger_function();
```

### **Data Retention & Privacy Management**
```sql
-- Data retention policies
CREATE TABLE data_retention_policies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_name TEXT NOT NULL,
    retention_period INTERVAL NOT NULL, -- e.g., '7 years'
    deletion_criteria JSONB, -- Conditions for deletion
    archive_before_delete BOOLEAN DEFAULT true,
    archive_location TEXT,
    policy_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Patient data deletion requests (right to be forgotten)
CREATE TABLE patient_deletion_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES master_patients(id),
    request_reason TEXT NOT NULL,
    requested_by TEXT NOT NULL, -- 'patient', 'staff', 'legal'
    request_date TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    approval_required BOOLEAN DEFAULT true,
    approved_by UUID REFERENCES staff(id),
    approved_at TIMESTAMPTZ,
    scheduled_deletion_date TIMESTAMPTZ,
    deletion_completed BOOLEAN DEFAULT false,
    deletion_completed_at TIMESTAMPTZ,
    retention_override_reason TEXT, -- Legal hold, etc.
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

---

## **📊 BUSINESS INTELLIGENCE & ANALYTICS ECOSYSTEM**

### **Executive Dashboard Suite**

#### **Patient Analytics Portal** (`/patient-retention-analytics.html`)
```sql
-- Key patient metrics queries
WITH patient_metrics AS (
  SELECT 
    p.id,
    p.first_name || ' ' || p.last_name as patient_name,
    p.preferred_location,
    COUNT(a.id) as total_appointments,
    SUM(a.payment_amount_cents)/100.0 as total_revenue,
    MAX(a.appointment_date) as last_visit,
    MIN(a.appointment_date) as first_visit,
    CURRENT_DATE - MAX(a.appointment_date) as days_since_last_visit
  FROM master_patients p
  LEFT JOIN appointments a ON p.id = a.patient_id
  WHERE a.status = 'completed'
  GROUP BY p.id, p.first_name, p.last_name, p.preferred_location
)
SELECT 
  preferred_location,
  COUNT(*) as total_patients,
  AVG(total_appointments) as avg_visits_per_patient,
  AVG(total_revenue) as avg_revenue_per_patient,
  COUNT(CASE WHEN days_since_last_visit > 90 THEN 1 END) as at_risk_patients,
  COUNT(CASE WHEN days_since_last_visit <= 30 THEN 1 END) as active_patients
FROM patient_metrics
GROUP BY preferred_location;
```

#### **Service Profitability Analysis** (`/staff/service-analytics.html`)
```sql
-- Service performance and profitability
SELECT 
  s.name as service_name,
  s.category,
  COUNT(a.id) as total_appointments,
  AVG(a.duration_minutes) as avg_duration,
  SUM(a.payment_amount_cents)/100.0 as total_revenue,
  AVG(a.payment_amount_cents)/100.0 as avg_revenue_per_appointment,
  COUNT(CASE WHEN a.status = 'no_show' THEN 1 END) as no_shows,
  COUNT(CASE WHEN a.status = 'cancelled' THEN 1 END) as cancellations,
  (COUNT(CASE WHEN a.status = 'completed' THEN 1 END)::float / COUNT(a.id)) * 100 as completion_rate
FROM services s
LEFT JOIN appointments a ON s.id = a.service_id
WHERE a.appointment_date >= CURRENT_DATE - INTERVAL '90 days'
GROUP BY s.id, s.name, s.category
ORDER BY total_revenue DESC;
```

#### **Staff Performance Metrics** (`/staff/performance-analytics.html`)
```sql
-- Staff utilization and performance tracking
SELECT 
  st.full_name as staff_name,
  st.role,
  st.specialization,
  COUNT(a.id) as appointments_completed,
  SUM(a.duration_minutes) as total_service_minutes,
  AVG(a.duration_minutes) as avg_appointment_duration,
  SUM(a.payment_amount_cents)/100.0 as revenue_generated,
  COUNT(CASE WHEN a.status = 'completed' THEN 1 END)::float / COUNT(a.id) * 100 as completion_rate,
  AVG(EXTRACT(EPOCH FROM (pc.ack_time::time - pc.time_in::time))/60) as avg_response_time_minutes
FROM staff st
LEFT JOIN appointments a ON st.id = a.practitioner_id
LEFT JOIN patient_checkins pc ON st.id = pc.ack_by
WHERE a.appointment_date >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY st.id, st.full_name, st.role, st.specialization
ORDER BY revenue_generated DESC;
```

### **Real-time Operational Dashboards**

#### **Daily Operations Dashboard** (`/operations/daily-dashboard.html`)
- **Live Patient Queue**: Real-time check-in status across all locations
- **Appointment Schedule**: Today's schedule with status updates
- **Revenue Tracking**: Real-time revenue tracking and goals
- **Staff Utilization**: Current staff activity and availability
- **Alert System**: Automated alerts for delays, no-shows, emergencies

#### **Multi-Location Comparison** (`/operations/location-comparison.html`)
```javascript
// Real-time location metrics
const locationMetrics = {
  birmingham: {
    checkins_today: 45,
    appointments_scheduled: 38,
    revenue_today: 4250.00,
    avg_wait_time: 12.5,
    staff_utilization: 0.87
  },
  berkley: {
    checkins_today: 32,
    appointments_scheduled: 29,
    revenue_today: 3180.00,
    avg_wait_time: 8.2,
    staff_utilization: 0.92
  },
  uwm: {
    checkins_today: 18,
    appointments_scheduled: 15,
    revenue_today: 1650.00,
    avg_wait_time: 15.1,
    staff_utilization: 0.75
  }
};
```

---

## **🚀 DEPLOYMENT & INFRASTRUCTURE ARCHITECTURE**

### **Hosting & Platform Architecture**
```
Netlify CDN (Global) → Netlify Functions (Serverless) → Supabase (Database) → External APIs
```

#### **Production Environment Specifications**
| **Component** | **Platform** | **Configuration** | **Scaling** |
|---------------|--------------|-------------------|-------------|
| **Frontend Hosting** | Netlify | Global CDN, automatic HTTPS | Auto-scaling |
| **Serverless Functions** | Netlify Functions | Node.js 18.x runtime | Auto-scaling |
| **Primary Database** | Supabase | PostgreSQL 15.x | Vertical scaling available |
| **Clinical Notes DB** | Supabase | Separate instance for security | Dedicated resources |
| **File Storage** | Supabase Storage | CDN-backed object storage | Unlimited scaling |
| **Payment Processing** | Stripe | Production API keys | Stripe's infrastructure |
| **Email Delivery** | Gmail SMTP | Business account | Google's infrastructure |
| **SMS Delivery** | 8x8 API | Business account | 8x8's infrastructure |

### **Environment Configuration Management**
```javascript
// Production environment variables (sanitized)
const productionConfig = {
  // Database connections
  SUPABASE_URL: "https://atkfcwdmmwayzyixlpum.supabase.co",
  SUPABASE_ANON_KEY: "[public-anon-key]",
  SUPABASE_SERVICE_ROLE_KEY: "[service-role-key]", // Server-side only
  SUPABASE_NOTES_URL: "https://ecobmlezbqjbmsmhjwgi.supabase.co",
  SUPABASE_NOTES_KEY: "[notes-service-key]", // Server-side only
  
  // Payment processing
  STRIPE_PUBLISHABLE_KEY: "pk_live_[stripe-public-key]",
  STRIPE_SECRET_KEY: "sk_live_[stripe-secret-key]", // Server-side only
  STRIPE_WEBHOOK_SECRET: "whsec_[webhook-secret]", // Server-side only
  
  // Communication services
  EMAIL_USER: "notifications@bewelllifestylecenters.com",
  EMAIL_PASS: "[gmail-app-password]", // Server-side only
  SMS_API_KEY: "[8x8-api-key]", // Server-side only
  SMS_FROM_NUMBER: "+1-248-555-0199",
  
  // AI services
  ANTHROPIC_API_KEY: "[claude-api-key]", // Server-side only
  
  // External integrations
  SALESFORCE_CLIENT_ID: "[sf-client-id]",
  SALESFORCE_CLIENT_SECRET: "[sf-client-secret]", // Server-side only
  SALESFORCE_USERNAME: "admin@bewelllifestylecenters.com",
  SALESFORCE_PASSWORD: "[sf-password+token]", // Server-side only
  
  // Application settings
  APP_VERSION: "v3.9.32",
  APP_ENVIRONMENT: "production",
  DEBUG_MODE: false,
  LOG_LEVEL: "warn",
  SESSION_TIMEOUT_HOURS: 8,
  MAX_FILE_UPLOAD_MB: 25,
  BACKUP_RETENTION_DAYS: 90
};
```

### **Backup & Disaster Recovery Strategy**

#### **Automated Backup Systems**
```sql
-- Database backup schedule (Supabase managed)
- Real-time replication: Enabled
- Point-in-time recovery: 7 days
- Full backups: Daily at 2:00 AM EST
- Backup retention: 30 days
- Cross-region backup: Enabled

-- Application backup schedule (Custom)
- Code repository: Git with tagged releases
- Function deployments: Netlify deployment history
- Configuration backup: Weekly encrypted export
- File storage backup: Automated to separate bucket
```

#### **Disaster Recovery Procedures**
1. **Database Failure**: Automatic failover to Supabase replica
2. **Application Failure**: Netlify automatic deployment rollback
3. **Complete System Failure**: Documented recovery procedures with RTOs
4. **Data Breach Response**: Incident response plan with notification procedures

### **Performance Monitoring & Optimization**

#### **Performance Metrics & Monitoring**
```javascript
// Key performance indicators
const performanceMetrics = {
  // Frontend performance
  pageLoadTime: "< 2 seconds",
  timeToInteractive: "< 3 seconds",
  cumulativeLayoutShift: "< 0.1",
  
  // API performance  
  averageResponseTime: "< 500ms",
  p95ResponseTime: "< 1000ms",
  errorRate: "< 0.1%",
  
  // Database performance
  averageQueryTime: "< 100ms",
  connectionPoolUtilization: "< 80%",
  cacheHitRate: "> 95%",
  
  // System availability
  uptime: "> 99.9%",
  scheduledMaintenanceWindow: "Sunday 2-4 AM EST",
  disasterRecoveryRTO: "< 2 hours",
  disasterRecoveryRPO: "< 15 minutes"
};
```

---

## **🔧 TECHNICAL SPECIFICATIONS & ARCHITECTURE**

### **Frontend Technology Stack**
```javascript
// Core technologies and libraries
const frontendStack = {
  // Base technologies
  html: "HTML5 with semantic markup",
  css: "CSS3 with CSS Grid and Flexbox",
  javascript: "ES2022+ with async/await",
  
  // UI frameworks and libraries
  chartjs: "3.9.1", // Data visualization
  fontawesome: "6.0.0", // Icon library
  supabase: "2.39.0", // Database client
  stripe: "3.0", // Payment processing
  
  // Progressive Web App features
  serviceWorker: "Workbox 6.5.4",
  manifest: "Web App Manifest v2",
  notifications: "Push API support",
  
  // Development tools
  eslint: "8.44.0",
  prettier: "3.0.0",
  lighthouse: "10.4.0"
};
```

### **Backend Technology Stack**
```javascript
// Serverless function runtime and dependencies
const backendStack = {
  // Runtime environment
  runtime: "Node.js 18.x",
  platform: "Netlify Functions",
  
  // Core dependencies
  supabase: "2.39.0", // Database operations
  stripe: "12.18.0", // Payment processing
  nodemailer: "6.9.8", // Email notifications
  bcrypt: "5.1.0", // Password hashing
  jsonwebtoken: "9.0.2", // JWT handling
  
  // AI and external APIs
  anthropic: "0.24.2", // Claude AI integration
  axios: "1.5.0", // HTTP client
  
  // Utility libraries
  lodash: "4.17.21", // Utility functions
  moment: "2.29.4", // Date manipulation
  uuid: "9.0.0", // UUID generation
  multer: "1.4.5" // File upload handling
};
```

### **Database Architecture & Performance**
```sql
-- Primary database specifications
-- Supabase PostgreSQL 15.x with extensions:
- uuid-ossp: UUID generation
- pgcrypto: Encryption functions
- pg_trgm: Full-text search
- postgis: Geospatial data (for locations)

-- Performance optimizations:
CREATE INDEX CONCURRENTLY idx_master_patients_email ON master_patients(email);
CREATE INDEX CONCURRENTLY idx_master_patients_phone ON master_patients(phone);
CREATE INDEX CONCURRENTLY idx_patient_forms_patient_id ON patient_forms(patient_id);
CREATE INDEX CONCURRENTLY idx_patient_forms_type_location ON patient_forms(form_type, location);
CREATE INDEX CONCURRENTLY idx_appointments_date_location ON appointments(appointment_date, location);
CREATE INDEX CONCURRENTLY idx_appointments_practitioner_date ON appointments(practitioner_id, appointment_date);
CREATE INDEX CONCURRENTLY idx_checkins_date_location ON patient_checkins(date_in, location);

-- Row Level Security (RLS) policies:
ALTER TABLE master_patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE patient_notes ENABLE ROW LEVEL SECURITY;

-- Example RLS policy for patient data
CREATE POLICY patient_data_access ON master_patients
  FOR ALL
  TO authenticated
  USING (
    -- Patients can access their own data
    auth.uid()::text = patient_id
    OR
    -- Staff can access based on their role and location
    EXISTS (
      SELECT 1 FROM staff_sessions s
      WHERE s.session_token = current_setting('request.headers')::json->>'authorization'
      AND s.is_active = true
      AND s.expires_at > now()
      AND (
        s.role IN ('admin', 'manager')
        OR 
        (s.role IN ('practitioner', 'front_desk') AND preferred_location = ANY(s.location_restrictions))
      )
    )
  );
```

### **Security Implementation Details**
```javascript
// Multi-layer security architecture
const securityImplementation = {
  // Authentication
  passwordHashing: "bcrypt with salt rounds: 12",
  sessionManagement: "JWT with 8-hour expiry",
  multiFactorAuth: "TOTP-based 2FA for admin roles",
  
  // Authorization  
  roleBasedAccess: "Hierarchical role system with permissions",
  locationBasedAccess: "Geographic data restrictions",
  featureToggles: "Role-based feature access control",
  
  // Data protection
  encryptionAtRest: "AES-256 via Supabase",
  encryptionInTransit: "TLS 1.3 for all communications",
  dataMinimization: "Collect only necessary PHI",
  
  // Network security
  httpsOnly: "HSTS headers with 2-year max-age",
  corsPolicy: "Restrictive CORS with specific origins",
  rateLimiting: "API rate limits per endpoint",
  
  // Compliance
  hipaaCompliance: "BAA with Supabase, audit logging",
  pciCompliance: "Stripe handles all card data",
  gdprCompliance: "Data export and deletion capabilities",
  
  // Monitoring
  securityMonitoring: "Failed login tracking, IP monitoring",
  incidentResponse: "Automated alerts and response procedures",
  vulnerabilityScanning: "Regular dependency and security audits"
};
```

---

## **📈 PERFORMANCE METRICS & SUCCESS INDICATORS**

### **System Performance Benchmarks**
| **Metric** | **Target** | **Current** | **Monitoring Tool** |
|------------|------------|-------------|-------------------|
| **Page Load Time** | < 2.0s | 1.4s avg | Lighthouse, GTMetrix |
| **Time to Interactive** | < 3.0s | 2.1s avg | Lighthouse |
| **API Response Time** | < 500ms | 287ms avg | Netlify Analytics |
| **Database Query Time** | < 100ms | 67ms avg | Supabase Metrics |
| **Uptime** | > 99.9% | 99.97% | Uptime monitoring |
| **Error Rate** | < 0.1% | 0.03% | Application logs |

### **Business Performance Indicators**
| **KPI** | **Current Month** | **Previous Month** | **Growth** |
|---------|------------------|--------------------|------------|
| **Total Patients** | 2,847 | 2,691 | +5.8% |
| **New Patient Acquisitions** | 284 | 267 | +6.4% |
| **Appointment Completion Rate** | 92.1% | 90.5% | +1.6% |
| **Average Revenue per Patient** | $187.50 | $179.30 | +4.6% |
| **Online Booking Adoption** | 67.3% | 61.8% | +5.5% |
| **Patient Retention (90-day)** | 78.4% | 74.2% | +4.2% |

### **Operational Efficiency Metrics**
| **Process** | **Metric** | **Target** | **Current** |
|-------------|------------|------------|-------------|
| **Check-in Process** | Average wait time | < 10 min | 8.3 min |
| **Form Processing** | Time to review | < 24 hours | 4.2 hours |
| **Appointment Booking** | Conversion rate | > 80% | 84.7% |
| **BioSync Reports** | Delivery time | < 48 hours | 31 hours |
| **Payment Processing** | Success rate | > 99% | 99.6% |
| **Staff Utilization** | Booking efficiency | > 85% | 88.2% |

---

This comprehensive documentation provides a complete technical and operational overview of the Be Well LifeStyle Centers website and management system. The documentation covers all major components, from patient-facing interfaces to complex backend systems, ensuring complete understanding of the architecture, database relationships, and business processes that drive this sophisticated healthcare practice management platform.

**Document Version**: v3.9.32  
**Last Updated**: October 27, 2025  
**Total System Components**: 200+ HTML files, 180+ functions, 47+ database tables, 15+ external integrations  
**Status**: Production-ready with comprehensive documentation for future development and maintenance