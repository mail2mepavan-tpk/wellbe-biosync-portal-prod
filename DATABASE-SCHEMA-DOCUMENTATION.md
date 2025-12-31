# BE WELL DATABASE SCHEMA DOCUMENTATION
## Complete Database Architecture - August 1, 2025

---

## DATABASE INSTANCES

### 1. MAIN DATABASE (PRODUCTION)
- **URL**: https://atkfcwdmmwayzyixlpum.supabase.co
- **Key**: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI
- **Status**: ✅ ACTIVE - Used by all systems
- **Access**: Desktop and Mobile compatible

### 2. SECONDARY DATABASE (DEPRECATED)
- **URL**: https://ecobmlezbqjbmsmhjwgi.supabase.co
- **Key**: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVjb2JtbGV6YnFqYm1zbWhqd2dpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjE4NDQyNTAsImV4cCI6MjAzNzQyMDI1MH0.cEBqPURjQXjJqQUZP6tFKTYTRVSPGIBNfLt8WgA8PUw
- **Status**: ❌ DEPRECATED - CORS blocked from desktop
- **Warning**: DO NOT USE - Causes notes to disappear

---

## TABLES SCHEMA

### 1. NOTES TABLE
```sql
CREATE TABLE notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    title TEXT,
    content TEXT,
    color TEXT CHECK (color IN ('yellow', 'pink', 'green', 'blue', 'purple')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    is_deleted BOOLEAN DEFAULT false
);

-- Indexes
CREATE INDEX idx_notes_user_id ON notes(user_id);
CREATE INDEX idx_notes_is_deleted ON notes(is_deleted);
CREATE INDEX idx_notes_created_at ON notes(created_at DESC);
```

**Current Data**:
- Total records: 6
- Active notes (user_id='admin'): 5
- Test notes (user_id='test-user'): 1

### 2. TASKS TABLE
```sql
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    description TEXT NOT NULL,
    assigned_to TEXT NOT NULL, -- Email address
    priority TEXT CHECK (priority IN ('high', 'medium', 'low')),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
    due_date TIMESTAMP WITH TIME ZONE,
    completed BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_priority ON tasks(priority);
CREATE INDEX idx_tasks_due_date ON tasks(due_date);
```

**Important**: Tasks use EMAIL addresses in assigned_to field, not usernames!

### 3. PATIENT_CHECKINS TABLE
```sql
CREATE TABLE patient_checkins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    location TEXT NOT NULL CHECK (location IN ('Birmingham', 'Berkley', 'UWM')),
    patient_name TEXT NOT NULL,
    phone TEXT,
    services TEXT[],
    status TEXT DEFAULT 'waiting' CHECK (status IN ('waiting', 'in_service', 'checked_out')),
    checked_in_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    practitioner TEXT,
    notes TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_checkins_location ON patient_checkins(location);
CREATE INDEX idx_checkins_status ON patient_checkins(status);
CREATE INDEX idx_checkins_date ON patient_checkins(checked_in_at DESC);
```

### 4. STAFF TABLE
```sql
CREATE TABLE staff (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    role TEXT NOT NULL,
    permissions TEXT[],
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_staff_email ON staff(email);
CREATE INDEX idx_staff_role ON staff(role);
CREATE INDEX idx_staff_active ON staff(is_active);
```

### 5. ADMIN_NOTES TABLE (Legacy - Not Used)
```sql
-- This table exists but is NOT used
-- All notes are stored in the 'notes' table
CREATE TABLE admin_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id TEXT NOT NULL,
    content TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

---

## API ENDPOINTS

### Notes API
```javascript
// Get all notes for admin user
GET /rest/v1/notes?user_id=eq.admin&is_deleted=eq.false&order=created_at.desc

// Create new note
POST /rest/v1/notes
Body: {
    "user_id": "admin",
    "title": "Note Title",
    "content": "Note content",
    "color": "yellow"
}

// Update note
PATCH /rest/v1/notes?id=eq.{note_id}
Body: {
    "title": "Updated Title",
    "content": "Updated content",
    "updated_at": "now()"
}

