# Service Booking URLs Reference

## Square Booking URLs for Each Service

1. **Chiropractic**
   - URL: `https://book.squareup.com/appointments/6pyjoccl1ik8ur/location/101VJFBVK1T29/services/X5LKHPIBWOJUAHZHAINTAMZG`
   - Service key: `chiropractic`

2. **Massage Therapy**
   - URL: `https://book.squareup.com/appointments/6pyjoccl1ik8ur/location/101VJFBVK1T29/services/2ESJVZCHRDFGRLNW4IAGC4ZG`
   - Service key: `massage-therapy`

3. **Cupping**
   - URL: `https://book.squareup.com/appointments/6pyjoccl1ik8ur/location/101VJFBVK1T29/services/C6PANAC6CP33ITWGU4R566GM`
   - Service key: `cupping`

4. **Dry Needling**
   - URL: `https://book.squareup.com/appointments/6pyjoccl1ik8ur/location/101VJFBVK1T29/services/DNJQYRCFEIY3PG6T63MAKN7R`
   - Service key: `dry-needling`

5. **Colon Hydrotherapy**
   - URL: `https://book.squareup.com/appointments/6pyjoccl1ik8ur/location/101VJFBVK1T29/services/RTYBPPZR446LN3J4YT6MZBSK`
   - Service key: `colon-hydrotherapy` or `bio-cleanse`

6. **IV Nutrition/IV Therapy**
   - URL: `https://book.squareup.com/appointments/6pyjoccl1ik8ur/location/101VJFBVK1T29/services/LOFQFMLRWBAFB6JLBYNXCU3G`
   - Service key: `iv-nutrition` or `iv-therapy`

7. **NAD+ IV Infusion**
   - URL: `https://book.squareup.com/appointments/6pyjoccl1ik8ur/location/101VJFBVK1T29/services/CUHIZIBVXXXKW2VETBLSZ4G4`
   - Service key: `nad-iv` or `nad-iv-infusion`

8. **Vitamin Injections**
   - URL: `https://book.squareup.com/appointments/6pyjoccl1ik8ur/location/101VJFBVK1T29/services/NOJ7EEYPNQ6323OFOLNJWCMU`
   - Service key: `vitamin-injections`

9. **Peptide Therapy**
   - URL: `https://book.squareup.com/appointments/6pyjoccl1ik8ur/location/101VJFBVK1T29/services/I3PF3QC6H2QJJM6H3VQU5RL3`
   - Service key: `peptide-therapy`

10. **Blood and Urine Testing**
    - URL: `https://book.squareup.com/appointments/6pyjoccl1ik8ur/location/101VJFBVK1T29/services/N26CBGXQADUJUUSA2MTB6QXR`
    - Service key: `blood-and-urine` or `blood-lab`

## Widget Configuration Template

```javascript
const WIDGET_CONFIG = {
    service: 'service-key-here',
    bookingUrl: 'square-booking-url-here'
};
```