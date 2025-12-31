/**
 * Patient Detail Collapsible Sections
 * Makes patient detail modal sections collapsible for better UX
 */

// Initialize collapsible sections when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    // Add styles for collapsible sections
    const style = document.createElement('style');
    style.textContent = `
        .collapsible-section {
            margin-bottom: 1rem;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            overflow: hidden;
        }
        
        .collapsible-header {
            background: #f3f4f6;
            padding: 0.75rem 1rem;
            cursor: pointer;
            display: flex;
            justify-content: space-between;
            align-items: center;
            user-select: none;
            transition: background-color 0.2s;
        }
        
        .collapsible-header:hover {
            background: #e5e7eb;
        }
        
        .collapsible-header h3,
        .collapsible-header h4 {
            margin: 0;
            font-size: 1rem;
            color: #1f2937;
            display: flex;
            align-items: center;
            gap: 0.5rem;
        }
        
        .collapsible-header h3 i,
        .collapsible-header h4 i {
            font-size: 0.9rem;
        }
        
        .collapse-icon {
            transition: transform 0.3s;
            color: #6b7280;
        }
        
        .collapsed .collapse-icon {
            transform: rotate(-90deg);
        }
        
        .collapsible-content {
            padding: 1rem;
            max-height: 2000px;
            overflow: hidden;
            transition: max-height 0.3s ease-out, padding 0.3s ease-out;
        }
        
        .collapsed .collapsible-content {
            max-height: 0;
            padding-top: 0;
            padding-bottom: 0;
        }
        
        .section-badge {
            background: #dbeafe;
            color: #1e40af;
            padding: 0.125rem 0.5rem;
            border-radius: 12px;
            font-size: 0.75rem;
            font-weight: 600;
        }
        
        .section-empty {
            background: #f3f4f6;
            color: #6b7280;
        }
    `;
    document.head.appendChild(style);
});

// Make sections collapsible
function makePatientSectionsCollapsible(modalId = 'patientDetailModal') {
    const modal = document.getElementById(modalId);
    if (!modal) {
        // Try with patientModal instead
        const altModal = document.getElementById('patientModal');
        if (altModal) {
            makePatientSectionsCollapsible('patientModal');
        }
        return;
    }
    
    // Find all detail groups and sections
    const detailGroups = modal.querySelectorAll('.detail-group');
    const specialSections = [];
    
    // Process detail groups
    detailGroups.forEach(group => {
        const heading = group.querySelector('h3');
        if (heading) {
            const title = heading.textContent.trim();
            let defaultCollapsed = false;
            
            // All sections collapsed by default
            defaultCollapsed = true;
            
            // Skip if already processed
            if (!group.parentElement || group.parentElement.classList.contains('collapsible-section')) {
                return;
            }
            
            processSingleSection(modal, {
                title: title,
                element: group,
                defaultCollapsed: defaultCollapsed
            });
        }
    });
    
    // Process special sections
    const servicesSection = modal.querySelector('.services-section');
    if (servicesSection && !servicesSection.parentElement.classList.contains('collapsible-section')) {
        processSingleSection(modal, {
            title: 'Services',
            element: servicesSection,
            defaultCollapsed: true
        });
    }
    
    // Process extended patient information
    const expandedSummary = modal.querySelector('#patient-expanded-summary');
    if (expandedSummary) {
        const extendedGroup = expandedSummary.closest('.detail-group');
        if (extendedGroup && !extendedGroup.parentElement.classList.contains('collapsible-section')) {
            processSingleSection(modal, {
                title: 'Extended Patient Information',
                element: extendedGroup,
                defaultCollapsed: true
            });
        }
    }
    
    // Process patient data & forms section
    // Find the full-width section that contains biosync-section
    let patientDataSection = null;
    const fullWidthSections = modal.querySelectorAll('.full-width');
    fullWidthSections.forEach(section => {
        if (section.querySelector('.biosync-section')) {
            patientDataSection = section;
        }
    });
    
    if (patientDataSection && !patientDataSection.classList.contains('collapsible-processed')) {
        // Mark as processed
        patientDataSection.classList.add('collapsible-processed');
        
        // Find the existing h3 title
        const titleElement = patientDataSection.querySelector('h3');
        
        // Create collapsible wrapper
        const wrapper = document.createElement('div');
        wrapper.className = 'collapsible-section collapsed'; // Start collapsed
        
        // Create header using existing title
        const header = document.createElement('div');
        header.className = 'collapsible-header';
        header.innerHTML = `
            <h3>${titleElement ? titleElement.innerHTML : '<i class="fas fa-folder-open"></i> Patient Data & Forms'}</h3>
            <i class="fas fa-chevron-down collapse-icon"></i>
        `;
        
        // Remove original title if exists
        if (titleElement) {
            titleElement.remove();
        }
        
        // Create content wrapper
        const content = document.createElement('div');
        content.className = 'collapsible-content';
        
        // Move all remaining content into the wrapper
        while (patientDataSection.firstChild) {
            content.appendChild(patientDataSection.firstChild);
        }
        
        // Build the structure
        wrapper.appendChild(header);
        wrapper.appendChild(content);
        patientDataSection.appendChild(wrapper);
        
        // Add click handler
        header.addEventListener('click', () => {
            wrapper.classList.toggle('collapsed');
        });
        
        // Process subsections within it
        const subsections = [
            { title: 'BioSync Reports', selector: '.biosync-section' },
            { title: 'Total Transformation', selector: '.tt-section' },
            { title: 'Patient Forms', selector: '.patient-forms-section' },
            { title: 'Email History', selector: '.email-history-section' },
            { title: 'Labs & Studies', selector: '.labs-section' }
        ];
        
        subsections.forEach(sub => {
            processSingleSection(content, sub);
        });
    }
}

