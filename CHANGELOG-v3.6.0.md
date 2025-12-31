# Be Well LifeStyle Centers - Version 3.6.0 Changelog
## Release Date: August 5, 2025

### 🚀 Major Updates

#### BioSync Reports System Enhancement
- **Fixed patient name display**: Reports now show actual patient names from form data instead of "Anonymous"
- **Added service display**: Shows selected services with hover tooltip for full list
- **Added location display**: Reports now show which clinic location (Birmingham, Berkley, UWM)
- **Implemented role-based permissions**: 
  - Admin users can delete reports
  - All authenticated users can view and print reports
- **Improved form data viewer**: Better organized sections for easy reading
- **Enhanced print functionality**: Optimized layout for printing reports

#### Navigation and User Experience
- **Fixed navigation behavior**: Menu now returns to homepage instead of transformation hub
- **Improved menu spacing and sizing**: Better visual hierarchy and easier navigation
- **Added "Our Services" link**: Direct access to services from main navigation
- **Reordered service sections**: More logical flow for users

#### SEO and Content Optimization
- **Updated meta descriptions**: Prioritized Chiropractic care as primary service
- **Updated sitemap.xml**: Current date and includes all service pages
- **Fixed broken links**: Corrected biosync-agentforce.html references
- **Updated service card labels**: Clearer descriptions for users

#### Social Media Integration
- **Added social media links to footer**:
  - Instagram: @bewelllifestyle
  - Facebook: Be Well LifeStyle Centers 
  - TikTok: @bewelllifestyle

#### Hours of Operation
- **Updated center hours display**:
  - Reordered chronologically (Monday through Friday)
  - Fixed Friday closing time
  - Better visual presentation

#### Authentication System
- **Fixed admin role storage**: Properly persists admin authentication
- **Enhanced security**: Role-based access control for sensitive operations

### 🔧 Technical Improvements

#### Code Organization
- Cleaned up delete button implementation in BioSync Reports
- Removed debugging code from production
- Improved error handling and user feedback

#### Service Updates
- Updated Individual Wellness Services links to explanation pages
- Updated dry needling page title for clarity
- Ensured BioSync Consultation and Total Transformation services are available at all locations

#### UI/UX Refinements
- Made Total Transformation description text smaller for better fit
- Improved service menu heading and section organization
- Enhanced visual consistency across pages

### 📝 Files Modified

1. **staff/biosync-reports-v2.html** - Enhanced reports display and functionality
2. **staff/view-biosync-report.html** - Improved report viewer interface
3. **index.html** - Updated navigation, services, and social media links
4. **sitemap.xml** - Updated with current pages and dates
5. **Various service pages** - Fixed links and updated content
6. **Footer components** - Added social media integration
7. **Authentication system** - Fixed admin role persistence

### 🐛 Bug Fixes

- Fixed authentication system not properly storing admin role
- Fixed broken biosync-agentforce.html links across the site
- Fixed navigation menu returning to wrong page
- Fixed Friday center closing time display
- Fixed delete button visibility for non-admin users

### 📋 Notes

- All changes maintain backward compatibility
- No database schema changes required
- All existing data remains intact
- Mobile app functionality unaffected

---

## Previous Version: 3.5.14-FINAL (August 4, 2025)
- BioSync system complete with all features
- Added new services: BioSync Consultation & Total Transformation
- Implemented location filtering for patient check-ins
- PCI compliance improvements