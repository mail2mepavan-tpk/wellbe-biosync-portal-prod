# Be Well Mobile Staff Portal - Phase 1

## 🚀 Quick Start

### Access the Mobile App
1. Navigate to: `https://bewelllifestylecenters.com/mobile/`
2. Login with your staff credentials
3. Add to home screen for app-like experience

### Test Credentials
- Username: `test` / Password: `test123`
- Username: `bhamfront` / Password: `$Be7926570`
- Username: `admin` / Password: `750Shelby`

## 📱 Features - Phase 1

### ✅ Implemented
- **My Tasks Only** - Shows only tasks assigned to logged-in user
- **Simple Task List** - Task text + checkbox, no complexity
- **Notes Management** - Create, edit, delete with color coding
- **Offline Support** - Full functionality without internet
- **Auto Sync** - Changes sync when back online
- **PWA Installable** - Add to home screen on iOS/Android
- **Test Mode Toggle** - For beta testing features
- **Pull to Refresh** - Natural mobile gesture
- **Shared Authentication** - Same login as desktop portal

### 🎨 Design
- **Colors**: Primary #A47C5B (brown), Secondary #1a5963 (teal)
- **Navigation**: Bottom tabs (Tasks | Notes | Account)
- **Touch Targets**: Minimum 44x44px for accessibility
- **Offline Message**: "Offline – your changes will sync when back online"

## 🔧 Technical Details

### File Structure
```
/mobile/
├── index.html          # Single page app shell
├── app.js             # Main application logic
├── auth.js            # Authentication (shared with desktop)
├── sync.js            # Offline sync with IndexedDB
├── style.css          # Mobile-optimized styles
├── manifest.json      # PWA configuration
├── service-worker.js  # Offline caching
└── icons/             # App icons (need to be generated)
```

### Data Storage
- **Tasks**: Supabase table `tasks` (primary instance)
- **Notes**: Supabase table `notes` (secondary instance)
- **Offline**: IndexedDB with sync queue
- **Auth**: Shared localStorage with desktop portal

### URLs
- **Production**: `https://bewelllifestylecenters.com/mobile/`
- **Tasks API**: `https://atkfcwdmmwayzyixlpum.supabase.co`
- **Notes API**: `https://ecobmlezbqjbmsmhjwgi.supabase.co`

## 📲 Installation Instructions

### iOS (iPhone/iPad)
1. Open Safari and go to the mobile URL
2. Tap the Share button (square with arrow)
3. Scroll down and tap "Add to Home Screen"
4. Name it "Be Well" and tap "Add"

### Android
1. Open Chrome and go to the mobile URL
2. Tap the menu (3 dots)
3. Tap "Add to Home screen"
4. Confirm the name and tap "Add"

## 🧪 Testing Checklist

### Basic Functionality
- [ ] Login works with staff credentials
- [ ] Tasks load and display correctly
- [ ] Tap task to mark complete (disappears)
- [ ] "Show Completed" toggle works
- [ ] Add new task creates task
- [ ] Notes display in grid
- [ ] Tap note to edit
- [ ] Color picker works
- [ ] Delete note works
- [ ] Account shows user info
- [ ] Logout works

### Offline Testing
1. Login and load tasks/notes
2. Turn on Airplane Mode
3. Try these actions:
   - [ ] Mark task complete
   - [ ] Add new task
   - [ ] Create new note
   - [ ] Edit existing note
   - [ ] See offline indicator
4. Turn off Airplane Mode
5. Verify sync happens automatically

### PWA Testing
- [ ] "Add to Home Screen" prompt appears
- [ ] App opens fullscreen from home screen
- [ ] No browser UI visible
- [ ] Splash screen shows (if configured)
- [ ] Works offline after installation

## 🔄 Phase 2 Features (Future)

- Push notifications for new tasks
- Biometric login (Face ID / Fingerprint)
- Voice notes with transcription
- Dark mode toggle
- Task assignment to others
- Due dates and priorities
- Task comments/discussion
- File attachments
- Calendar integration

## 🐛 Known Issues / Limitations

1. **Icons**: Currently using placeholder icons - need actual Be Well logo
2. **Push Notifications**: Structure in place but not active
3. **Conflicts**: Last-write-wins for now, no conflict resolution
4. **Search**: No search functionality yet
5. **Sorting**: Tasks/notes in creation order only

## 👥 Support

For issues or questions:
- Check desktop portal first (same data)
- Refresh page / pull to refresh
- Check online/offline status
- Clear cache and re-login if needed
- Contact IT support with specific error messages

## 🔒 Security Notes

- All data encrypted in transit (HTTPS)
- Authentication tokens shared with desktop
- 8-hour session timeout
- No PHI should be stored in notes
- Follows same security as main portal

---

**Version 1.0.0** - Phase 1 Complete
Last Updated: ${new Date().toLocaleDateString()}