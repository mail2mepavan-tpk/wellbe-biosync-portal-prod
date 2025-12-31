# SQL Migration Instructions

## To Fix the Booking System Database Issues:

1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Select your project (Be Well LifeStyle Centers)
3. Navigate to the SQL Editor (left sidebar)
4. Open and run this file: `fix-booking-database-complete.sql`

This script will:
- Create the missing `service_add_ons` table
- Add all missing columns to the `services` table
- Set up proper Row Level Security (RLS) policies
- Grant necessary permissions for public access
- Add sample services and add-ons if none exist

## After running the script:
- The booking system at `/book-appointment-new.html` will work
- The service management at `/staff/service-management.html` will work
- No more 404 or 400 errors

## Files in this directory:
- `fix-booking-database-complete.sql` - Complete database fix (run this one)
- `fix-services-permissions.sql` - Basic permissions fix only (included in complete fix)