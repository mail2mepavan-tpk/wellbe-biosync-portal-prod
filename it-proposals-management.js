/**
 * IT Proposals Management System
 * For Management and Administrative roles to review IT code change proposals
 */

class ITProposalsManagement {
    constructor() {
        this.proposals = [];
        this.filteredProposals = [];
        this.currentUser = null;
        this.auditLogger = new EnhancedAuditLogger();
        this.auth = new AuthSystem5Tier();
        this.init();
    }

    async init() {
        // Initialize audit logger
        await this.auditLogger.init();

        // Check authentication
        const isValid = await this.auth.validateSession();
        if (!isValid) {
            window.location.href = 'secure-login.html';
            return;
        }

        // Get current user
        this.currentUser = JSON.parse(sessionStorage.getItem('currentUser'));

        // Check permissions
        if (!this.hasPermission()) {
            await this.auditLogger.log('unauthorized_access', {
                page: 'it-proposals-management',
                user_role: this.currentUser.role
            });
            alert('You do not have permission to access this page');
            window.location.href = 'staff-portal.html';
            return;
        }

        // Log access
        await this.auditLogger.log('page_access', {
            page: 'it-proposals-management',
            authorized: true
        });

        // Load proposals
        await this.loadProposals();

        // Setup event listeners
        this.setupEventListeners();

        // Update UI
        this.updateStats();
        this.populateFilters();
        this.displayProposals();
    }

    hasPermission() {
        // Only Management and Administrative can access
        return ['management', 'administrative'].includes(this.currentUser.role);
    }

    async loadProposals() {
        // Load from localStorage (in production, this would be from Supabase)
        const proposalsData = localStorage.getItem('itProposals');
        this.proposals = proposalsData ? JSON.parse(proposalsData) : [];
        this.filteredProposals = [...this.proposals];

        // Sort by date, newest first
        this.filteredProposals.sort((a, b) => 
            new Date(b.timestamp) - new Date(a.timestamp)
        );
    }

    setupEventListeners() {
        // Filter listeners
        document.getElementById('statusFilter').addEventListener('change', () => this.applyFilters());
        document.getElementById('userFilter').addEventListener('change', () => this.applyFilters());
        document.getElementById('startDate').addEventListener('change', () => this.applyFilters());
        document.getElementById('endDate').addEventListener('change', () => this.applyFilters());

        // Modal close on outside click
        window.onclick = (event) => {
            if (event.target === document.getElementById('detailsModal')) {
                this.closeModal();
            }
        };
    }

    updateStats() {
        const stats = {
            pending: 0,
            approved: 0,
            rejected: 0,
            implemented: 0
        };

        this.proposals.forEach(proposal => {
            if (stats[proposal.status] !== undefined) {
                stats[proposal.status]++;
            }
        });

        document.getElementById('pendingCount').textContent = stats.pending;
        document.getElementById('approvedCount').textContent = stats.approved;
        document.getElementById('rejectedCount').textContent = stats.rejected;
        document.getElementById('implementedCount').textContent = stats.implemented;
    }

    populateFilters() {
        // Get unique users
        const users = [...new Set(this.proposals.map(p => p.submittedBy))];
        const userFilter = document.getElementById('userFilter');
        
        users.forEach(user => {
            const option = document.createElement('option');
            option.value = user;
            option.textContent = user;
            userFilter.appendChild(option);
        });
    }

    applyFilters() {
        const status = document.getElementById('statusFilter').value;
        const user = document.getElementById('userFilter').value;
        const startDate = document.getElementById('startDate').value;
        const endDate = document.getElementById('endDate').value;

        this.filteredProposals = this.proposals.filter(proposal => {
            // Status filter
            if (status && proposal.status !== status) return false;

            // User filter
            if (user && proposal.submittedBy !== user) return false;

            // Date range filter
            const proposalDate = new Date(proposal.timestamp).toISOString().split('T')[0];
            if (startDate && proposalDate < startDate) return false;
            if (endDate && proposalDate > endDate) return false;

            return true;
        });

        this.displayProposals();
    }

    displayProposals() {
        const container = document.getElementById('proposalsList');
        const emptyState = document.getElementById('emptyState');

        if (this.filteredProposals.length === 0) {
            container.innerHTML = '';
            emptyState.style.display = 'block';
            return;
        }

        emptyState.style.display = 'none';
        container.innerHTML = this.filteredProposals.map(proposal => 
            this.createProposalCard(proposal)
        ).join('');
    }

