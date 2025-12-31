/**
 * IT Code Viewer - Read-only code viewing with proposal system
 * Part of Be Well 5-tier permission system
 */

class ITCodeViewer {
    constructor() {
        this.currentFile = null;
        this.currentContent = null;
        this.allowedFiles = [
            // Core files
            { path: 'index.html', name: 'Homepage', type: 'html' },
            { path: 'styles.css', name: 'Main Styles', type: 'css' },
            { path: 'main.js', name: 'Main Script', type: 'javascript' },
            
            // Authentication files (excluding sensitive ones)
            { path: 'secure-login.html', name: 'Staff Login', type: 'html' },
            { path: 'staff-portal.html', name: 'Staff Portal', type: 'html' },
            
            // Patient management
            { path: 'patient-checkin.html', name: 'Patient Check-in', type: 'html' },
            { path: 'front-desk-dashboard.html', name: 'Front Desk Dashboard', type: 'html' },
            
            // Accounting (view structure only)
            { path: 'accounting/export-review.html', name: 'Accounting Export', type: 'html' },
            { path: 'accounting/daily-report.html', name: 'Daily Report', type: 'html' },
            
            // Inventory
            { path: 'inventory-management.html', name: 'Inventory Management', type: 'html' },
            { path: 'simple-inventory.html', name: 'Simple Inventory', type: 'html' },
            
            // Knowledge base
            { path: 'staff-knowledge-base.html', name: 'Knowledge Base', type: 'html' },
            { path: 'checklist-hub.html', name: 'Checklist Hub', type: 'html' }
        ];
        
        this.proposalData = null;
        this.isSubmitting = false;
        this.authSystem = null;
    }
    
    async init() {
        // Check authentication
        this.authSystem = window.AuthSystem5Tier ? new AuthSystem5Tier() : new AuthSystem();
        
        const isValid = await this.authSystem.validateSession();
        if (!isValid) {
            window.location.href = 'secure-login.html';
            return;
        }
        
        const currentUser = this.authSystem.getCurrentUser();
        
        // Check if user has IT access
        if (window.featureFlags && window.featureFlags.isEnabled('USE_5TIER_PERMISSIONS', currentUser.username)) {
            // 5-tier system - check IT role
            if (currentUser.role !== 'it' && currentUser.role !== 'administrative') {
                alert('Access denied. IT or Administrative role required.');
                window.location.href = 'staff-portal.html';
                return;
            }
            
            // Additional IT security check
            if (currentUser.role === 'it') {
                const hasAccess = await this.authSystem.validateITAccess({ action: 'view_code' });
                if (!hasAccess) {
                    alert('IT access validation failed.');
                    window.location.href = 'staff-portal.html';
                    return;
                }
            }
        } else {
            // Legacy system - only management allowed
            if (currentUser.role !== 'management') {
                alert('Access denied. Management role required.');
                window.location.href = 'staff-portal.html';
                return;
            }
        }
        
        // Display user info
        document.querySelector('.username').textContent = currentUser.fullName || currentUser.username;
        if (currentUser.role !== 'it') {
            document.querySelector('.role-badge').textContent = currentUser.role.toUpperCase();
        }
        
        // Initialize UI
        this.renderFileList();
        this.attachEventListeners();
        
        // Log access
        this.authSystem.logAuthEvent('it_code_viewer_accessed', {
            user: currentUser.username,
            timestamp: new Date().toISOString()
        });
    }
    
    renderFileList() {
        const fileList = document.getElementById('fileList');
        fileList.innerHTML = '';
        
        this.allowedFiles.forEach(file => {
            const item = document.createElement('div');
            item.className = 'file-item';
            item.onclick = () => this.loadFile(file);
            
            // Add icon based on file type
            const icon = this.getFileIcon(file.type);
            item.innerHTML = `
                <span class="file-icon">${icon}</span>
                <span>${file.name}</span>
            `;
            
            fileList.appendChild(item);
        });
    }
    
