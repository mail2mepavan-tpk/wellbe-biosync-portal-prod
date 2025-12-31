/**
 * Client ID Display Helper
 * Ensures consistent display of client IDs across all staff interfaces
 */

class ClientIDDisplay {
    /**
     * Format client ID for display
     * @param {string} clientId - The client ID (e.g., BWAB12CD34)
     * @param {Object} options - Display options
     * @returns {string} HTML formatted client ID
     */
    static format(clientId, options = {}) {
        const defaults = {
            showLabel: true,
            size: 'normal', // 'small', 'normal', 'large'
            color: '#6B46C1', // Be Well purple
            bold: true,
            copyable: true
        };
        
        const settings = { ...defaults, ...options };
        
        if (!clientId) {
            return '<span style="color: #999;">No Client ID</span>';
        }
        
        // Determine font size
        let fontSize = '1em';
        if (settings.size === 'small') fontSize = '0.9em';
        if (settings.size === 'large') fontSize = '1.2em';
        
        // Build style
        const style = `
            color: ${settings.color};
            font-size: ${fontSize};
            font-weight: ${settings.bold ? '600' : 'normal'};
            ${settings.copyable ? 'cursor: pointer;' : ''}
        `.trim();
        
        // Build HTML
        let html = '';
        if (settings.showLabel) {
            html += '<span style="color: #666;">Client ID: </span>';
        }
        
        if (settings.copyable) {
            html += `<span 
                style="${style}" 
                onclick="ClientIDDisplay.copyToClipboard('${clientId}')"
                title="Click to copy"
                data-client-id="${clientId}"
            >${clientId}</span>`;
        } else {
            html += `<span style="${style}">${clientId}</span>`;
        }
        
        return html;
    }
    
    /**
     * Create a client ID badge component
     * @param {Object} patient - Patient object with client_id
     * @returns {string} HTML badge component
     */
    static badge(patient) {
        if (!patient || !patient.client_id) {
            return '';
        }
        
        return `
            <div class="client-id-badge" style="
                display: inline-block;
                background: #f0ebfb;
                border: 1px solid #6B46C1;
                border-radius: 6px;
                padding: 4px 12px;
                margin: 4px 0;
            ">
                <i class="fas fa-id-card" style="color: #6B46C1; margin-right: 6px;"></i>
                ${this.format(patient.client_id, { showLabel: false, size: 'small' })}
            </div>
        `;
    }
    
    /**
     * Copy client ID to clipboard
     * @param {string} clientId - The client ID to copy
     */
    static async copyToClipboard(clientId) {
        try {
            await navigator.clipboard.writeText(clientId);
            
            // Show success feedback
            const element = document.querySelector(`[data-client-id="${clientId}"]`);
            if (element) {
                const originalText = element.textContent;
                element.textContent = '✓ Copied!';
                element.style.color = '#4CAF50';
                
                setTimeout(() => {
                    element.textContent = originalText;
                    element.style.color = '#6B46C1';
                }, 2000);
            }
            
            console.log('Client ID copied:', clientId);
        } catch (error) {
            console.error('Failed to copy:', error);
            alert('Failed to copy client ID');
        }
    }
    
    /**
     * Add client ID to a patient card or row
     * @param {HTMLElement} element - The element to enhance
     * @param {Object} patient - Patient data
     */
    static enhance(element, patient) {
        if (!element || !patient || !patient.client_id) return;
        
        // Find the best place to insert the client ID
        const nameElement = element.querySelector('.patient-name, .name, h3, h4');
        if (nameElement) {
            // Insert after the name
            const badge = this.badge(patient);
            nameElement.insertAdjacentHTML('afterend', badge);
        }
    }
    
    /**
     * Create a searchable client ID input
     * @param {Object} options - Input options
     * @returns {string} HTML for searchable input
     */
    static searchInput(options = {}) {
        const defaults = {
            placeholder: 'Enter client ID, email, or phone...',
            id: 'clientIdSearch',
            onSearch: null
        };
        
        const settings = { ...defaults, ...options };
        
        return `
            <div class="client-id-search" style="position: relative; width: 100%;">
                <input 
                    type="text" 
                    id="${settings.id}"
                    placeholder="${settings.placeholder}"
                    style="
                        width: 100%;
                        padding: 10px 40px 10px 12px;
                        border: 2px solid #e0e0e0;
                        border-radius: 8px;
                        font-size: 16px;
                    "
                    ${settings.onSearch ? `oninput="${settings.onSearch}(this.value)"` : ''}
                />
                <i class="fas fa-search" style="
                    position: absolute;
                    right: 12px;
                    top: 50%;
                    transform: translateY(-50%);
                    color: #999;
                "></i>
            </div>
        `;
    }
    
    /**
     * Format patient info with client ID prominently displayed
     * @param {Object} patient - Patient data
     * @returns {string} HTML formatted patient info
     */
    static patientInfo(patient) {
        if (!patient) return '';
        
        return `
            <div class="patient-info-with-id">
                <div style="margin-bottom: 8px;">
                    ${this.format(patient.client_id, { size: 'large' })}
                </div>
                <div style="font-size: 18px; font-weight: 500; margin-bottom: 4px;">
                    ${patient.first_name} ${patient.last_name}
                </div>
                <div style="color: #666; font-size: 14px;">
                    <div>${patient.email}</div>
                    <div>${patient.phone}</div>
                    ${patient.first_visit_location ? `<div>Home: ${patient.first_visit_location}</div>` : ''}
                </div>
            </div>
        `;
    }
}

// Make it globally available
window.ClientIDDisplay = ClientIDDisplay;

// Auto-enhance elements with data-patient-id attribute
document.addEventListener('DOMContentLoaded', () => {
    // Add global styles
    const style = document.createElement('style');
    style.textContent = `
        .client-id-badge:hover {
            background: #e8dff9 !important;
            transform: translateY(-1px);
            box-shadow: 0 2px 4px rgba(107, 70, 193, 0.2);
            transition: all 0.2s ease;
        }
        
        [data-client-id]:hover {
            text-decoration: underline;
        }
    `;
    document.head.appendChild(style);
});