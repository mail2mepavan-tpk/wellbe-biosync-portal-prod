# Location-Based Staff Permissions Setup

## Current Situation
- ✅ Location filtering works
- ✅ Cloud sync works
- ❌ All staff can see all locations
- ❌ All staff can switch locations

## What We'll Implement

### 1. User Roles
- **Admin/Owner** - Can see all locations, switch freely
- **Manager** - Can see assigned locations (e.g., Birmingham + Berkley)
- **Staff** - Locked to one location only

### 2. How It Will Work

#### For Staff (e.g., Jane at Birmingham):
- No location switcher visible
- Only sees Birmingham patients
- Can only add Birmingham patients
- Dashboard shows "Birmingham" in header

#### For Managers (e.g., Regional Manager):
- Location switcher shows only their locations
- Can switch between Birmingham and Berkley
- Cannot see UWM

#### For Admin/Owner (You):
- Full location switcher
- "All Locations" option available
- Can see everything

## Implementation Plan

### Phase 1: Update User Database (10 minutes)
Add fields to track:
- User role (admin/manager/staff)
- Assigned locations array

### Phase 2: Modify Dashboard (20 minutes)
- Check user role on login
- Show/hide location switcher
- Filter available locations
- Lock staff to their location

### Phase 3: Testing
- Create test accounts for each role
- Verify permissions work correctly

## Quick Start Options

### Option A: Simple Implementation
Use the existing auth system and add location to usernames:
- `jane_birmingham` - Locked to Birmingham
- `john_manager` - Can access multiple
- `admin` - Can access all

### Option B: Full Database Implementation
Create proper user management with:
- User profiles table
- Role assignments
- Location permissions
- Audit trail

Which approach would you prefer?