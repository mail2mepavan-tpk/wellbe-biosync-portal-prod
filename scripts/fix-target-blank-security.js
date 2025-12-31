#!/usr/bin/env node

/**
 * Fix target="_blank" Security Issues
 * Adds rel="noopener noreferrer" to all target="_blank" links
 * Prevents reverse tabnabbing attacks
 */

const fs = require('fs').promises;
const path = require('path');

// Patterns to match target="_blank" without proper rel attributes
const patterns = [
    // Links with target="_blank" but no rel
    /<a\s+([^>]*?)target\s*=\s*["']_blank["'](?![^>]*rel\s*=)[^>]*>/gi,
    
    // Links with target="_blank" and incomplete rel (missing noopener or noreferrer)
    /<a\s+([^>]*?)target\s*=\s*["']_blank["']([^>]*?)rel\s*=\s*["'](?!.*(?:noopener|noreferrer))[^"']*["'][^>]*>/gi
];

// Files to check
const fileExtensions = ['.html', '.js', '.jsx', '.ts', '.tsx'];
const excludeDirs = ['node_modules', '.git', 'dist', 'build', '.next', 'deployment-backups', 'git-backups'];

let totalFixed = 0;
let filesModified = 0;

async function findFiles(dir, files = []) {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    
    for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        
        if (entry.isDirectory()) {
            if (!excludeDirs.includes(entry.name)) {
                await findFiles(fullPath, files);
            }
        } else if (fileExtensions.some(ext => entry.name.endsWith(ext))) {
            files.push(fullPath);
        }
    }
    
    return files;
}

async function fixFile(filePath) {
    try {
        let content = await fs.readFile(filePath, 'utf8');
        const originalContent = content;
        let fixCount = 0;

        // Fix links with no rel attribute
        content = content.replace(
            /<a\s+([^>]*?)target\s*=\s*["']_blank["'](?![^>]*rel\s*=)([^>]*)>/gi,
            (match, before, after) => {
                fixCount++;
                return `<a ${before}target="_blank" rel="noopener noreferrer"${after}>`;
            }
        );

        // Fix links with incomplete rel
        content = content.replace(
            /<a\s+([^>]*?)rel\s*=\s*["'][^"']*["']([^>]*?)target\s*=\s*["']_blank["']([^>]*)>/gi,
            (match, before, middle, after) => {
                if (!match.includes('noopener') || !match.includes('noreferrer')) {
                    fixCount++;
                    return `<a ${before}rel="noopener noreferrer"${middle}target="_blank" rel="noopener noreferrer"${after}>`;
                }
                return match;
            }
        );

        // Also handle the reverse order (target before rel)
        content = content.replace(
            /<a\s+([^>]*?)target\s*=\s*["']_blank["']([^>]*?)rel\s*=\s*["'][^"']*["']([^>]*)>/gi,
            (match, before, middle, after) => {
                if (!match.includes('noopener') || !match.includes('noreferrer')) {
                    fixCount++;
                    return `<a ${before}target="_blank"${middle}rel="noopener noreferrer"${after}>`;
                }
                return match;
            }
        );

        if (content !== originalContent) {
            await fs.writeFile(filePath, content, 'utf8');
            console.log(`✅ Fixed ${fixCount} links in: ${filePath}`);
            totalFixed += fixCount;
            filesModified++;
        }

    } catch (error) {
        console.error(`❌ Error processing ${filePath}:`, error.message);
    }
}

async function scanFile(filePath) {
    try {
        const content = await fs.readFile(filePath, 'utf8');
        const issues = [];

        // Check for vulnerable patterns
        const vulnerablePattern = /<a\s+[^>]*target\s*=\s*["']_blank["'][^>]*>/gi;
        const matches = content.match(vulnerablePattern) || [];

        for (const match of matches) {
            if (!match.includes('noopener') || !match.includes('noreferrer')) {
                issues.push({
                    file: filePath,
                    line: content.substring(0, content.indexOf(match)).split('\n').length,
                    snippet: match.substring(0, 100) + '...'
                });
            }
        }

        return issues;

    } catch (error) {
        console.error(`❌ Error scanning ${filePath}:`, error.message);
        return [];
    }
}

async function main() {
    const args = process.argv.slice(2);
    const mode = args[0] || 'scan';
    const targetDir = args[1] || '.';

    console.log(`🔍 ${mode === 'fix' ? 'Fixing' : 'Scanning'} target="_blank" security issues...`);
    console.log(`📁 Directory: ${path.resolve(targetDir)}\n`);

    const files = await findFiles(targetDir);
    console.log(`Found ${files.length} files to check\n`);

    if (mode === 'fix') {
        // Fix mode
        for (const file of files) {
            await fixFile(file);
        }

        console.log(`\n✅ Summary:`);
        console.log(`   Fixed ${totalFixed} vulnerable links`);
        console.log(`   Modified ${filesModified} files`);

    } else {
        // Scan mode
        let allIssues = [];
        
        for (const file of files) {
            const issues = await scanFile(file);
            allIssues = allIssues.concat(issues);
        }

        if (allIssues.length > 0) {
            console.log(`⚠️  Found ${allIssues.length} vulnerable links:\n`);
            
            for (const issue of allIssues) {
                console.log(`   ${issue.file}:${issue.line}`);
                console.log(`   ${issue.snippet}\n`);
            }

            console.log(`\nTo fix these issues, run: node scripts/fix-target-blank-security.js fix`);
            process.exit(1);
        } else {
            console.log(`✅ No vulnerable target="_blank" links found!`);
        }
    }
}

main().catch(console.error);

/**
 * Usage:
 * 
 * Scan for issues:
 * node scripts/fix-target-blank-security.js scan
 * 
 * Fix all issues:
 * node scripts/fix-target-blank-security.js fix
 * 
 * Scan specific directory:
 * node scripts/fix-target-blank-security.js scan ./public
 * 
 * Add to package.json:
 * "scripts": {
 *   "security:scan": "node scripts/fix-target-blank-security.js scan",
 *   "security:fix": "node scripts/fix-target-blank-security.js fix"
 * }
 */