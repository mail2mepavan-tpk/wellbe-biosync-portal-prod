# Specials Page Editor Guide

## Overview
The Specials Page Editor allows you to update the specials page content without touching any code. You can change the title, add a subtitle, modify the special offers, and even change the background image - all from a simple web interface.

## Access Requirements
- **Role**: Admin or Management only
- **Location**: Staff Portal → Admin Tab → Specials Page Editor
- **Direct URL**: `/staff/specials-editor.html`

## Features You Can Edit

### 1. Page Title
- The main heading that appears at the top of the specials page
- Default: "Specials For Someone Special"
- Example: "This Week's Amazing Deals"

### 2. Subtitle (Optional)
- Appears below the main title
- Leave blank if not needed
- Example: "Exclusive offers updated every Monday"

### 3. Hero Image/Video (Optional)
- Change the background image or video
- Enter a full URL (https://...)
- Leave blank to use the default video
- Supports: .jpg, .png, .mp4, .webm

### 4. Call-to-Action Button (Optional)
- Add a prominent button below the title
- Set both the button text and URL
- Example: "Book Now" → Square booking link
- Leave blank to hide the button

### 5. Special Links
- Each special has a label and URL
- Label: What the customer sees (e.g., "Massage Special")
- URL: Where the button goes (booking link)
- Add or remove specials as needed
- Minimum: 1 special, Maximum: unlimited

## How to Use

### Editing Content
1. Go to Staff Portal
2. Click the "Admin" tab
3. Click "Specials Page Editor"
4. Make your changes:
   - Edit text fields directly
   - Add/remove special links
   - Preview changes mentally
5. Click "Save Changes"
6. Visit the specials page to see updates (changes are immediate)

### Adding a New Special
1. Click "Add Link" button
2. Enter the label (what customers see)
3. Enter the URL (booking link)
4. Save changes

### Removing a Special
1. Click the trash icon next to the special
2. Save changes

### Changing Background
1. Upload image to a hosting service (or use existing URL)
2. Paste the full URL in "Hero Image URL" field
3. Leave blank to keep current background
4. Save changes

## Important Notes

### What This Updates
- **Live Site**: Changes update the public specials page immediately
- **All Visitors**: Everyone sees the same updated content
- **No Code**: You never need to edit HTML or code

### What This Doesn't Update
- The footer information (locations, phone)
- The overall page design/layout
- The navigation menu

### Best Practices
1. **Test Links**: Always test booking links in a new tab
2. **Mobile Check**: View the page on mobile after changes
3. **Keep It Simple**: Don't add too many specials (6-8 is ideal)
4. **Clear Labels**: Use descriptive names customers understand

## Troubleshooting

### Changes Not Showing?
1. Hard refresh the specials page (Ctrl+F5 or Cmd+Shift+R)
2. Clear browser cache
3. Check if you clicked "Save Changes"
4. Make sure you have admin/management role

### Can't Access Editor?
- Must be logged in as admin or management
- Check with IT if you should have access

### Links Not Working?
- Ensure URLs start with https://
- Test the link in a new tab first
- Check for typos in the URL

### Background Not Changing?
- Image URL must be publicly accessible
- Use direct image links (ending in .jpg, .png, etc.)
- File size should be under 5MB for performance

## Database Information
- Content is stored in Supabase `site_pages` table
- Automatic backups occur daily
- Old localStorage method is deprecated

## Support
For technical issues:
1. Take a screenshot of any error messages
2. Note what you were trying to do
3. Contact IT support

---

**Version**: 1.0.0  
**Last Updated**: August 15, 2025  
**Compatible With**: Be Well Website v3.8.8+