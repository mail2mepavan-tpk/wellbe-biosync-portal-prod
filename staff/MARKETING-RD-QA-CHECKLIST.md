# Marketing R&D System - QA Checklist

## Preview System Launch
- [x] All preview files created and working
- [x] Authentication bypass implemented
- [x] Preview banner visible on all pages

## Navigation & Access
### Main Dashboard (marketing-rd-preview.html)
- [ ] Dashboard loads with preview banner
- [ ] Performance stats display correctly
- [ ] Recent activity feed shows sample data
- [ ] All 4 navigation cards are clickable
- [ ] Quick action button expands/collapses
- [ ] Secondary action buttons appear on expansion
- [ ] Back to Portal button shows alert
- [ ] Logout button shows alert

### Campaign Calendar (marketing-calendar-preview.html)
- [ ] Calendar displays current month
- [ ] View toggles work (Month/Week/List)
- [ ] Sample events appear with colors
- [ ] Events are draggable (shows alerts)
- [ ] Create Event button opens modal
- [ ] Event creation form has all fields
- [ ] Date/time pickers functional
- [ ] Recurring options available
- [ ] Cancel/Save buttons work
- [ ] Navigation arrows change months
- [ ] Back to Dashboard link works

### Ideas & Innovation Board (marketing-ideas-preview.html)
- [ ] Kanban board displays all columns
- [ ] 16 sample ideas loaded across stages
- [ ] Drag and drop between columns works
- [ ] Drop zones highlight on drag
- [ ] Vote buttons increment count
- [ ] View Details opens modal
- [ ] Comment system shows sample data
- [ ] Add comment functionality
- [ ] Tags display correctly
- [ ] Status badges have correct colors
- [ ] Add New Idea button opens modal
- [ ] Back to Dashboard link works

### SOPs & Templates (marketing-sops-preview.html)
- [ ] Document grid displays 13 items
- [ ] Category filter buttons work
- [ ] Search box filters results
- [ ] Document cards show metadata
- [ ] View button opens modal
- [ ] Modal displays rich content
- [ ] Templates section visible
- [ ] Add New SOP button shows alert
- [ ] Upload Template shows alert
- [ ] Back to Dashboard link works

### Analytics & Reports (marketing-analytics-preview.html)
- [ ] Date range selector visible
- [ ] Export button shows dropdown
- [ ] 4 metric cards display data
- [ ] Sparkline trends visible
- [ ] Traffic Sources doughnut chart loads
- [ ] Conversion Funnel chart displays
- [ ] Campaign Performance line chart works
- [ ] Channel Comparison bar chart renders
- [ ] All charts are interactive (hover tooltips)
- [ ] Campaign table shows sample data
- [ ] Performance badges colored correctly
- [ ] Back to Dashboard link works

## Functionality Tests
### Data Persistence
- [ ] Calendar events persist in localStorage
- [ ] Ideas board changes save locally
- [ ] Drag and drop state maintained
- [ ] Vote counts persist

### Interactive Elements
- [ ] All modals open and close properly
- [ ] Form validations work
- [ ] Dropdowns function correctly
- [ ] Charts respond to hover
- [ ] Animations smooth

### Visual Design
- [ ] Dark theme consistent across pages
- [ ] BeWell brand colors applied (#A47C5B, #3E5B3D, #5B3A29, #1C2630)
- [ ] Icons display correctly
- [ ] Responsive design works on mobile
- [ ] Typography readable
- [ ] Hover states functional

## Browser Compatibility
- [ ] Chrome/Edge
- [ ] Safari
- [ ] Firefox
- [ ] Mobile browsers

## Performance
- [ ] Pages load quickly
- [ ] Animations smooth
- [ ] No console errors
- [ ] Charts render efficiently

## Edge Cases
- [ ] Empty states handled
- [ ] Long text truncated properly
- [ ] Form validation messages clear
- [ ] Error states graceful

## Documentation
- [ ] MARKETING-RD-WALKTHROUGH.md complete
- [ ] MARKETING-ADMIN-CHECKLIST.md accurate
- [ ] MARKETING-STAFF-GUIDE.md helpful
- [ ] Screenshots/recordings available

## Sign-off
- [ ] Management review completed
- [ ] Staff training materials ready
- [ ] Production deployment approved
- [ ] Rollback plan documented

---

**Testing Notes:**
- All interactive elements should show appropriate feedback
- Preview mode alerts indicate production functionality
- localStorage used for demo data persistence
- No actual API calls in preview mode