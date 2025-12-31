// SOPs & Templates JavaScript
// Version: 1.0.0

let sops = [];
let currentView = 'grid';
let selectedSop = null;
let activeFilter = 'all';

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', function() {
    initializeSandboxBanner();
    loadSops();
    setupEventListeners();
    updateCounts();
    renderDocuments();
});

// Initialize sandbox banner
function initializeSandboxBanner() {
    if (MARKETING_CONFIG.SANDBOX_MODE) {
        document.body.classList.add('sandbox-mode');
        
        const banner = document.createElement('div');
        banner.className = 'sandbox-banner';
        banner.innerHTML = `
            <i class="fas fa-flask"></i>
            ${MARKETING_CONFIG.SANDBOX_BANNER_TEXT}
            <button onclick="resetSandboxData()">Reset Test Data</button>
        `;
        document.body.insertBefore(banner, document.body.firstChild);
    }
}

// Load SOPs from localStorage
function loadSops() {
    const storedSops = localStorage.getItem('marketing_sandbox_sops');
    if (storedSops) {
        sops = JSON.parse(storedSops);
    }
}

// Setup event listeners
function setupEventListeners() {
    // Search
    document.getElementById('searchInput').addEventListener('input', debounce(renderDocuments, 300));
    
    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            // Update active state
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            
            activeFilter = this.dataset.filter;
            renderDocuments();
        });
    });
}

// Update counts
function updateCounts() {
    const counts = {
        all: sops.filter(s => s.status === 'active').length,
        process: sops.filter(s => s.type === 'process' && s.status === 'active').length,
        template: sops.filter(s => s.type === 'template' && s.status === 'active').length,
        guide: sops.filter(s => s.type === 'guide' && s.status === 'active').length,
        policy: sops.filter(s => s.type === 'policy' && s.status === 'active').length
    };
    
    Object.entries(counts).forEach(([type, count]) => {
        const element = document.getElementById(`count${type.charAt(0).toUpperCase() + type.slice(1)}`);
        if (element) element.textContent = count;
    });
}

