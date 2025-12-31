# URGENT: Create Supabase Tables for Real-Time Sync

## Why Both Computers Aren't Syncing
The cloud database tables don't exist yet. Until you create them, each computer uses its own local storage.

## Create the Tables NOW (2 minutes)

### 1. Open Supabase SQL Editor
Go to: https://supabase.com/dashboard/project/atkfcwdmmwayzyixlpum/sql/new

### 2. Copy This Entire SQL Code
```sql
-- Create patient_checkins table in Supabase with multi-location support
CREATE TABLE IF NOT EXISTS patient_checkins (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT,
    first_visit TEXT,
    reason TEXT,
    sub_reason TEXT,
    date_in DATE NOT NULL,
    time_in TEXT NOT NULL,
    source TEXT DEFAULT 'Kiosk',
    ack_time TEXT,
    ack_by TEXT,
    out_time TEXT,
    out_by TEXT,
    comment TEXT,
    status TEXT DEFAULT 'waiting',
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    location TEXT NOT NULL DEFAULT 'Birmingham',
    office_code TEXT,  -- For future: BHAM, BERK, UWM
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create archived_checkins table for End of Day archives
CREATE TABLE IF NOT EXISTS archived_checkins (
    id TEXT PRIMARY KEY,
    archive_date DATE NOT NULL,
    checkin_data JSONB NOT NULL,
    archived_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE patient_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE archived_checkins ENABLE ROW LEVEL SECURITY;

-- Create policies that allow all operations (since this is internal staff use)
CREATE POLICY "Enable all access for patient_checkins" ON patient_checkins
    FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Enable all access for archived_checkins" ON archived_checkins
    FOR ALL USING (true) WITH CHECK (true);

-- Create indexes for performance
CREATE INDEX idx_patient_checkins_date ON patient_checkins(date_in);
CREATE INDEX idx_patient_checkins_status ON patient_checkins(status);
CREATE INDEX idx_patient_checkins_location ON patient_checkins(location);
CREATE INDEX idx_archived_checkins_date ON archived_checkins(archive_date);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_patient_checkins_updated_at BEFORE UPDATE
    ON patient_checkins FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

### 3. Run the SQL
1. Paste the code above into the SQL editor
2. Click the green **RUN** button
3. You should see "Success. No rows returned"

## Now Import Your Existing Data

### On the Computer WITH Patient Data:
1. Open: https://bewelllifestylecenters.com/migrate-checkins-to-cloud.html
2. Follow these steps:
   - Click **Check Local Data** - You should see your patients
   - Click **Connect to Cloud** - Wait for green ✅
   - Click **Import to Cloud** - This uploads everything
   - Click **Verify Cloud Data** - Confirms it worked

### On the Computer WITHOUT Data:
1. Just refresh the front desk dashboard
2. All patients should appear immediately
3. Look for "Cloud ☁️" indicator at the top

## Multi-Location Support Built In
The database now includes:
- `location` field for "Birmingham", "Berkley", "UWM"
- `office_code` field for future expansion (BHAM, BERK, UWM)

This allows you to filter patients by location as you expand.

## Real-Time Sync Features
- Changes sync every 5 seconds automatically
- Add a patient on one computer → appears on all others
- Check in/out status updates everywhere
- Comments and edits sync instantly

## Test It Works
1. Add a test patient on Computer 1
2. Count to 5
3. Check Computer 2 - patient should appear
4. Delete the test patient from either computer