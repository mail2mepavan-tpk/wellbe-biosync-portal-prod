# Alternative Fix: Remove Gender from Patient Data

If you prefer NOT to add a gender column to the master_patients table, you can instead modify the handler to remove the gender field from the patient data.

## Option 1: Remove gender from patient data (line 42)

In `/netlify/functions/tt-intake-handler-simple.js`, change line 42 from:
```javascript
gender: data.gender || data.gender_at_birth,
```

To:
```javascript
// gender: data.gender || data.gender_at_birth, // Removed - column doesn't exist
```

## Option 2: Store gender in tt_intakes table instead

The gender data is already being stored in the `form_data` JSONB column of the tt_intakes table, so it's not lost. If needed in the future, you could add a gender column to tt_intakes instead of master_patients.

## Recommendation

I recommend using the SQL script to add the gender column to master_patients because:
1. Gender is useful demographic data for the Total Transformation program
2. It maintains data consistency
3. The form already collects this information
4. It's a simple, non-breaking change