    getFileIcon(type) {
        const icons = {
            'html': '📄',
            'css': '🎨',
            'javascript': '⚡'
        };
        return icons[type] || '📄';
    }
    
    async loadFile(file) {
        try {
            // Update active state
            document.querySelectorAll('.file-item').forEach(item => {
                item.classList.remove('active');
            });
            event.currentTarget.classList.add('active');
            
            // Show loading state
            const codeContent = document.getElementById('codeContent');
            codeContent.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-spinner fa-spin"></i>
                    <h3>Loading ${file.name}...</h3>
                </div>
            `;
            
            // Check if file is allowed
            const currentUser = this.authSystem.getCurrentUser();
            if (currentUser.role === 'it') {
                const hasAccess = await this.authSystem.validateITAccess({ 
                    action: 'view_code',
                    file: file.path
                });
                if (!hasAccess) {
                    throw new Error('Access denied to this file');
                }
            }
            
            // Fetch file content
            const response = await fetch(file.path);
            if (!response.ok) {
                throw new Error('Failed to load file');
            }
            
            const content = await response.text();
            this.currentFile = file;
            this.currentContent = content;
            
            // Display content
            this.displayCode(content, file);
            
            // Log file access
            this.authSystem.logAuthEvent('it_file_viewed', {
                file: file.path,
                timestamp: new Date().toISOString()
            });
            
        } catch (error) {
            console.error('Error loading file:', error);
            document.getElementById('codeContent').innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-exclamation-triangle" style="color: #f56565;"></i>
                    <h3>Error</h3>
                    <p>${error.message}</p>
                </div>
            `;
        }
    }
    
    displayCode(content, file) {
        const codeContent = document.getElementById('codeContent');
        codeContent.innerHTML = `
            <div class="code-header">
                <span class="file-path">${file.path}</span>
                <div>
                    <span style="color: #718096; font-size: 0.85rem;">
                        ${content.split('\n').length} lines
                    </span>
                </div>
            </div>
            <div class="code-display" id="codeDisplay"></div>
        `;
        
        const codeDisplay = document.getElementById('codeDisplay');
        const lines = content.split('\n');
        
        lines.forEach((line, index) => {
            const lineDiv = document.createElement('div');
            lineDiv.className = 'code-line';
            
            const lineNumber = document.createElement('span');
            lineNumber.className = 'line-number';
            lineNumber.textContent = index + 1;
            
            const lineContent = document.createElement('span');
            lineContent.className = 'line-content';
            
            // Apply syntax highlighting
            const highlighted = this.highlightSyntax(line, file.type);
            lineContent.innerHTML = highlighted;
            
            const proposeBtn = document.createElement('button');
            proposeBtn.className = 'propose-btn';
            proposeBtn.textContent = 'Propose Change';
            proposeBtn.onclick = () => this.openProposalModal(index + 1, line);
            
            lineDiv.appendChild(lineNumber);
            lineDiv.appendChild(lineContent);
            lineDiv.appendChild(proposeBtn);
            
            codeDisplay.appendChild(lineDiv);
        });
    }
    
