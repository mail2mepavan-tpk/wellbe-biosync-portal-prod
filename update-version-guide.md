# Version Update Guide

## Overview
The version management system automatically displays version information across the IT dashboard and other pages by reading from `version.json`. This guide explains how to update the version information when making changes to the system.

## Quick Update Instructions

1. **Open `version.json`** in your text editor
2. **Update the following fields:**
   - `version`: Increment according to semantic versioning (e.g., 3.8.0 → 3.8.1)
   - `lastUpdateDate`: Set to today's date in YYYY-MM-DD format
   - `updateDescription`: Brief description of the main changes
   - Add a new entry to `recentChanges` array at the beginning

## Version Numbering Guidelines

- **Major version (X.0.0)**: Major architecture changes, breaking changes
- **Minor version (0.X.0)**: New features, significant improvements
- **Patch version (0.0.X)**: Bug fixes, small improvements

## Example Update

```json
{
  "version": "3.8.1",
  "lastUpdateDate": "2025-08-11",
  "updateDescription": "Fixed authentication bug and improved performance",
  "recentChanges": [
    {
      "date": "2025-08-11",
      "version": "3.8.1",
      "changes": [
        "Fixed critical authentication bug",
        "Improved dashboard loading performance",
        "Updated error handling in archive system"
      ]
    },
    // ... previous changes remain below
  ]
}
```

## Step-by-Step Process

### 1. Before Making Changes
- Note the current version from `version.json`
- Plan your version increment based on the type of changes

### 2. After Completing Development
1. Open `version.json`
2. Update the version number
3. Set today's date in `lastUpdateDate`
4. Write a concise `updateDescription`
5. Add detailed changes to the `recentChanges` array

### 3. Update System Status (if needed)
If any system status has changed, update the `systems` object:
```json
"systems": {
  "archive": {
    "status": "active",  // Options: active, maintenance, error
    "version": "1.0.1",  // Update if archive system version changed
    "health": "OK"       // Options: OK, WARNING, ERROR
  },
  // ... other systems
}
```

### 4. Testing the Update
1. Save `version.json`
2. Open the IT dashboard in your browser
3. Check that the version displays correctly:
   - Header version badge
   - System status overview
   - Update alert
   - Repository information section

### 5. Fallback Behavior
If `version.json` cannot be loaded, the system will display fallback values. These are hardcoded in the dashboard and should be updated periodically:
- Look for `fallbackVersion` in `it-dashboard.html`
- Update to match the current stable version

## Advanced: Adding Version Display to Other Pages

To add version display to any other page, include this JavaScript:

```javascript
// Add to any page that needs version info
async function displayVersion() {
    try {
        const response = await fetch('/version.json');
        const data = await response.json();
        
        // Example: Update an element with id="version-display"
        const versionElement = document.getElementById('version-display');
        if (versionElement) {
            versionElement.textContent = `v${data.version}`;
        }
    } catch (error) {
        console.error('Failed to load version:', error);
        // Fallback version
        document.getElementById('version-display').textContent = 'v3.8.0';
    }
}

// Call on page load
displayVersion();
```

## Troubleshooting

### Version Not Updating
1. Clear browser cache (Ctrl+F5 or Cmd+Shift+R)
2. Check browser console for errors
3. Verify `version.json` is valid JSON (use a JSON validator)

### JSON Syntax Errors
Common issues:
- Missing commas between array items
- Extra comma after last array item
- Unclosed quotes
- Invalid date format

### Version Display Shows "Loading..."
This indicates the fetch failed. Check:
1. `version.json` exists in the root directory
2. File permissions are correct
3. No syntax errors in the JSON

## Best Practices

1. **Always test locally** before deploying
2. **Keep descriptions concise** but informative
3. **Maintain recent changes** - keep the last 10-15 versions
4. **Use consistent formatting** for dates and version numbers
5. **Document breaking changes** clearly in the description

## Quick Reference

Common version update scenarios:
- **Bug fix**: Increment patch version (3.8.0 → 3.8.1)
- **New feature**: Increment minor version (3.8.1 → 3.9.0)
- **Major overhaul**: Increment major version (3.9.0 → 4.0.0)

Remember: The version system helps track changes and makes it easy for the team to understand what's currently deployed!