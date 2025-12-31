# Complete Service Categories for Accounting Database

Based on your export-review system, here are ALL the service categories that need to be tracked:

## Primary Service Categories:
1. **Chiropractic**
2. **Massage** 
   - Regular Massage
   - Missed Massage - Not Filled
   - Missed Massage - Filled
3. **Dry Needling**
4. **Cupping**
5. **Colon Hydrotherapy**
6. **IV Therapy**
7. **Blood Work / Blood Labs** (both terms are used)
8. **Shots / Vitamin Injection / Shots/Vitamin Injections**
9. **Peptides**
10. **BioSync Consultation**
11. **Total Transformation**
12. **Supplements**
13. **Consultation** (general)
14. **Misc**
15. **Other**

## Service Durations (for Massage):
- 15 minutes
- 30 minutes
- 60 minutes
- 90 minutes
- 120 minutes (2 hours)

## Payment Methods:
- Cash
- Card (Square/Stripe)
- Gift Card
- Insurance
- HSA
- Comp (Complimentary)
- N/A

## Additional Revenue Categories:
- Café Sales
- Retail Sales

## Notes for Database Implementation:

1. The `service_category` field should accept all variations of service names
2. Massage services need duration tracking
3. "Blood Work" and "Blood Labs" should be treated as the same category
4. "Shots", "Vitamin Injection", and "Shots/Vitamin Injections" are variations of the same service
5. Track missed appointments separately for payroll/scheduling purposes

## Query Examples Your Accounting Team Needs:

```sql
-- Example: All massages in Birmingham last week
SELECT * FROM accounting.service_entries 
WHERE service_category LIKE '%Massage%' 
AND location = 'Birmingham'
AND entry_date BETWEEN '2025-01-01' AND '2025-01-07';

-- Example: Dr. Silvio's chiropractic services with tips
SELECT practitioner_name, COUNT(*), SUM(service_amount), SUM(tip_amount)
FROM accounting.service_entries
WHERE practitioner_name = 'Dr. Silvio'
AND service_category = 'Chiropractic'
GROUP BY practitioner_name;
```

## Implementation Note:
The database is flexible and can handle any service category string, so we don't need strict constraints. This allows for variations in naming while still maintaining data integrity.