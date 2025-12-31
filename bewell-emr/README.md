# BeWell EMR System

A modern Electronic Medical Records (EMR) system for Be Well LifeStyle Centers.

## Project Status
- Created: November 12, 2025
- Status: Initial Development
- Integration: To be integrated as a tab in the main Be Well staff portal

## Architecture
- Frontend: React with TypeScript
- Backend: Fastify API with TypeScript
- Database: PostgreSQL/Supabase
- Authentication: Supabase Auth (to integrate with existing Be Well system)

## Features (Planned)
- Patient demographics and contact info
- Medical history tracking
- Appointment scheduling integration
- Clinical notes and documentation
- Lab results management
- Prescription tracking
- Billing integration
- HIPAA-compliant data handling

## Development Setup
```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Run API server
npm run api:dev

# Run database migrations
npm run migrate
```

## Integration Plan
1. Develop as standalone system first
2. Test thoroughly with sample data
3. Add authentication bridge to main Be Well system
4. Deploy as separate service
5. Add EMR tab to staff portal that embeds this system