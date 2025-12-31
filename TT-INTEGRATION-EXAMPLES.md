# TT Reports Integration Examples

## Adding TT Reports Link to Patient Interfaces

### Example 1: Simple Link Button
Add this wherever you display patient information:

```html
<a href="/staff/tt/report-viewer.html?patientId=${patient.id}" 
   class="btn btn-secondary" 
   target="_blank">
    <i class="fas fa-file-medical"></i> TT Reports
</a>
```

### Example 2: JavaScript Function
If you're building patient rows dynamically:

```javascript
function addTTReportLink(patientId) {
    return `<a href="/staff/tt/report-viewer.html?patientId=${patientId}" 
               class="btn btn-sm btn-outline-primary" 
               title="View Total Transformation Reports">
                <i class="fas fa-chart-line"></i> TT Reports
            </a>`;
}

// Usage in patient row
patientRow.innerHTML += addTTReportLink(patient.id);
```

### Example 3: With Report Count Badge
If you want to show how many reports exist:

```javascript
async function getTTReportCount(patientId) {
    try {
        const response = await fetch(`/.netlify/functions/tt-list-reports?patientId=${patientId}`);
        const data = await response.json();
        return data.reports ? data.reports.length : 0;
    } catch {
        return 0;
    }
}

// Usage
const count = await getTTReportCount(patient.id);
const badge = count > 0 ? `<span class="badge">${count}</span>` : '';
const link = `<a href="/staff/tt/report-viewer.html?patientId=${patient.id}" 
                 class="btn btn-secondary">
                  TT Reports ${badge}
              </a>`;
```

### Example 4: Quick Generate Button
Direct report generation without navigating away:

```javascript
async function generateTTReport(patientId, week = 1) {
    const response = await fetch('/.netlify/functions/tt-generate-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientId, week })
    });
    
    if (response.ok) {
        const result = await response.json();
        window.open(`/staff/tt/report-viewer.html?patientId=${patientId}`, '_blank');
    } else {
        alert('Failed to generate report');
    }
}

// Button HTML
`<button onclick="generateTTReport('${patient.id}')" 
         class="btn btn-success btn-sm">
    <i class="fas fa-plus"></i> Generate TT Report
</button>`
```

### Example 5: Integration in Patient Table
For a patient management table:

```html
<table class="patient-table">
    <thead>
        <tr>
            <th>Name</th>
            <th>Client ID</th>
            <th>Email</th>
            <th>Actions</th>
        </tr>
    </thead>
    <tbody>
        <!-- For each patient row -->
        <tr>
            <td>${patient.first_name} ${patient.last_name}</td>
            <td>${patient.client_id}</td>
            <td>${patient.email}</td>
            <td>
                <div class="action-buttons">
                    <a href="/patient-detail?id=${patient.id}" class="btn btn-sm">
                        <i class="fas fa-user"></i> Details
                    </a>
                    <a href="/staff/tt/report-viewer.html?patientId=${patient.id}" 
                       class="btn btn-sm btn-secondary">
                        <i class="fas fa-file-medical"></i> TT Reports
                    </a>
                </div>
            </td>
        </tr>
    </tbody>
</table>
```

## Styling Suggestions

### Purple Theme (matching Be Well branding)
```css
.btn-tt {
    background: #6B46C1;
    color: white;
    border: none;
    padding: 0.5rem 1rem;
    border-radius: 6px;
    text-decoration: none;
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    transition: all 0.2s;
}

.btn-tt:hover {
    background: #553C9A;
    transform: translateY(-1px);
    box-shadow: 0 2px 8px rgba(107, 70, 193, 0.3);
}
```

### Compact Icon Button
```css
.btn-tt-icon {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: #667eea;
    color: white;
    border: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s;
}

.btn-tt-icon:hover {
    background: #5a67d8;
    transform: scale(1.1);
}
```

## Security Note
The report viewer already includes staff authentication check:
```javascript
const user = JSON.parse(localStorage.getItem('bewellUser') || '{}');
if (!user.role || !['admin', 'staff', 'manager'].includes(user.role)) {
  window.location.href = '/access-denied.html';
}
```

## Testing the Integration
1. Find a patient UUID in your database
2. Add the link using any of the examples above
3. Click the link - it should open the TT Report viewer with the patient ID pre-filled
4. Reports will auto-load if any exist for that patient