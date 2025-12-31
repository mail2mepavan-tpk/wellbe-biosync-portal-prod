#!/usr/bin/env python3
"""
Version Update Tool for Be Well IT Dashboard
This script automatically updates the version.json file
"""

import json
import sys
from datetime import datetime
import shutil

def load_version_file():
    """Load the current version.json file"""
    try:
        with open('version.json', 'r') as f:
            return json.load(f)
    except FileNotFoundError:
        print("Error: version.json not found!")
        sys.exit(1)
    except json.JSONDecodeError:
        print("Error: version.json is not valid JSON!")
        sys.exit(1)

def save_version_file(data):
    """Save the updated version.json file"""
    with open('version.json', 'w') as f:
        json.dump(data, f, indent=2)

def create_backup():
    """Create a backup of version.json"""
    shutil.copy('version.json', 'version.json.backup')
    print("Backup created: version.json.backup")

def get_user_input():
    """Get version update information from user"""
    print("===================================")
    print("Be Well Version Update Tool")
    print("===================================")
    
    # Load current data
    data = load_version_file()
    print(f"Current version: {data['version']}")
    print(f"Last updated: {data['lastUpdateDate']}")
    print()
    
    # Get new version
    new_version = input("Enter new version number (e.g., 3.8.1): ").strip()
    if not new_version:
        print("Error: Version number required!")
        sys.exit(1)
    
    # Get update description
    print()
    update_desc = input("Enter update description: ").strip()
    if not update_desc:
        print("Error: Update description required!")
        sys.exit(1)
    
    # Get changes
    print()
    print("Enter changes (one per line, press Enter twice when done):")
    changes = []
    while True:
        change = input("- ").strip()
        if not change:
            if changes:  # Only break if we have at least one change
                break
            else:
                print("Please enter at least one change.")
                continue
        changes.append(change)
    
    return new_version, update_desc, changes

def update_version_json():
    """Main function to update version.json"""
    # Get user input
    new_version, update_desc, changes = get_user_input()
    
    # Create backup
    print()
    create_backup()
    
    # Load current data
    data = load_version_file()
    
    # Update main fields
    data['version'] = new_version
    data['lastUpdateDate'] = datetime.now().strftime('%Y-%m-%d')
    data['updateDescription'] = update_desc
    
    # Create new change entry
    new_entry = {
        'date': datetime.now().strftime('%Y-%m-%d'),
        'version': new_version,
        'changes': changes
    }
    
    # Add to recent changes (at the beginning)
    data['recentChanges'].insert(0, new_entry)
    
    # Keep only last 15 versions
    data['recentChanges'] = data['recentChanges'][:15]
    
    # Save updated file
    save_version_file(data)
    
    print()
    print("✓ Version updated successfully!")
    print(f"  New version: {new_version}")
    print(f"  Update date: {data['lastUpdateDate']}")
    print(f"  Description: {update_desc}")
    print()
    print("Changes recorded:")
    for change in changes:
        print(f"  - {change}")
    print()
    print("The IT Dashboard will now display the new version information.")

if __name__ == "__main__":
    try:
        update_version_json()
    except KeyboardInterrupt:
        print("\n\nUpdate cancelled.")
        sys.exit(0)
    except Exception as e:
        print(f"\nError: {e}")
        sys.exit(1)