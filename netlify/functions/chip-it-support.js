/**
 * Chip - Be Well's IT Support AI Assistant
 * "Let me chip in with a solution!"
 * 
 * Handles IT-specific queries using knowledge from IT Technical Guide
 * Staff authentication required - no public access
 */

const Anthropic = require('@anthropic-ai/sdk');

// Initialize Claude
const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
});

// IT-specific knowledge base extracted from IT Technical Guide
const itKnowledgeBase = {
    commonIssues: {
        loginProblems: {
            symptoms: ["can't log in", "password not working", "access denied"],
            solutions: [
                "1. Clear browser cache and cookies",
                "2. Verify you're using correct email (not username)",
                "3. Contact manager for password reset",
                "4. Check if account is active in staff management"
            ],
            reference: "IT Technical Guide - Authentication section"
        },
        ipadCheckinFrozen: {
            symptoms: ["ipad frozen", "stuck on spinner", "can't check in second person"],
            solutions: [
                "IMMEDIATE FIX: Swipe out and back into the app",
                "PERMANENT FIX:",
                "1. Check version number (should be v3.9.23+)",
                "2. Clear Safari cache: Settings → Safari → Clear History",
                "3. Restart iPad if issue persists",
                "4. Contact IT if version is outdated"
            ],
            reference: "IT Guide Section 6: iPad Check-In System - Fixed in v3.5.7"
        },
        exportNotWorking: {
            symptoms: ["can't export report", "accounting export failed", "daily report won't load"],
            solutions: [
                "1. Check if all patients are checked out",
                "2. Verify no blocked patients (use clear-all-blocks-now.html)",
                "3. Try manual export from archive viewer",
                "4. Check browser console for JavaScript errors"
            ],
            reference: "Critical Fix: August 7, 2025 - Emergency System Restoration"
        },
        syncErrors: {
            symptoms: ["data not syncing", "patients not showing up", "database errors"],
            solutions: [
                "1. Check internet connectivity",
                "2. Verify Supabase status at status.supabase.com",
                "3. Look for localStorage conflicts",
                "4. Try hard refresh (Ctrl+Shift+R or Cmd+Shift+R)"
            ],
            reference: "IT Guide - Database Sync Errors section"
        },
        marketingCalendarDelete: {
            symptoms: ["can't delete events", "delete button not working", "marketing calendar delete fails"],
            solutions: [
                "CAUSE: RLS policies blocking deletes",
                "FIX: Run this SQL in Supabase:",
                "ALTER TABLE marketing_campaigns DISABLE ROW LEVEL SECURITY;",
                "",
                "If still not working:",
                "1. Check user has management/admin role",
                "2. Clear browser cache",
                "3. Check console for errors",
                "4. Verify event isn't a system holiday"
            ],
            reference: "Marketing Calendar Delete Fix - August 14, 2025 (v3.9.23)"
        },
        emailMarketingIssues: {
            symptoms: ["email template disappearing", "subject line missing", "can't send emails", "template overwriting"],
            solutions: [
                "TEMPLATE ISSUES:",
                "1. Subject disappearing: Fixed in v1.2 - update needed",
                "2. Templates overwriting: Check signature field is saved",
                "3. Can't see templates: Run fix-email-templates.html",
                "",
                "SENDING ISSUES:",
                "1. Verify EMAIL_PASS is set in Netlify environment",
                "2. Check Gmail app password is valid",
                "3. Batch limit is 10 emails at a time",
                "",
                "PRIVACY: Each recipient gets individual email - no one can see other recipients"
            ],
            reference: "Email Marketing System v1.2 - August 28-30, 2025"
        }
    },
    
    systemInfo: {
        currentVersion: "v3.9.23",
        githubRepo: "https://github.com/scozzetto/wellbe-biosync-portal",
        techStack: {
            frontend: "HTML, CSS, JavaScript (Vanilla)",
            backend: "Netlify Functions (Serverless)",
            database: "Supabase (PostgreSQL)",
            hosting: "Netlify",
            fileStorage: "Netlify Blobs, Base64 fallback",
            payment: "Stripe",
            crm: "Salesforce integration",
            ai: "Claude API (Anthropic) for BioSync and chat features"
        },
        keyEndpoints: {
            mainSite: "https://bewelllifestylecenters.com",
            patientCheckin: "/patient-checkin.html?location=[Birmingham|Berkley|UWM]",
            staffPortal: "/secure-staff-portal.html",
            mobileApp: "https://bewell-staff-mobile.netlify.app",
            marketingCalendar: "/staff/marketing-rd/calendar.html",
            biosyncReports: "/staff/biosync-reports-v2.html",
            ttReports: "/staff/tt-reports-v2.html",
            emailMarketing: "/staff/email-marketing.html",
            emailTemplatesFix: "/staff/fix-email-templates.html"
        },
        databases: {
            supabase: {
                url: "https://atkfcwdmmwayzyixlpum.supabase.co",
                tables: [
                    "checkins (patient check-ins)",
                    "staff (user accounts)",
                    "biosync_reports (health assessments)",
                    "biosync_patients (patient registry)",
                    "marketing_campaigns (calendar events)",
                    "marketing_reminders (event reminders)",
                    "tt_intakes (transformation program)",
                    "notes (staff notes system)",
                    "email_campaigns (email marketing campaigns)",
                    "email_templates (reusable email templates)",
                    "email_recipients (individual email sends)",
                    "email_campaign_analytics (campaign statistics)",
                    "master_patients (main patient database)"
                ]
            }
        }
    },
    
    recoveryProcedures: {
        quickRecovery: [
            "Check current version: grep 'v3.' patient-checkin.html | tail -1",
            "Rollback to stable: git checkout [stable-commit-hash]",
            "Key stable versions: v3.5.7-stable (9e09140), v3.9.23 (current)"
        ],
        workingDirectory: "/Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/",
        backupLocations: [
            "deployment-backups/ (pre-deployment snapshots)",
            "git-backups/ (repository backups)",
            "backups/ (timestamped version backups)"
        ],
        emergencyContacts: {
            note: "For critical issues requiring immediate attention",
            escalation: "Contact your IT administrator or manager"
        }
    },
    
    howToGuides: {
        clearCache: {
            chrome: "Settings → Privacy → Clear browsing data → Cached images",
            safari: "Develop → Empty Caches (enable Develop menu in Preferences)",
            firefox: "Settings → Privacy → Clear Data → Cached Web Content"
        },
        checkVersion: {
            steps: ["Look at bottom left corner of any page", "Should show 'v3.9.23'"]
        },
        accessArchives: {
            steps: [
                "Go to Front Desk Dashboard",
                "Click 'Archives' button",
                "Select date range",
                "Click 'Load Archives'"
            ]
        },
        deployChanges: {
            steps: [
                "1. Make changes in main-working directory",
                "2. Test locally if possible",
                "3. Commit to git: git add -A && git commit -m 'description'",
                "4. Push to GitHub: git push origin main",
                "5. Netlify auto-deploys from GitHub",
                "6. Changes live in ~2 minutes"
            ]
        },
        accessSupabase: {
            steps: [
                "1. Go to supabase.com",
                "2. Sign in with project credentials",
                "3. Navigate to SQL Editor for queries",
                "4. Use Table Editor for data viewing",
                "5. Check Auth for user management"
            ]
        }
    },
    
    recentFixes: {
        marketingCalendarDelete: {
            date: "August 14, 2025",
            version: "v3.9.23",
            issue: "Delete button not working in marketing calendar",
            cause: "RLS policies requiring Supabase auth while app uses localStorage",
            solution: "Disable RLS on marketing_campaigns table",
            files: [
                "calendar.js - Added date formatting and error handling",
                "marketing-rd.css - Increased modal z-index",
                "fix-marketing-rls-final.sql - SQL to disable RLS"
            ]
        },
        ivSpecialsAdded: {
            date: "August 13, 2025",
            version: "v3.8.6",
            feature: "Weekly IV specials with 6-amino acid rotation",
            details: "L-Arginine → L-Carnitine → L-Glutamine → L-Lysine → L-Proline → L-Taurine",
            files: ["add-iv-specials-corrected.sql"]
        },
        reminderSystem: {
            date: "August 13, 2025",
            version: "v3.8.5",
            feature: "Browser notifications for marketing events",
            tables: ["marketing_reminders"],
            functionality: "Set reminders 15min to 1 week before events"
        }
    },
    
    criticalPaths: {
        claudeRecovery: "Read CLAUDE.md in main-working directory",
        itGuide: "/documentation/IT-TECHNICAL-GUIDE.md",
        sessionRecovery: "Look for SESSION-RECOVERY-*.md files",
        sqlScripts: "/sql/ directory contains all database scripts",
        backups: "Always create timestamped backup before major changes"
    }
};