    createProposalCard(proposal) {
        const date = new Date(proposal.timestamp);
        const dateStr = date.toLocaleDateString();
        const timeStr = date.toLocaleTimeString();

        return `
            <div class="proposal-card ${proposal.status}">
                <div class="proposal-header">
                    <div>
                        <h3 class="proposal-title">${this.escapeHtml(proposal.file)}</h3>
                        <div class="proposal-meta">
                            <span><i class="fas fa-user"></i> ${proposal.submittedBy}</span>
                            <span><i class="fas fa-calendar"></i> ${dateStr}</span>
                            <span><i class="fas fa-clock"></i> ${timeStr}</span>
                        </div>
                    </div>
                    <span class="proposal-status status-${proposal.status}">${proposal.status}</span>
                </div>

                <div class="proposal-content">
                    <div class="proposal-reason">
                        <strong>Reason for change:</strong><br>
                        ${this.escapeHtml(proposal.reason)}
                    </div>

                    ${proposal.currentCode ? `
                        <details>
                            <summary style="cursor: pointer; margin-bottom: 10px;">
                                <strong>View Code Changes</strong>
                            </summary>
                            <div class="code-changes">
                                <div style="color: #ef4444;">- ${this.escapeHtml(this.truncateCode(proposal.currentCode))}</div>
                                <div style="color: #10b981;">+ ${this.escapeHtml(this.truncateCode(proposal.newCode))}</div>
                            </div>
                        </details>
                    ` : ''}
                </div>

                ${proposal.managementNotes ? `
                    <div class="management-notes">
                        <strong>Management Notes:</strong><br>
                        ${this.escapeHtml(proposal.managementNotes)}
                    </div>
                ` : ''}

                ${this.createActionButtons(proposal)}
            </div>
        `;
    }

    createActionButtons(proposal) {
        const isManagement = this.currentUser.role === 'management';
        const isAdmin = this.currentUser.role === 'administrative';

        let buttons = `
            <div class="proposal-actions">
                <button class="btn btn-view" onclick="proposalsManager.viewDetails('${proposal.id}')">
                    <i class="fas fa-eye"></i> View Details
                </button>
        `;

        if (proposal.status === 'pending') {
            if (isAdmin || isManagement) {
                buttons += `
                    <button class="btn btn-approve" onclick="proposalsManager.approveProposal('${proposal.id}')">
                        <i class="fas fa-check"></i> Approve
                    </button>
                    <button class="btn btn-reject" onclick="proposalsManager.rejectProposal('${proposal.id}')">
                        <i class="fas fa-times"></i> Reject
                    </button>
                `;
            }
        } else if (proposal.status === 'approved' && isAdmin) {
            buttons += `
                <button class="btn btn-implemented" onclick="proposalsManager.markImplemented('${proposal.id}')">
                    <i class="fas fa-rocket"></i> Mark as Implemented
                </button>
            `;
        }

        if (isAdmin) {
            buttons += `
                <button class="btn btn-delete" onclick="proposalsManager.deleteProposal('${proposal.id}')">
                    <i class="fas fa-trash"></i> Delete
                </button>
            `;
        }

        buttons += '</div>';
        return buttons;
    }

    async approveProposal(id) {
        const proposal = this.proposals.find(p => p.id === id);
        if (!proposal) return;

        const notes = prompt('Add approval notes (optional):');
        
        proposal.status = 'approved';
        proposal.approvedBy = this.currentUser.username;
        proposal.approvedAt = new Date().toISOString();
        if (notes) {
            proposal.managementNotes = notes;
        }

        await this.saveProposals();
        
        // Log the action
        await this.auditLogger.log('proposal_approved', {
            proposal_id: id,
            file: proposal.file,
            approved_by: this.currentUser.username,
            notes: notes
        });

        this.showNotification('Proposal approved successfully', 'success');
        this.updateStats();
        this.displayProposals();
    }

    async rejectProposal(id) {
        const proposal = this.proposals.find(p => p.id === id);
        if (!proposal) return;

        const reason = prompt('Please provide a reason for rejection:');
        if (!reason) {
            alert('Rejection reason is required');
            return;
        }

        proposal.status = 'rejected';
        proposal.rejectedBy = this.currentUser.username;
        proposal.rejectedAt = new Date().toISOString();
        proposal.managementNotes = reason;

        await this.saveProposals();

        // Log the action
        await this.auditLogger.log('proposal_rejected', {
            proposal_id: id,
            file: proposal.file,
            rejected_by: this.currentUser.username,
            reason: reason
        });

        this.showNotification('Proposal rejected', 'error');
        this.updateStats();
        this.displayProposals();
    }

    async markImplemented(id) {
        const proposal = this.proposals.find(p => p.id === id);
        if (!proposal) return;

        if (confirm('Mark this proposal as implemented?')) {
            proposal.status = 'implemented';
            proposal.implementedBy = this.currentUser.username;
            proposal.implementedAt = new Date().toISOString();

            await this.saveProposals();

            // Log the action
            await this.auditLogger.log('proposal_implemented', {
                proposal_id: id,
                file: proposal.file,
                implemented_by: this.currentUser.username
            });

            this.showNotification('Proposal marked as implemented', 'success');
            this.updateStats();
            this.displayProposals();
        }
    }