    highlightSyntax(code, fileType) {
        // Basic syntax highlighting
        let highlighted = this.escapeHtml(code);
        
        if (fileType === 'javascript') {
            // Keywords
            highlighted = highlighted.replace(
                /\b(const|let|var|function|return|if|else|for|while|class|new|this|async|await)\b/g,
                '<span style="color: #569cd6;">$1</span>'
            );
            // Strings
            highlighted = highlighted.replace(
                /(["'])(?:(?=(\\?))\2.)*?\1/g,
                '<span style="color: #ce9178;">$&</span>'
            );
            // Comments
            highlighted = highlighted.replace(
                /(\/\/.*$)/gm,
                '<span style="color: #6a9955;">$1</span>'
            );
        } else if (fileType === 'html') {
            // Tags
            highlighted = highlighted.replace(
                /(&lt;\/?[a-zA-Z][^&]*?&gt;)/g,
                '<span style="color: #569cd6;">$1</span>'
            );
            // Attributes
            highlighted = highlighted.replace(
                /([a-zA-Z-]+)=/g,
                '<span style="color: #9cdcfe;">$1</span>='
            );
        } else if (fileType === 'css') {
            // Selectors
            highlighted = highlighted.replace(
                /([.#]?[a-zA-Z0-9-_]+)\s*{/g,
                '<span style="color: #d7ba7d;">$1</span> {'
            );
            // Properties
            highlighted = highlighted.replace(
                /([a-zA-Z-]+):/g,
                '<span style="color: #9cdcfe;">$1</span>:'
            );
        }
        
        return highlighted;
    }
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    openProposalModal(lineNumber, currentCode) {
        this.proposalData = {
            file: this.currentFile.path,
            lineNumber: lineNumber,
            currentCode: currentCode
        };
        
        document.getElementById('lineNumber').textContent = lineNumber;
        document.getElementById('currentCodeBlock').textContent = currentCode;
        document.getElementById('proposedCode').value = currentCode;
        document.getElementById('proposalReason').value = '';
        
        document.getElementById('proposalModal').classList.add('active');
    }
    
    closeProposalModal() {
        document.getElementById('proposalModal').classList.remove('active');
        this.proposalData = null;
    }
    
    async submitProposal(event) {
        event.preventDefault();
        
        // Prevent double submission
        if (this.isSubmitting) return;
        this.isSubmitting = true;
        
        const proposedCode = document.getElementById('proposedCode').value;
        const reason = document.getElementById('proposalReason').value;
        
        if (!this.proposalData) {
            this.isSubmitting = false;
            return;
        }
        
        try {
            // Check IT access for creating proposals
            const currentUser = this.authSystem.getCurrentUser();
            if (currentUser.role === 'it') {
                const hasAccess = await this.authSystem.validateITAccess({ 
                    action: 'create_proposal'
                });
                if (!hasAccess) {
                    alert('Daily proposal limit exceeded or access denied.');
                    return;
                }
            }
            
            // Create proposal object
            const proposal = {
                id: this.generateId(),
                file: this.proposalData.file,
                lineNumber: this.proposalData.lineNumber,
                currentCode: this.proposalData.currentCode,
                proposedCode: proposedCode,
                reason: reason,
                status: 'pending',
                submittedBy: currentUser.username,
                submittedByName: currentUser.fullName || currentUser.username,
                submittedAt: new Date().toISOString()
            };
            
            // Save to localStorage
            const proposals = JSON.parse(localStorage.getItem('itProposals') || '[]');
            proposals.push(proposal);
            localStorage.setItem('itProposals', JSON.stringify(proposals));
            
            // Log proposal submission
            this.authSystem.logAuthEvent('it_proposal_submitted', {
                proposalId: proposal.id,
                file: proposal.file,
                lineNumber: proposal.lineNumber
            });
            
            // Show success message
            alert('Proposal submitted successfully! Management will review it soon.');
            
            // Close modal
            this.closeProposalModal();
            
        } catch (error) {
            console.error('Error submitting proposal:', error);
            alert('Failed to submit proposal. Please try again.');
        } finally {
            this.isSubmitting = false;
        }
    }
    
    attachEventListeners() {
        // Proposal form submission
        const form = document.getElementById('proposalForm');
        form.addEventListener('submit', (e) => this.submitProposal(e));
        
        // Close modal on outside click
        document.getElementById('proposalModal').addEventListener('click', (e) => {
            if (e.target.id === 'proposalModal') {
                this.closeProposalModal();
            }
        });
    }
    
    generateId() {
        return `proposal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
}

// Global functions for onclick handlers
function logout() {
    const authSystem = window.AuthSystem5Tier ? new AuthSystem5Tier() : new AuthSystem();
    authSystem.logout();
    window.location.href = 'secure-login.html';
}

function closeProposalModal() {
    document.getElementById('proposalModal').classList.remove('active');
}

// Make class available globally
window.ITCodeViewer = ITCodeViewer;