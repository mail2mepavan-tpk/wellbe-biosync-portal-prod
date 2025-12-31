# Marketing R&D System - Sandbox Mode Implementation

## Overview
Sandbox mode provides a safe testing environment that mirrors production functionality without affecting live data. All features work identically to production but use separate test tables and clear visual indicators.

## Technical Implementation

### 1. Environment Detection

```javascript
// In marketing-config.js
const MARKETING_CONFIG = {
    // Toggle this for sandbox mode
    SANDBOX_MODE: true, // Set via environment variable in production
    
    // Visual indicators
    SANDBOX_BANNER_TEXT: "SANDBOX MODE - Test Environment Only",
    SANDBOX_BANNER_COLOR: "#f59e0b",
    
    // Database prefixes
    TABLE_PREFIX: SANDBOX_MODE ? 'test_' : '',
    
    // API endpoints
    API_BASE: SANDBOX_MODE ? '/api/sandbox/marketing' : '/api/marketing',
    
    // Feature flags
    ALLOW_DATA_DELETION: SANDBOX_MODE ? true : false,
    SHOW_DEBUG_INFO: SANDBOX_MODE ? true : false,
    
    // Email settings
    EMAIL_RECIPIENTS: SANDBOX_MODE ? ['test@bewelllifestylecenters.com'] : null,
    EMAIL_SUBJECT_PREFIX: SANDBOX_MODE ? '[SANDBOX] ' : ''
};
```

### 2. Database Tables (Sandbox)

```sql
-- Create identical schema with test_ prefix
CREATE TABLE test_marketing_events (LIKE marketing_events INCLUDING ALL);
CREATE TABLE test_marketing_ideas (LIKE marketing_ideas INCLUDING ALL);
CREATE TABLE test_marketing_sops (LIKE marketing_sops INCLUDING ALL);
CREATE TABLE test_marketing_notes (LIKE marketing_notes INCLUDING ALL);
CREATE TABLE test_marketing_analytics (LIKE marketing_analytics INCLUDING ALL);
CREATE TABLE test_marketing_notifications (LIKE marketing_notifications INCLUDING ALL);
CREATE TABLE test_marketing_audit_log (LIKE marketing_audit_log INCLUDING ALL);

-- No RLS policies on test tables for easier testing
-- But maintain same structure for accurate testing
```

### 3. Visual Indicators

```javascript
// In app initialization
function initializeSandboxMode() {
    if (MARKETING_CONFIG.SANDBOX_MODE) {
        // Add banner to top of page
        const banner = document.createElement('div');
        banner.className = 'sandbox-banner';
        banner.innerHTML = `
            <i class="fas fa-flask"></i>
            ${MARKETING_CONFIG.SANDBOX_BANNER_TEXT}
            <button onclick="exitSandbox()">Exit Sandbox</button>
        `;
        document.body.insertBefore(banner, document.body.firstChild);
        
        // Add sandbox class to body for styling
        document.body.classList.add('sandbox-mode');
        
        // Update page title
        document.title = '[SANDBOX] ' + document.title;
        
        // Add watermark to exports
        window.EXPORT_WATERMARK = 'SANDBOX TEST DATA';
    }
}
```

### 4. Sample Data Generator

```javascript
// In sandbox-data.js
const SANDBOX_DATA = {
    events: [
        {
            title: "Summer Wellness Campaign",
            event_type: "campaign",
            start_date: "2025-06-01T09:00:00Z",
            end_date: "2025-06-30T18:00:00Z",
            location: "all",
            status: "scheduled",
            budget: 5000,
            created_by: "manager@bewelllifestylecenters.com"
        },
        {
            title: "Chiropractic Awareness Week",
            event_type: "special",
            start_date: "2025-05-15T08:00:00Z",
            end_date: "2025-05-22T17:00:00Z",
            location: "birmingham",
            status: "active",
            budget: 2000,
            created_by: "manager@bewelllifestylecenters.com"
        }
        // ... more sample events
    ],
    
    ideas: [
        {
            title: "Virtual Consultation Packages",
            description: "Offer virtual consultations for patients who can't visit in person",
            category: "service",
            status: "review",
            priority: "high",
            votes: 8,
            submitted_by: "staff1@bewelllifestylecenters.com"
        },
        {
            title: "Instagram Reels Campaign",
            description: "Create educational reels about common health myths",
            category: "social",
            status: "approved",
            priority: "medium",
            votes: 12,
            submitted_by: "staff2@bewelllifestylecenters.com"
        }
        // ... more sample ideas
    ],
    
    sops: [
        {
            title: "Social Media Posting Guidelines",
            type: "guide",
            category: "social-media",
            content: "## Overview\nGuidelines for posting on BeWell social media accounts...",
            status: "active",
            created_by: "manager@bewelllifestylecenters.com"
        },
        {
            title: "Email Campaign Template",
            type: "template",
            category: "email",
            content: "Subject: [Campaign Name] - [Benefit Statement]\n\nDear [Name],...",
            status: "active",
            created_by: "manager@bewelllifestylecenters.com"
        }
        // ... more sample SOPs
    ]
};

// Function to populate sandbox data
async function populateSandboxData() {
    console.log('Populating sandbox with test data...');
    
    // Clear existing test data
    await clearSandboxData();
    
    // Insert events
    for (const event of SANDBOX_DATA.events) {
        await supabase.from('test_marketing_events').insert(event);
    }
    
    // Insert ideas
    for (const idea of SANDBOX_DATA.ideas) {
        await supabase.from('test_marketing_ideas').insert(idea);
    }
    
    // Insert SOPs
    for (const sop of SANDBOX_DATA.sops) {
        await supabase.from('test_marketing_sops').insert(sop);
    }
    
    console.log('Sandbox data populated successfully!');
}
```

