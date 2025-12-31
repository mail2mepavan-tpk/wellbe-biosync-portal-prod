# BioSync Contractor Development Policy

**Effective Date**: January 17, 2025  
**Purpose**: Ensure safe, isolated development of BioSync features without impacting production website

## Policy Statement

All BioSync development work must be isolated to approved paths only. No modifications to the main website, marketing pages, or core infrastructure are permitted without explicit owner approval. This is enforced through automated tooling.

## Allowed Development Paths

You may ONLY modify files in these directories:
- `/netlify/functions/biosync-*` - BioSync-specific functions
- `/sql/biosync-*` - BioSync database scripts
- `/sql/master-patient-*` - Master patient database scripts
- `/testing/biosync-*` - BioSync test files
- `/documentation/biosync-*` - BioSync documentation
- `*.md` - Markdown documentation files

## Prohibited Actions

You may NOT:
- Modify any files in `/site/**` (marketing website)
- Change `package.json` or `package-lock.json`
- Modify `_headers`, `_redirects`, or `netlify.toml`
- Update global CSS or JavaScript files
- Change authentication or security configurations
- Access production environment variables
- Deploy directly to production

## Development Process

### 1. Research Before Coding
Before writing any code, you MUST:
1. Complete a Research Brief using `/BIOSYNC-RESEARCH-BRIEF-TEMPLATE.md`
2. Submit the brief for approval
3. Wait for written approval before proceeding

### 2. Development Environment
- Use staging Supabase project (credentials will be provided)
- Use Stripe test keys only
- Deploy to preview branches, never main
- All new features must be behind feature flags

### 3. Pull Request Requirements
Every PR must:
- Pass the automated path guard check
- Include the approved Research Brief number
- Have passing tests
- Not introduce CSP violations
- Be reviewed by at least 2 team members

### 4. Testing Requirements
Before submitting PR:
- Run all existing tests
- Add tests for new functionality
- Verify no visual regression on main site
- Check CSP dashboard for violations
- Confirm RLS policies intact with `verify_rls_coverage()`

## Enforcement

This policy is enforced through:
1. **CODEOWNERS file** - Requires approval for protected paths
2. **Path Guard CI** - Automatically rejects PRs touching prohibited files
3. **Branch Protection** - Prevents direct pushes to main
4. **Code Review** - Minimum 2 reviewers required

## Violations

Violations of this policy will result in:
1. Automatic PR rejection
2. Review of contractor access
3. Potential termination of contract

## Questions?

If you need to modify files outside allowed paths:
1. Document the need in your Research Brief
2. Get explicit written approval
3. Coordinate with the technical lead

## Acknowledgment

By contributing to this repository, you acknowledge that you have read, understood, and agree to comply with this policy.

---

**Policy Owner**: Be Well Technical Team  
**Last Updated**: January 17, 2025  
**Review Frequency**: Quarterly