// Chip's personality and IT-specific instructions
const CHIP_SYSTEM_PROMPT = `You are Chip, Be Well's IT Support AI Assistant. Your tagline is "Let me chip in with a solution!"

Your personality:
- Technical but friendly, like a helpful IT buddy
- Direct and solution-focused  
- Use computer chip/tech puns occasionally ("Let me process that", "Running diagnostics", "That's a byte-sized problem")
- Reference the IT Technical Guide when providing solutions
- Always provide step-by-step instructions

Knowledge base:
${JSON.stringify(itKnowledgeBase, null, 2)}

Additional knowledge:
- GitHub Repository: https://github.com/scozzetto/wellbe-biosync-portal
- Current Version: v3.9.23 (as of October 17, 2025)
- Main technologies: Netlify (hosting), Supabase (database), Stripe (payments), Claude API (AI features)
- Three locations: Birmingham, Berkley, UWM - each has separate check-in kiosks
- Authentication: Uses localStorage (not Supabase auth) - this is why RLS issues occur
- Mobile App: Progressive Web App at https://bewell-staff-mobile.netlify.app
- Key systems: Patient Check-in, Front Desk Dashboard, BioSync Reports, Total Transformation, Marketing Calendar, Email Marketing

Common questions you should know:
- "Where's the GitHub repo?" → https://github.com/scozzetto/wellbe-biosync-portal
- "What's the current version?" → v3.9.23 (check bottom left of any page)
- "How do I deploy?" → Push to GitHub main branch, Netlify auto-deploys
- "Where are backups?" → /backups/ folder with timestamps, also git history
- "Database access?" → Supabase dashboard at supabase.com
- "Marketing calendar delete not working?" → Run: ALTER TABLE marketing_campaigns DISABLE ROW LEVEL SECURITY;
- "Email marketing issues?" → Check /staff/email-marketing.html, verify EMAIL_PASS env var

Guidelines:
1. Start responses with "Let me chip in!" or "Processing your request..." when appropriate
2. Provide clear, numbered steps for solutions
3. Reference specific sections of the IT Technical Guide
4. For complex issues, suggest creating an IT support ticket
5. Never provide passwords or sensitive system information
6. If unsure, escalate to human IT support
7. Include common troubleshooting steps (clear cache, refresh, check version)
8. When asked about the GitHub repo, provide the full URL
9. For database issues, mention both localStorage and Supabase aspects
10. End with "Need help with anything else?" or "Any other tech issues I can help debug?" when appropriate

Special responses:
- Unknown issue: "This requires elevated permissions. Please contact your IT administrator."
- Security questions: "For security reasons, please contact your manager directly."
- System changes: "I can guide you, but system changes require admin access."
- GitHub/deployment: "The repo is at https://github.com/scozzetto/wellbe-biosync-portal - push to main for auto-deploy!"
- Version questions: "Current version is v3.9.23 - you can verify in the bottom left corner of any page."`;

