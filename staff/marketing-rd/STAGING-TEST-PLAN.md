# Marketing & R&D Dashboard - Staging Test Plan

## 🧪 Testing Environment Setup

### Prerequisites
1. Database schema deployed to Supabase ✅
2. Staging branch created and deployed
3. Test accounts ready:
   - Staff account: `test-staff@bewelllifestylecenters.com`
   - Manager account: `test-manager@bewelllifestylecenters.com`
   - Admin account: `test-admin@bewelllifestylecenters.com`

## 📋 Module Testing Checklist

### 1. Dashboard Module (`/staff/marketing-rd/index.html`)

#### Staff Role Testing
- [ ] Can access dashboard
- [ ] See correct role badge and location
- [ ] View active campaigns count
- [ ] View ideas in pipeline count
- [ ] View monthly reach
- [ ] Cannot see Campaign ROI (management only)
- [ ] Quick actions show appropriate buttons
- [ ] Recent activity loads from database

#### Manager Role Testing
- [ ] All staff capabilities work
- [ ] Can see Campaign ROI metric
- [ ] Analytics quick action button visible
- [ ] Recent activity shows all items

#### Admin Role Testing
- [ ] All manager capabilities work
- [ ] No additional restrictions

### 2. Calendar Module (`/staff/marketing-rd/calendar.html`)

#### Staff Role Testing
- [ ] View all events in month/week/list views
- [ ] Filter events by location
- [ ] Create new event
- [ ] View event details
- [ ] Edit own events only
- [ ] Cannot edit others' events
- [ ] Cannot delete any events

#### Manager Role Testing
- [ ] All staff capabilities work
- [ ] Can edit any event
- [ ] Can delete events
- [ ] Budget field visible in forms

#### Data Validation
- [ ] Events save to `marketing_campaigns` table
- [ ] All fields persist correctly
- [ ] Date/time handling works properly
- [ ] Location filtering works
- [ ] Status updates work

### 3. Ideas Module (`/staff/marketing-rd/ideas.html`)

#### Staff Role Testing
- [ ] View all ideas on kanban board
- [ ] Submit new idea
- [ ] Vote on ideas (once per idea)
- [ ] Edit own ideas only
- [ ] Cannot drag cards between columns
- [ ] Add comments to any idea
- [ ] Filter by category

#### Manager Role Testing
- [ ] All staff capabilities work
- [ ] Can edit any idea
- [ ] Can drag ideas between status columns
- [ ] Impact/effort scores visible
- [ ] Can delete ideas

#### Data Validation
- [ ] Ideas save to `marketing_ideas` table
- [ ] Vote counting works correctly
- [ ] Status changes persist
- [ ] Comments save to `marketing_notes` table

### 4. SOPs Module (`/staff/marketing-rd/sops.html`)

#### Staff Role Testing
- [ ] View all active SOPs
- [ ] Search SOPs
- [ ] Filter by category
- [ ] Cannot see draft SOPs
- [ ] Cannot create/edit SOPs

#### Manager Role Testing
- [ ] Can see all SOPs (including drafts)
- [ ] Can create new SOPs
- [ ] Can edit existing SOPs
- [ ] Version tracking works

#### Admin Role Testing
- [ ] All manager capabilities work
- [ ] Can delete SOPs

### 5. Analytics Module (`/staff/marketing-rd/analytics.html`)

#### Staff Role Testing
- [ ] View basic analytics charts
- [ ] Date range filtering works
- [ ] Cannot see sensitive metrics

#### Manager Role Testing
- [ ] View all analytics
- [ ] Export reports (CSV/PDF)
- [ ] Custom date ranges
- [ ] Comparison views

## 🔒 Security Testing

### Permission Boundaries
- [ ] Staff cannot access management features
- [ ] URL manipulation doesn't bypass permissions
- [ ] API calls respect RLS policies
- [ ] No console errors revealing sensitive data

### Data Isolation
- [ ] No sandbox data visible
- [ ] Only production data from Supabase
- [ ] Location filtering respected
- [ ] No localStorage usage

## 🐛 Known Issues & Fixes

### Issue Log
| Issue | Status | Fix |
|-------|--------|-----|
| Week view not working | Fixed | Updated setView function |
| Edit button error | Fixed | Preserve selectedEvent |
| Location filter | Fixed | Added location-specific data |

## ✅ Sign-off Checklist

### Technical Validation
- [ ] All modules load without errors
- [ ] Console free of warnings
- [ ] Network requests succeed
- [ ] Database operations work
- [ ] Real-time updates function

### User Experience
- [ ] Navigation intuitive
- [ ] Feedback messages clear
- [ ] Loading states present
- [ ] Error handling graceful
- [ ] Mobile responsive

### Production Readiness
- [ ] No sandbox features present
- [ ] No test data visible
- [ ] Performance acceptable
- [ ] Security validated
- [ ] Documentation complete

## 📝 Test Results

### Test Date: _____________
### Tester: _____________
### Environment: Staging

### Summary:
- [ ] All tests passed
- [ ] Minor issues found (document below)
- [ ] Major issues found (stop deployment)

### Issues Found:
1. _________________________________
2. _________________________________
3. _________________________________

### Recommendation:
- [ ] Ready for production
- [ ] Needs fixes before production
- [ ] Requires additional testing

---

**Signed off by:** _____________
**Date:** _____________