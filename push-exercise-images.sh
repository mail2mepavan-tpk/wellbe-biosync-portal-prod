#!/bin/bash

# Script to push exercise images to GitHub

echo "Pushing exercise images to GitHub..."

# Add all exercise images
git add images/exercises/

# Commit with a descriptive message
git commit -m "Add new exercise images"

# Push to GitHub
git push origin main

echo "✓ Exercise images pushed to GitHub!"