// Soft delete note
PATCH /rest/v1/notes?id=eq.{note_id}
Body: {
    "is_deleted": true,
    "updated_at": "now()"
}
```

### Tasks API
```javascript
// Get tasks for user
GET /rest/v1/tasks?assigned_to=eq.{email}&status=eq.pending&order=due_date.asc

// Create task
POST /rest/v1/tasks
Body: {
    "description": "Task description",
    "assigned_to": "user@bewelllifestylecenters.com",
    "priority": "medium",
    "due_date": "2025-08-15T10:00:00Z"
}

// Complete task
PATCH /rest/v1/tasks?id=eq.{task_id}
Body: {
    "status": "completed",
    "completed": true,
    "updated_at": "now()"
}
```

### Patient Check-ins API
```javascript
// Get check-ins by location
GET /rest/v1/patient_checkins?location=eq.Birmingham&status=neq.checked_out&order=checked_in_at.desc

// Create check-in
POST /rest/v1/patient_checkins
Body: {
    "location": "Birmingham",
    "patient_name": "John Doe",
    "phone": "205-555-1234",
    "services": ["Chiropractic", "IV Therapy"],
    "practitioner": "Dr. Smith"
}

// Update status
PATCH /rest/v1/patient_checkins?id=eq.{checkin_id}
Body: {
    "status": "in_service",
    "updated_at": "now()"
}
```

---

## AUTHENTICATION

### Headers Required
```javascript
headers: {
    'apikey': SUPABASE_KEY,
    'Authorization': `Bearer ${SUPABASE_KEY}`,
    'Content-Type': 'application/json',
    'Prefer': 'return=representation'
}
```

### RLS (Row Level Security)
- Currently DISABLED on all tables for simplicity
- In production, should implement proper RLS policies

---

## CRITICAL CONFIGURATION VALUES

### Always Use These Values
```javascript
// Database connection
const SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';

// Notes configuration
const NOTES_TABLE = 'notes';
const NOTES_USER_ID = 'admin';

// Task assignment
// Use email addresses: "silvio@bewelllifestylecenters.com"
// NOT usernames: "silvio"
```

### Locations
```javascript
const VALID_LOCATIONS = ['Birmingham', 'Berkley', 'UWM'];
```

### Priority Levels
```javascript
const TASK_PRIORITIES = {
    high: { color: '#D32F2F', label: 'High' },
    medium: { color: '#E65100', label: 'Medium' },
    low: { color: '#2196F3', label: 'Low' }
};
```

---

## WEBSOCKET CONNECTIONS

### Real-time Subscriptions
```javascript
// Subscribe to check-in updates
const subscription = supabase
    .channel('checkins')
    .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'patient_checkins',
        filter: `location=eq.${currentLocation}`
    }, payload => {
        console.log('Change received!', payload);
    })
    .subscribe();
```

---

## COMMON QUERIES

### Find All Notes
```sql
SELECT user_id, COUNT(*) as note_count 
FROM notes 
WHERE is_deleted = false 
GROUP BY user_id;
```

### Active Tasks by User
```sql
SELECT assigned_to, COUNT(*) as task_count 
FROM tasks 
WHERE status = 'pending' 
GROUP BY assigned_to 
ORDER BY task_count DESC;
```

### Today's Check-ins by Location
```sql
SELECT location, COUNT(*) as patient_count 
FROM patient_checkins 
WHERE DATE(checked_in_at) = CURRENT_DATE 
GROUP BY location;
```

---

## TROUBLESHOOTING

### If Notes Disappear
1. Check user_id is 'admin' not 'default-user'
2. Verify using main database not secondary
3. Ensure querying 'notes' table not 'admin_notes'
4. Use ?direct=true parameter on desktop

### If Tasks Don't Show
1. Verify using email address in assigned_to
2. Check email matches exactly (case sensitive)
3. Ensure status filter is correct

### If Check-ins Don't Sync
1. Verify location matches exactly
2. Check WebSocket connection is active
3. Ensure all required fields are present

---

**Document Created**: August 1, 2025
**Last Updated**: August 1, 2025
**Version**: 1.0