function processSingleSection(modal, section) {
    const element = section.element || (section.selector ? modal.querySelector(section.selector) : null);
    if (!element) return;
    
    // Check if already processed
    if (element.classList.contains('collapsible-section')) return;
    
    // Wrap in collapsible structure
    const wrapper = document.createElement('div');
    wrapper.className = 'collapsible-section' + (section.defaultCollapsed ? ' collapsed' : '');
    
    // Create header
    const header = document.createElement('div');
    header.className = 'collapsible-header';
    
    // Extract title from existing h3/h4 or use provided title
    let titleElement = element.querySelector('h3, h4');
    let titleHTML = section.title;
    if (titleElement && !section.preserveTitle) {
        titleHTML = titleElement.innerHTML;
        titleElement.remove();
    }
    
    // Check if section has data
    const hasData = checkSectionHasData(element);
    const badge = hasData ? '' : '<span class="section-badge section-empty">Empty</span>';
    
    header.innerHTML = `
        <h3>${titleHTML}</h3>
        <div style="display: flex; align-items: center; gap: 0.5rem;">
            ${badge}
            <i class="fas fa-chevron-down collapse-icon"></i>
        </div>
    `;
    
    // Create content wrapper
    const content = document.createElement('div');
    content.className = 'collapsible-content';
    
    // Move original content into wrapper
    while (element.firstChild) {
        content.appendChild(element.firstChild);
    }
    
    // Build the structure
    wrapper.appendChild(header);
    wrapper.appendChild(content);
    
    // Replace original element
    element.parentNode.replaceChild(wrapper, element);
    
    // Add click handler
    header.addEventListener('click', () => {
        wrapper.classList.toggle('collapsed');
    });
}

