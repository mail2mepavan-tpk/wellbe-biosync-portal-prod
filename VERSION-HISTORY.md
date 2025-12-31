# Be Well LifeStyle Centers - Version History

## v3.6.1 - August 9, 2025 - Database Unification & BioSync Fixes
- **BioSync Form Updates**:
  - Made address fields optional (Street, City, State, ZIP)
  - Removed emergency contact section
  - Added "Telehealth Call" as clinic location option
  - Fixed JavaScript errors from removed fields
- **Master Patient Database**:
  - Fixed Supabase connection (wrong URL)
  - Added delete button functionality
  - Improved data display from biosync_reports
- **Database Unification**:
  - Created guide for running integration SQL
  - Added master patient ID display in BioSync reports
  - Solution ready at `/sql/integrate-biosync-with-master.sql`
- **GitHub Actions**:
  - Fixed workflows to actually run
  - Auto-fix for target="_blank" security issues
- **Documentation**:
  - Created SESSION-RECOVERY-2025-08-09.md
  - Created DATABASE-UNIFICATION-GUIDE.md
  - Updated CLAUDE.md with current status

## v3.6.0 - August 5, 2025 - Major BioSync Enhancement
- Enhanced BioSync Reports System
- Fixed navigation and UX issues
- Added social media integration
- Archive system improvements
- Total Transformation page updates

## v3.5.17 - January 17, 2025 - Master Patient Database
- Complete HIPAA-compliant patient database implementation
- Automatic BioSync integration with triggers
- Stripe webhook handler
- Secure file access system

## Previous Versions
See git history for complete version details