### 5. User Roles in Sandbox

```javascript
// Sandbox test users
const SANDBOX_USERS = {
    staff: {
        email: "staff@bewelllifestylecenters.com",
        role: "staff",
        name: "Test Staff User",
        location: "birmingham"
    },
    manager: {
        email: "manager@bewelllifestylecenters.com",
        role: "management",
        name: "Test Manager",
        location: "all"
    },
    admin: {
        email: "admin@bewelllifestylecenters.com",
        role: "admin",
        name: "Test Admin",
        location: "all"
    }
};

// Quick role switcher for sandbox
function switchSandboxRole(role) {
    if (!MARKETING_CONFIG.SANDBOX_MODE) return;
    
    const user = SANDBOX_USERS[role];
    localStorage.setItem('bewell_current_user', JSON.stringify(user));
    location.reload();
}
```

### 6. Sandbox-Specific Features

```javascript
// Data reset button (sandbox only)
function addSandboxControls() {
    if (!MARKETING_CONFIG.SANDBOX_MODE) return;
    
    const controls = document.createElement('div');
    controls.className = 'sandbox-controls';
    controls.innerHTML = `
        <button onclick="resetSandboxData()">
            <i class="fas fa-refresh"></i> Reset Test Data
        </button>
        <button onclick="downloadSandboxData()">
            <i class="fas fa-download"></i> Export Test Data
        </button>
        <select onchange="switchSandboxRole(this.value)">
            <option>Switch Role</option>
            <option value="staff">Staff View</option>
            <option value="manager">Manager View</option>
            <option value="admin">Admin View</option>
        </select>
    `;
    
    document.querySelector('.header-controls').appendChild(controls);
}
```

### 7. CSS for Sandbox Mode

```css
/* Sandbox mode styles */
.sandbox-mode {
    /* Add subtle background pattern */
    background-image: repeating-linear-gradient(
        45deg,
        transparent,
        transparent 10px,
        rgba(245, 158, 11, 0.03) 10px,
        rgba(245, 158, 11, 0.03) 20px
    );
}

.sandbox-banner {
    background: #f59e0b;
    color: #000;
    padding: 0.75rem;
    text-align: center;
    font-weight: 600;
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1rem;
}

.sandbox-banner button {
    background: rgba(0,0,0,0.2);
    color: #000;
    border: none;
    padding: 0.25rem 0.75rem;
    border-radius: 4px;
    cursor: pointer;
    font-size: 0.875rem;
}

.sandbox-controls {
    display: flex;
    gap: 0.5rem;
    padding: 0.5rem;
    background: rgba(245, 158, 11, 0.1);
    border-radius: 4px;
}

/* Watermark on printed pages */
@media print {
    .sandbox-mode::after {
        content: "SANDBOX TEST DATA";
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%) rotate(-45deg);
        font-size: 120px;
        color: rgba(245, 158, 11, 0.1);
        z-index: -1;
    }
}
```

### 8. Location Filtering Implementation

```javascript
// Location filter component
function createLocationFilter() {
    const locations = ['all', 'birmingham', 'berkley', 'uwm'];
    const currentLocation = localStorage.getItem('marketing_location_filter') || 'all';
    
    return `
        <select id="locationFilter" onchange="updateLocationFilter(this.value)">
            <option value="all" ${currentLocation === 'all' ? 'selected' : ''}>
                All Locations
            </option>
            <option value="birmingham" ${currentLocation === 'birmingham' ? 'selected' : ''}>
                Birmingham
            </option>
            <option value="berkley" ${currentLocation === 'berkley' ? 'selected' : ''}>
                Berkley
            </option>
            <option value="uwm" ${currentLocation === 'uwm' ? 'selected' : ''}>
                UWM
            </option>
        </select>
    `;
}

// Apply location filter to queries
function getLocationFilteredData(table, additionalFilters = {}) {
    const location = localStorage.getItem('marketing_location_filter') || 'all';
    const tableName = MARKETING_CONFIG.TABLE_PREFIX + table;
    
    let query = supabase.from(tableName).select('*');
    
    // Apply location filter
    if (location !== 'all') {
        query = query.or(`location.eq.${location},location.eq.all`);
    }
    
    // Apply additional filters
    Object.entries(additionalFilters).forEach(([key, value]) => {
        query = query.eq(key, value);
    });
    
    return query;
}
```

## Sandbox Testing Checklist

- [ ] Sandbox banner appears at top of all pages
- [ ] All data operations use test_ tables
- [ ] Email notifications show [SANDBOX] prefix
- [ ] Role switcher works correctly
- [ ] Reset data function clears and repopulates
- [ ] Exports include SANDBOX watermark
- [ ] No production data is accessible
- [ ] Location filters work as expected
- [ ] All CRUD operations function normally
- [ ] Visual indicators are clear but not intrusive

## Migration to Production

When ready to go live:

1. Set `SANDBOX_MODE = false` in config
2. Remove test_ table prefix from queries
3. Enable RLS policies
4. Remove sandbox controls
5. Update email recipients
6. Clear test data from production
7. Import any approved content from sandbox

---

This sandbox implementation ensures safe testing without any risk to production data while maintaining full functionality for accurate user testing.