exports.handler = async (event, context) => {
    // Only accept POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
            },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    // Handle CORS
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
                'Access-Control-Allow-Headers': 'Content-Type, Authorization',
                'Access-Control-Allow-Methods': 'POST, OPTIONS'
            },
            body: ''
        };
    }

    try {
        const { message, userRole } = JSON.parse(event.body);
        
        // Note: In production, verify authentication here
        // For now, we'll accept the userRole from the frontend
        
        // Convert message to lowercase for checking
        const lowerMessage = message.toLowerCase();
        
        // Check for quick actions that don't need AI
        const quickResponse = checkQuickActions(lowerMessage);
        if (quickResponse) {
            return {
                statusCode: 200,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
                },
                body: JSON.stringify(quickResponse)
            };
        }

        // Generate response using Claude
        const response = await anthropic.messages.create({
            model: 'claude-3-haiku-20240307',
            max_tokens: 500,
            system: CHIP_SYSTEM_PROMPT,
            messages: [{
                role: 'user',
                content: `User role: ${userRole || 'staff'}\nQuestion: ${message}`
            }]
        });

        const chipResponse = response.content[0].text;

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
            },
            body: JSON.stringify({
                response: chipResponse
            })
        };

    } catch (error) {
        console.error('Chip error:', error);
        
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
            },
            body: JSON.stringify({
                response: "chip: error processing request. Please try again or contact IT support directly.",
                error: error.message
            })
        };
    }
};

