#!/bin/bash

# Script to convert PNG exercise images to JPG format
# Run this after adding new exercise screenshots

echo "Converting exercise images from PNG to JPG..."

# Find all PNG files in exercise directories
for png_file in images/exercises/*/*.png; do
    if [ -f "$png_file" ]; then
        # Get the directory and filename without extension
        dir=$(dirname "$png_file")
        filename=$(basename "$png_file" .png)
        
        echo "Converting: $png_file"
        
        # Convert PNG to JPG
        sips -s format jpeg "$png_file" --out "$dir/$filename.jpg"
        
        # Remove the original PNG
        rm "$png_file"
        
        echo "✓ Converted to: $dir/$filename.jpg"
    fi
done

echo "Done! All PNG files converted to JPG."
echo ""
echo "Now run: ./push-exercise-images.sh"