    async deleteProposal(id) {
        if (!confirm('Are you sure you want to delete this proposal? This action cannot be undone.')) {
            return;
        }

        const proposal = this.proposals.find(p => p.id === id);
        if (!proposal) return;

        // Log before deletion
        await this.auditLogger.log('proposal_deleted', {
            proposal_id: id,
            file: proposal.file,
            deleted_by: this.currentUser.username,
            proposal_status: proposal.status
        });

        // Remove from array
        this.proposals = this.proposals.filter(p => p.id !== id);
        await this.saveProposals();

        this.showNotification('Proposal deleted', 'info');
        this.updateStats();
        this.applyFilters(); // Reapply filters
    }

    viewDetails(id) {
        const proposal = this.proposals.find(p => p.id === id);
        if (!proposal) return;

        const modal = document.getElementById('detailsModal');
        const content = document.getElementById('modalContent');

        content.innerHTML = `
            <div class="proposal-details">
                <h3>${this.escapeHtml(proposal.file)}</h3>
                <div class="proposal-meta">
                    <p><strong>Submitted by:</strong> ${proposal.submittedBy}</p>
                    <p><strong>Date:</strong> ${new Date(proposal.timestamp).toLocaleString()}</p>
                    <p><strong>Status:</strong> <span class="proposal-status status-${proposal.status}">${proposal.status}</span></p>
                    ${proposal.approvedBy ? `<p><strong>Approved by:</strong> ${proposal.approvedBy} on ${new Date(proposal.approvedAt).toLocaleString()}</p>` : ''}
                    ${proposal.rejectedBy ? `<p><strong>Rejected by:</strong> ${proposal.rejectedBy} on ${new Date(proposal.rejectedAt).toLocaleString()}</p>` : ''}
                    ${proposal.implementedBy ? `<p><strong>Implemented by:</strong> ${proposal.implementedBy} on ${new Date(proposal.implementedAt).toLocaleString()}</p>` : ''}
                </div>

                <div class="proposal-reason">
                    <h4>Reason for Change:</h4>
                    <p>${this.escapeHtml(proposal.reason)}</p>
                </div>

                ${proposal.managementNotes ? `
                    <div class="management-notes">
                        <h4>Management Notes:</h4>
                        <p>${this.escapeHtml(proposal.managementNotes)}</p>
                    </div>
                ` : ''}

                ${proposal.currentCode ? `
                    <div class="diff-view">
                        <div class="diff-side">
                            <h4>Current Code</h4>
                            <div class="diff-content">${this.escapeHtml(proposal.currentCode)}</div>
                        </div>
                        <div class="diff-side">
                            <h4>Proposed Code</h4>
                            <div class="diff-content">${this.escapeHtml(proposal.newCode)}</div>
                        </div>
                    </div>
                ` : ''}
            </div>
        `;

        modal.style.display = 'block';

        // Log view action
        this.auditLogger.log('proposal_viewed', {
            proposal_id: id,
            file: proposal.file
        });
    }

    closeModal() {
        document.getElementById('detailsModal').style.display = 'none';
    }

    async saveProposals() {
        localStorage.setItem('itProposals', JSON.stringify(this.proposals));
        
        // In production, also save to Supabase
        if (window.supabase) {
            try {
                await window.supabase
                    .from('it_proposals')
                    .upsert(this.proposals);
            } catch (error) {
                console.error('Failed to save to Supabase:', error);
            }
        }
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'times-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;
        
        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
            color: white;
            border-radius: 8px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            display: flex;
            align-items: center;
            gap: 10px;
            z-index: 1000;
            animation: slideIn 0.3s ease-out;
        `;

        document.body.appendChild(notification);

        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease-out';
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    truncateCode(code, maxLength = 100) {
        if (code.length <= maxLength) return code;
        return code.substring(0, maxLength) + '...';
    }

    escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return String(text).replace(/[&<>"']/g, m => map[m]);
    }
}

// Add animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }

    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Initialize on page load
let proposalsManager;
document.addEventListener('DOMContentLoaded', () => {
    proposalsManager = new ITProposalsManagement();
});

// Global functions for onclick handlers
window.proposalsManager = {
    viewDetails: (id) => proposalsManager.viewDetails(id),
    approveProposal: (id) => proposalsManager.approveProposal(id),
    rejectProposal: (id) => proposalsManager.rejectProposal(id),
    markImplemented: (id) => proposalsManager.markImplemented(id),
    deleteProposal: (id) => proposalsManager.deleteProposal(id),
    closeModal: () => proposalsManager.closeModal(),
    applyFilters: () => proposalsManager.applyFilters()
};