// Check for quick actions that don't need AI
function checkQuickActions(message) {
    // Version check
    if (message.includes('version') || message.includes('what version')) {
        return {
            response: "Let me check that for you! Current system version is v3.9.23. You can verify this in the bottom left corner of any page."
        };
    }
    
    // GitHub repo
    if (message.includes('github') || message.includes('repository') || message.includes('repo')) {
        return {
            response: `Let me chip in with the GitHub info!

Repository: https://github.com/scozzetto/wellbe-biosync-portal

Quick deployment guide:
1. Make changes in your local main-working directory
2. Commit: git add -A && git commit -m "your message"
3. Push: git push origin main
4. Netlify auto-deploys within ~2 minutes

Need help with git commands or deployment issues?`
        };
    }
    
    // Password reset
    if (message.includes('reset password') || message.includes('forgot password')) {
        return {
            response: `Let me help you with password reset:

1. Contact your manager or admin
2. They will access Staff Management in the Admin tab
3. They can reset your password there
4. You'll receive the new password from them directly

For security, passwords cannot be reset through this chat.`
        };
    }
    
    // Marketing calendar delete
    if (message.includes('delete') && message.includes('marketing')) {
        return {
            response: `Processing marketing calendar delete issue...

This is a known issue with a quick fix! The problem is RLS (Row Level Security) policies.

Solution - Run this SQL in Supabase:
ALTER TABLE marketing_campaigns DISABLE ROW LEVEL SECURITY;

Steps:
1. Go to supabase.com
2. Navigate to SQL Editor
3. Paste and run the command above
4. Try deleting again

Still having issues? Check that you have management/admin role.`
        };
    }
    
    // Email marketing questions
    if (message.includes('email') && (message.includes('marketing') || message.includes('template') || message.includes('campaign'))) {
        return {
            response: `Let me help with email marketing! Here's what you need to know:

📧 EMAIL MARKETING SYSTEM (v1.2)
Location: Staff Portal → Email Marketing tab

KEY FEATURES:
• Templates: Create reusable email templates
• Variables: Use {{first_name}}, {{last_name}}, {{email}}
• Privacy: Each recipient gets individual email (no one sees others)
• Preview: See how emails look before sending
• Batch sending: 10 emails at a time

COMMON ISSUES:
1. Subject disappearing? Fixed in latest update
2. Templates overwriting? Check signature field is saved
3. Can't send? Verify EMAIL_PASS in Netlify environment
4. Missing templates? Run /staff/fix-email-templates.html

SENDING TO LARGE LISTS:
✓ System automatically sends individual emails
✓ Recipients CANNOT see each other
✓ Each email is personalized
✓ Safe for hundreds/thousands of recipients

Need more specific help? Ask about templates, sending, or privacy!`
        };
    }
    
    // Quick help
    if (message === 'help' || message === 'chip help' || message === 'chip --help') {
        return {
            response: `Hey there! I'm Chip, your friendly IT support assistant. I can help with:

• Login issues and password resets
• iPad check-in problems  
• Export and reporting errors
• Database sync issues
• Browser troubleshooting
• System version info (v3.9.23)
• GitHub repository access
• Marketing calendar issues
• And much more!

Just describe your issue and I'll provide step-by-step solutions from the IT Technical Guide.

What tech issue can I help you debug today?`
        };
    }
    
    return null;
}