// Render documents
function renderDocuments() {
    const container = document.getElementById('documentsContainer');
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    
    // Filter SOPs
    let filteredSops = sops.filter(sop => {
        // Only show active SOPs to staff
        if (!hasRole(['management', 'admin']) && sop.status !== 'active') {
            return false;
        }
        
        // Check access level
        if (sop.access_level === 'management' && !hasRole(['management', 'admin'])) {
            return false;
        }
        
        // Apply type filter
        if (activeFilter !== 'all' && sop.type !== activeFilter) {
            return false;
        }
        
        // Apply search filter
        if (searchTerm) {
            return sop.title.toLowerCase().includes(searchTerm) ||
                   sop.content.toLowerCase().includes(searchTerm) ||
                   (sop.tags && sop.tags.some(tag => tag.toLowerCase().includes(searchTerm)));
        }
        
        return true;
    });
    
    if (filteredSops.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-folder-open"></i>
                <p>No documents found</p>
            </div>
        `;
        return;
    }
    
    // Render based on view
    if (currentView === 'grid') {
        renderGridView(container, filteredSops);
    } else {
        renderListView(container, filteredSops);
    }
}

// Render grid view
function renderGridView(container, documents) {
    container.className = 'documents-grid';
    
    container.innerHTML = documents.map(sop => {
        const type = MARKETING_CONFIG.SOP_TYPES.find(t => t.value === sop.type);
        const category = MARKETING_CONFIG.SOP_CATEGORIES.find(c => c.value === sop.category);
        
        return `
            <div class="document-card" onclick="showSopDetails('${sop.id}')">
                <div class="document-header">
                    <div class="document-icon">
                        <i class="fas ${getDocumentIcon(sop.type)}"></i>
                    </div>
                    <span class="document-type type-${sop.type}">${type?.label || sop.type}</span>
                </div>
                <h3 class="document-title">${sop.title.replace('SANDBOX TEST - ', '')}</h3>
                <p class="document-category">${category?.label || sop.category}</p>
                <div class="document-meta">
                    <span class="document-updated">
                        <i class="fas fa-clock"></i>
                        Updated ${formatDate(sop.updated_at || sop.created_at)}
                    </span>
                    <span class="document-version">v${sop.version}</span>
                </div>
            </div>
        `;
    }).join('');
}

// Render list view
function renderListView(container, documents) {
    container.className = 'documents-list';
    
    container.innerHTML = documents.map(sop => {
        const type = MARKETING_CONFIG.SOP_TYPES.find(t => t.value === sop.type);
        const category = MARKETING_CONFIG.SOP_CATEGORIES.find(c => c.value === sop.category);
        
        return `
            <div class="document-list-item" onclick="showSopDetails('${sop.id}')">
                <div class="document-list-content">
                    <div class="document-icon">
                        <i class="fas ${getDocumentIcon(sop.type)}"></i>
                    </div>
                    <div>
                        <div class="document-list-title">${sop.title.replace('SANDBOX TEST - ', '')}</div>
                        <div class="document-list-meta">
                            <span class="document-type type-${sop.type}">${type?.label || sop.type}</span>
                            <span>${category?.label || sop.category}</span>
                            <span>v${sop.version}</span>
                            <span>Updated ${formatDate(sop.updated_at || sop.created_at)}</span>
                        </div>
                    </div>
                </div>
                <button class="btn btn-sm" onclick="event.stopPropagation(); showSopDetails('${sop.id}')">
                    View
                </button>
            </div>
        `;
    }).join('');
}

// Set view
function setView(view) {
    currentView = view;
    
    // Update active button
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    renderDocuments();
}

// Show SOP details
function showSopDetails(sopId) {
    const sop = sops.find(s => s.id === sopId);
    if (!sop) return;
    
    selectedSop = sop;
    
    const type = MARKETING_CONFIG.SOP_TYPES.find(t => t.value === sop.type);
    const category = MARKETING_CONFIG.SOP_CATEGORIES.find(c => c.value === sop.category);
    
    document.getElementById('modalTitle').textContent = sop.title.replace('SANDBOX TEST - ', '');
    document.getElementById('sopType').innerHTML = `<span class="document-type type-${sop.type}">${type?.label || sop.type}</span>`;
    document.getElementById('sopCategory').textContent = category?.label || sop.category;
    document.getElementById('sopVersion').textContent = `v${sop.version}`;
    document.getElementById('sopReviewed').textContent = formatDate(sop.last_reviewed || sop.created_at);
    
    // Render content (convert markdown to HTML)
    document.getElementById('sopContent').innerHTML = renderMarkdown(sop.content);
    
    document.getElementById('sopModal').classList.add('active');
    
    // Apply permissions
    MarketingAuth.applyUIPermissions();
}

// Close SOP modal
function closeSopModal() {
    document.getElementById('sopModal').classList.remove('active');
    selectedSop = null;
}

// Download SOP
function downloadSop() {
    if (!selectedSop || !hasPermission('sops', 'download')) {
        alert('You do not have permission to download documents');
        return;
    }
    
    // Create blob and download
    const content = `${selectedSop.title}\n\n${selectedSop.content}`;
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedSop.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_v${selectedSop.version}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showNotification('Document downloaded');
}

// Helper functions
function getDocumentIcon(type) {
    const icons = {
        process: 'fa-cogs',
        template: 'fa-file-alt',
        guide: 'fa-book-open',
        policy: 'fa-shield-alt'
    };
    return icons[type] || 'fa-file';
}

function formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const days = Math.floor((now - date) / (1000 * 60 * 60 * 24));
    
    if (days === 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function renderMarkdown(content) {
    // Simple markdown to HTML conversion
    return content
        .replace(/^# (.*$)/gim, '<h1>$1</h1>')
        .replace(/^## (.*$)/gim, '<h2>$1</h2>')
        .replace(/^### (.*$)/gim, '<h3>$1</h3>')
        .replace(/\*\*(.*)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.*)\*/g, '<em>$1</em>')
        .replace(/\[([^\]]+)\]\(([^\)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" rel="noopener noreferrer" rel="noopener noreferrer">$1</a>')
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/^- (.+)$/gim, '<li>$1</li>')
        .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
        .replace(/\n/g, '<br>');
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--accent-green);
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 4px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// Add custom styles
const style = document.createElement('style');
style.textContent = `
    .btn-sm {
        padding: 0.25rem 0.75rem;
        font-size: 0.875rem;
    }
`;
document.head.appendChild(style);