function processParentSection(modal, section) {
    // Find all subsections
    const subsections = section.content.map(sub => ({
        ...sub,
        element: modal.querySelector(sub.selector)
    })).filter(sub => sub.element);
    
    if (subsections.length === 0) return;
    
    // Create parent wrapper
    const parentWrapper = document.createElement('div');
    parentWrapper.className = 'collapsible-section' + (section.defaultCollapsed ? ' collapsed' : '');
    parentWrapper.style.marginBottom = '1.5rem';
    
    // Create parent header
    const parentHeader = document.createElement('div');
    parentHeader.className = 'collapsible-header';
    parentHeader.style.background = '#e0e7ff';
    parentHeader.innerHTML = `
        <h3 style="font-size: 1.1rem; color: #4338ca;">
            <i class="fas fa-folder"></i> ${section.title}
        </h3>
        <i class="fas fa-chevron-down collapse-icon"></i>
    `;
    
    // Create parent content
    const parentContent = document.createElement('div');
    parentContent.className = 'collapsible-content';
    parentContent.style.padding = '0.5rem';
    
    // Process each subsection
    subsections.forEach(sub => {
        const subWrapper = document.createElement('div');
        subWrapper.className = 'collapsible-section';
        subWrapper.style.marginBottom = '0.5rem';
        
        // Create subsection header
        const subHeader = document.createElement('div');
        subHeader.className = 'collapsible-header';
        subHeader.style.background = '#f9fafb';
        
        // Extract title
        let titleElement = sub.element.querySelector('h3, h4');
        let titleHTML = sub.title;
        if (titleElement) {
            titleHTML = titleElement.innerHTML;
            titleElement.remove();
        }
        
        // Check if section has data
        const hasData = checkSectionHasData(sub.element);
        const badge = hasData ? '<span class="section-badge">Has Data</span>' : '<span class="section-badge section-empty">Empty</span>';
        
        subHeader.innerHTML = `
            <h4>${titleHTML}</h4>
            <div style="display: flex; align-items: center; gap: 0.5rem;">
                ${badge}
                <i class="fas fa-chevron-down collapse-icon"></i>
            </div>
        `;
        
        // Create subsection content
        const subContent = document.createElement('div');
        subContent.className = 'collapsible-content';
        
        // Move content
        while (sub.element.firstChild) {
            subContent.appendChild(sub.element.firstChild);
        }
        
        // Build subsection
        subWrapper.appendChild(subHeader);
        subWrapper.appendChild(subContent);
        parentContent.appendChild(subWrapper);
        
        // Remove original element
        sub.element.remove();
        
        // Add click handler
        subHeader.addEventListener('click', (e) => {
            e.stopPropagation();
            subWrapper.classList.toggle('collapsed');
        });
        
        // Collapse all sections by default
        subWrapper.classList.add('collapsed');
    });
    
    // Build parent structure
    parentWrapper.appendChild(parentHeader);
    parentWrapper.appendChild(parentContent);
    
    // Insert before first subsection's original position
    const firstOriginal = modal.querySelector('.labs-section');
    if (firstOriginal) {
        firstOriginal.parentNode.insertBefore(parentWrapper, firstOriginal);
    }
    
    // Add parent click handler
    parentHeader.addEventListener('click', () => {
        parentWrapper.classList.toggle('collapsed');
    });
}

function checkSectionHasData(element) {
    // Check for common "no data" indicators
    const text = element.textContent.toLowerCase();
    const noDataIndicators = [
        'no biosync reports',
        'not enrolled',
        'no forms submitted',
        'no emails sent',
        'no labs uploaded',
        'loading...',
        'coming soon',
        'no data available',
        'no results found'
    ];
    
    // Check if section contains actual data elements
    const hasDataElements = element.querySelector('.biosync-report, .lab-report, .form-item, .email-item, .tt-data, .service-checkbox input:checked');
    if (hasDataElements) {
        return true;
    }
    
    // Check for Dr. Bio lab links or other specific data
    const hasLinks = element.querySelectorAll('a[href*="drbio"], a[href*="lab"], a[href*="report"], a.btn-primary').length > 0;
    if (hasLinks) {
        return true;
    }
    
    return !noDataIndicators.some(indicator => text.includes(indicator));
}

// Auto-initialize when patient modal opens
function wrapViewPatient() {
    const originalViewPatient = window.viewPatient;
    if (originalViewPatient && !originalViewPatient._wrapped) {
        window.viewPatient = function(patientId) {
            // Call original function
            const result = originalViewPatient.apply(this, arguments);
            
            // Add collapsible functionality after a short delay
            setTimeout(() => {
                makePatientSectionsCollapsible();
            }, 300);
            
            return result;
        };
        window.viewPatient._wrapped = true;
    }
}

// Try to wrap immediately
wrapViewPatient();

// Also try when DOM is ready
document.addEventListener('DOMContentLoaded', wrapViewPatient);

// And try after a delay in case viewPatient is defined later
setTimeout(wrapViewPatient, 1000);

// Export for manual use
window.makePatientSectionsCollapsible = makePatientSectionsCollapsible;