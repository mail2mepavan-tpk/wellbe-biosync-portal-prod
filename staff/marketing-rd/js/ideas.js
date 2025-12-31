// Ideas & Innovation Board JavaScript
// Version: 1.0.0

let ideas = [];
let selectedIdea = null;
let draggedElement = null;
let notes = [];

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', function() {
    initializeSandboxBanner();
    loadIdeas();
    loadNotes();
    renderBoard();
    updateStats();
    setupEventListeners();
    
    // Check for hash navigation
    if (window.location.hash === '#new') {
        openSubmitIdea();
    }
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

// Load ideas from localStorage
function loadIdeas() {
    const storedIdeas = localStorage.getItem('marketing_sandbox_ideas');
    if (storedIdeas) {
        ideas = JSON.parse(storedIdeas);
    }
}

// Save ideas to localStorage
function saveIdeas() {
    localStorage.setItem('marketing_sandbox_ideas', JSON.stringify(ideas));
}

// Load notes from localStorage
function loadNotes() {
    const storedNotes = localStorage.getItem('marketing_sandbox_notes');
    if (storedNotes) {
        notes = JSON.parse(storedNotes);
    }
}

// Save notes to localStorage
function saveNotes() {
    localStorage.setItem('marketing_sandbox_notes', JSON.stringify(notes));
}

// Setup event listeners
function setupEventListeners() {
    // Category filter
    document.getElementById('categoryFilter').addEventListener('change', renderBoard);
}

// Render kanban board
function renderBoard() {
    const board = document.getElementById('kanbanBoard');
    const categoryFilter = document.getElementById('categoryFilter').value;
    
    // Define columns with permissions
    const columns = [
        { status: 'new', title: 'New Ideas', icon: 'fa-lightbulb', permission: 'all' },
        { status: 'review', title: 'Under Review', icon: 'fa-search', permission: 'all' },
        { status: 'testing', title: 'Testing', icon: 'fa-flask', permission: 'all' },
        { status: 'implemented', title: 'Ready for Implementation', icon: 'fa-rocket', permission: 'all' },
        { status: 'rejected', title: 'Rejected', icon: 'fa-times-circle', permission: 'all' }
    ];
    
    board.innerHTML = columns.map(column => {
        // Check column permissions
        const user = getCurrentUser();
        const hasAccess = column.permission === 'all' || 
                         (column.permission && column.permission.split(',').includes(user.role));
        
        // Skip column if user doesn't have access
        if (!hasAccess) {
            return '';
        }
        
        const columnIdeas = ideas.filter(idea => {
            const matchesStatus = idea.status === column.status;
            const matchesCategory = categoryFilter === 'all' || idea.category === categoryFilter;
            return matchesStatus && matchesCategory;
        });
        
        return `
            <div class="kanban-column status-${column.status}">
                <div class="column-header">
                    <div class="column-title">
                        <div class="column-icon">
                            <i class="fas ${column.icon}"></i>
                        </div>
                        ${column.title}
                    </div>
                    <span class="column-count">${columnIdeas.length}</span>
                </div>
                <div class="ideas-container" 
                     data-status="${column.status}"
                     ondrop="drop(event, '${column.status}')"
                     ondragover="allowDrop(event)"
                     ondragleave="dragLeave(event)">
                    ${columnIdeas.length === 0 ? 
                        `<div class="empty-column">
                            <i class="fas fa-inbox"></i>
                            <p>No ideas yet</p>
                        </div>` :
                        columnIdeas.map(idea => renderIdeaCard(idea)).join('')
                    }
                </div>
            </div>
        `;
    }).join('');
    
    // Apply permissions
    MarketingAuth.applyUIPermissions();
}

// Render idea card
function renderIdeaCard(idea) {
    const user = getCurrentUser();
    const hasVoted = idea.voted_by && idea.voted_by.includes(user.email);
    const canDrag = true; // Enable drag for all users
    
    // Build action buttons based on status
    let actionButtons = '';
    
    switch(idea.status) {
        case 'new':
            // No buttons needed for new ideas - just drag to review
            break;
            
        case 'review':
            // Show comments if any
            if (idea.review_comment) {
                actionButtons = `
                    <div class="review-comment">
                        <i class="fas fa-comment"></i> ${idea.review_comment}
                    </div>
                `;
            }
            break;
            
        case 'testing':
            actionButtons = `
                <div class="idea-actions">
                    <button class="btn btn-sm btn-success" onclick="markAsReady(event, '${idea.id}')">
                        <i class="fas fa-check"></i> Ready
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="markAsRejected(event, '${idea.id}')">
                        <i class="fas fa-times"></i> Reject
                    </button>
                </div>
            `;
            break;
            
        case 'implemented':
            actionButtons = `
                <div class="idea-status-badge implemented">
                    <i class="fas fa-rocket"></i> Implemented
                </div>
            `;
            break;
            
        case 'rejected':
            actionButtons = `
                <div class="idea-status-badge rejected">
                    <i class="fas fa-times-circle"></i> Rejected
                </div>
            `;
            break;
    }
    
    return `
        <div class="idea-card" 
             data-id="${idea.id}"
             ${canDrag ? 'draggable="true"' : ''}
             ondragstart="dragStart(event)"
             ondragend="dragEnd(event)">
            ${canDrag ? '<div class="drag-handle"></div>' : ''}
            <div class="idea-header" onclick="showIdeaDetails('${idea.id}')">
                <div class="idea-title">${idea.title.replace('SANDBOX TEST - ', '')}</div>
                <span class="idea-priority priority-${idea.priority}">${idea.priority}</span>
            </div>
            <div class="idea-description" onclick="showIdeaDetails('${idea.id}')">${idea.description}</div>
            <div class="idea-meta">
                <div class="idea-author">
                    <i class="fas fa-user"></i>
                    ${idea.submitted_by.split('@')[0]}
                </div>
                ${(idea.status === 'rejected' || idea.status === 'implemented') ? 
                    `<div class="idea-delete" onclick="quickDelete(event, '${idea.id}')" title="Delete idea">
                        <i class="fas fa-trash"></i>
                    </div>` :
                    `<div class="idea-votes ${hasVoted ? 'voted' : ''}" 
                         onclick="quickVote(event, '${idea.id}')"
                         title="${hasVoted ? 'You voted' : 'Click to vote'}">
                        <i class="fas fa-thumbs-up"></i>
                        <span>${idea.votes || 0}</span>
                    </div>`
                }
            </div>
            ${idea.tags && idea.tags.length > 0 ? 
                `<div class="idea-tags">
                    ${idea.tags.slice(0, 3).map(tag => 
                        `<span class="tag">${tag}</span>`
                    ).join('')}
                </div>` : ''
            }
            ${actionButtons}
        </div>
    `;
}

// Update statistics
function updateStats() {
    document.getElementById('totalIdeas').textContent = ideas.length;
    document.getElementById('inReview').textContent = ideas.filter(i => i.status === 'review').length;
    document.getElementById('approved').textContent = ideas.filter(i => i.status === 'testing' && i.approval_status === 'approved').length;
    document.getElementById('implemented').textContent = ideas.filter(i => i.status === 'implemented').length;
}

// Drag and drop functions
function allowDrop(ev) {
    ev.preventDefault();
    ev.currentTarget.classList.add('drag-over');
}

function dragLeave(ev) {
    ev.currentTarget.classList.remove('drag-over');
}

function dragStart(ev) {
    draggedElement = ev.target;
    ev.target.classList.add('dragging');
    ev.dataTransfer.effectAllowed = 'move';
    ev.dataTransfer.setData('text/html', ev.target.innerHTML);
}

function dragEnd(ev) {
    ev.target.classList.remove('dragging');
    document.querySelectorAll('.ideas-container').forEach(container => {
        container.classList.remove('drag-over');
    });
}

function drop(ev, newStatus) {
    ev.preventDefault();
    ev.currentTarget.classList.remove('drag-over');
    
    if (!draggedElement) return;
    
    const ideaId = draggedElement.dataset.id;
    const idea = ideas.find(i => i.id === ideaId);
    
    if (idea && idea.status !== newStatus) {
        // If moving to review, prompt for comment
        if (newStatus === 'review' && idea.status === 'new') {
            const comment = prompt('Add a comment for the review (optional):');
            if (comment) {
                idea.review_comment = comment;
            }
        }
        
        idea.status = newStatus;
        idea.updated_at = new Date().toISOString();
        saveIdeas();
        renderBoard();
        updateStats();
        showNotification(`Idea moved to ${newStatus.replace('_', ' ')}`);
    }
}

// Open submit idea modal
function openSubmitIdea() {
    if (!hasPermission('ideas', 'create')) {
        alert('You do not have permission to submit ideas');
        return;
    }
    
    selectedIdea = null;
    document.getElementById('modalTitle').textContent = 'Submit New Idea';
    document.getElementById('ideaForm').reset();
    
    // Reset submit button text
    const submitBtn = document.querySelector('#ideaModal .btn-primary');
    if (submitBtn) {
        submitBtn.textContent = 'Submit Idea';
    }
    
    document.getElementById('ideaModal').classList.add('active');
}

// Close idea modal
function closeIdeaModal() {
    document.getElementById('ideaModal').classList.remove('active');
    selectedIdea = null;
}

// Save idea
function saveIdea() {
    const form = document.getElementById('ideaForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const user = getCurrentUser();
    const isEditing = !!selectedIdea;
    
    const ideaData = {
        id: selectedIdea?.id || 'idea-' + Date.now(),
        title: document.getElementById('ideaTitle').value,
        description: document.getElementById('ideaDescription').value,
        category: document.getElementById('ideaCategory').value,
        priority: document.getElementById('ideaPriority').value,
        status: selectedIdea?.status || 'new',
        impact_score: parseInt(document.getElementById('impactScore').value) || 0,
        effort_score: parseInt(document.getElementById('effortScore').value) || 0,
        tags: document.getElementById('ideaTags').value
            .split(',')
            .map(tag => tag.trim())
            .filter(tag => tag),
        submitted_by: selectedIdea?.submitted_by || user.email,
        votes: selectedIdea?.votes || 0,
        voted_by: selectedIdea?.voted_by || [],
        created_at: selectedIdea?.created_at || new Date().toISOString(),
        updated_at: new Date().toISOString()
    };
    
    if (MARKETING_CONFIG.SANDBOX_MODE && !selectedIdea) {
        ideaData.title = 'SANDBOX TEST - ' + ideaData.title;
        ideaData.description = 'TEST DATA - ' + ideaData.description;
    }
    
    if (selectedIdea) {
        // Update existing idea
        const index = ideas.findIndex(i => i.id === selectedIdea.id);
        if (index !== -1) {
            ideas[index] = { ...ideas[index], ...ideaData };
        }
    } else {
        // Create new idea
        ideas.push(ideaData);
    }
    
    saveIdeas();
    renderBoard();
    updateStats();
    closeIdeaModal();
    showNotification(isEditing ? 'Idea updated successfully' : 'Idea submitted successfully');
}

// Show idea details
function showIdeaDetails(ideaId) {
    const idea = ideas.find(i => i.id === ideaId);
    if (!idea) return;
    
    selectedIdea = idea;
    const user = getCurrentUser();
    const hasVoted = idea.voted_by && idea.voted_by.includes(user.email);
    
    const category = MARKETING_CONFIG.IDEA_CATEGORIES.find(c => c.value === idea.category);
    const status = MARKETING_CONFIG.IDEA_STATUSES.find(s => s.value === idea.status);
    
    const content = `
        <div class="idea-details">
            <div class="detail-section">
                <div class="detail-grid">
                    <div class="detail-item">
                        <span class="detail-label">Category</span>
                        <span class="detail-value">${category?.label || idea.category}</span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Status</span>
                        <span class="detail-value">
                            <span class="status-badge status-${idea.status}">
                                ${status?.label || idea.status}
                            </span>
                        </span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Priority</span>
                        <span class="detail-value">
                            <span class="idea-priority priority-${idea.priority}">
                                ${idea.priority}
                            </span>
                        </span>
                    </div>
                    <div class="detail-item">
                        <span class="detail-label">Submitted by</span>
                        <span class="detail-value">${idea.submitted_by}</span>
                    </div>
                </div>
                
                ${(idea.impact_score || idea.effort_score) && hasRole(['management', 'admin']) ? `
                    <div class="scores-grid">
                        <div class="score-item">
                            <div class="score-value">${idea.impact_score || '-'}</div>
                            <div class="score-label">Impact Score</div>
                        </div>
                        <div class="score-item">
                            <div class="score-value">${idea.effort_score || '-'}</div>
                            <div class="score-label">Effort Score</div>
                        </div>
                    </div>
                ` : ''}
            </div>
            
            <div class="detail-section">
                <h3>Description</h3>
                <p>${idea.description.replace('TEST DATA - ', '')}</p>
            </div>
            
            ${idea.tags && idea.tags.length > 0 ? `
                <div class="detail-section">
                    <h3>Tags</h3>
                    <div class="idea-tags">
                        ${idea.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
                    </div>
                </div>
            ` : ''}
        </div>
    `;
    
    document.getElementById('detailsTitle').textContent = idea.title.replace('SANDBOX TEST - ', '');
    document.getElementById('ideaDetailsContent').innerHTML = content;
    
    // Update vote/delete button based on status
    const voteBtn = document.getElementById('voteBtn');
    
    // Show delete button for rejected or implemented ideas
    if (idea.status === 'rejected' || idea.status === 'implemented') {
        voteBtn.innerHTML = '<i class="fas fa-trash"></i> Delete';
        voteBtn.className = 'btn btn-danger';
        voteBtn.onclick = function() { deleteSelectedIdea(); };
        voteBtn.disabled = false;
    } else {
        // Show vote button for other statuses
        voteBtn.className = 'btn btn-primary';
        voteBtn.onclick = function() { voteForIdea(); };
        if (hasVoted) {
            voteBtn.innerHTML = '<i class="fas fa-check"></i> Voted';
            voteBtn.disabled = true;
        } else {
            voteBtn.innerHTML = `<i class="fas fa-thumbs-up"></i> Vote (${idea.votes || 0})`;
            voteBtn.disabled = false;
        }
    }
    
    // Load comments
    loadComments(ideaId);
    
    document.getElementById('ideaDetailsModal').classList.add('active');
    
    // Apply permissions
    MarketingAuth.applyUIPermissions();
}

// Close details modal
function closeDetailsModal() {
    document.getElementById('ideaDetailsModal').classList.remove('active');
    selectedIdea = null;
}

// Quick vote (from card)
function quickVote(event, ideaId) {
    event.stopPropagation();
    
    if (!hasPermission('ideas', 'vote')) {
        alert('You do not have permission to vote');
        return;
    }
    
    const idea = ideas.find(i => i.id === ideaId);
    if (!idea) return;
    
    const user = getCurrentUser();
    if (idea.voted_by && idea.voted_by.includes(user.email)) {
        showNotification('You have already voted for this idea');
        return;
    }
    
    if (!idea.voted_by) idea.voted_by = [];
    idea.voted_by.push(user.email);
    idea.votes = (idea.votes || 0) + 1;
    
    saveIdeas();
    renderBoard();
    showNotification('Vote recorded!');
}

// Vote for idea (from modal)
function voteForIdea() {
    if (!selectedIdea) return;
    quickVote(new Event('click'), selectedIdea.id);
    
    // Update vote button
    const voteBtn = document.getElementById('voteBtn');
    voteBtn.innerHTML = '<i class="fas fa-check"></i> Voted';
    voteBtn.disabled = true;
}

// Quick delete (from card)
function quickDelete(event, ideaId) {
    event.stopPropagation();
    
    const idea = ideas.find(i => i.id === ideaId);
    if (!idea) return;
    
    // Only allow deletion of rejected or implemented ideas
    if (idea.status !== 'rejected' && idea.status !== 'implemented') {
        alert('Only rejected or implemented ideas can be deleted');
        return;
    }
    
    if (confirm(`Delete this ${idea.status} idea?`)) {
        ideas = ideas.filter(i => i.id !== ideaId);
        // Also delete related notes
        notes = notes.filter(n => !(n.entity_type === 'idea' && n.entity_id === ideaId));
        
        saveIdeas();
        saveNotes();
        renderBoard();
        updateStats();
        showNotification('Idea deleted');
    }
}

// Edit idea
function editIdea() {
    if (!selectedIdea || !hasPermission('ideas', 'edit', selectedIdea.submitted_by)) {
        alert('You do not have permission to edit this idea');
        return;
    }
    
    // Store the idea data before closing modal
    const ideaToEdit = selectedIdea;
    
    closeDetailsModal();
    
    // Restore selectedIdea after modal closes
    selectedIdea = ideaToEdit;
    
    // Populate form
    document.getElementById('modalTitle').textContent = 'Edit Idea';
    document.getElementById('ideaTitle').value = selectedIdea.title.replace('SANDBOX TEST - ', '');
    document.getElementById('ideaDescription').value = selectedIdea.description.replace('TEST DATA - ', '');
    document.getElementById('ideaCategory').value = selectedIdea.category;
    document.getElementById('ideaPriority').value = selectedIdea.priority;
    document.getElementById('ideaTags').value = selectedIdea.tags ? selectedIdea.tags.join(', ') : '';
    
    if (hasRole(['management', 'admin'])) {
        document.getElementById('impactScore').value = selectedIdea.impact_score || '';
        document.getElementById('effortScore').value = selectedIdea.effort_score || '';
    }
    
    // Update submit button text
    const submitBtn = document.querySelector('#ideaModal .btn-primary');
    if (submitBtn) {
        submitBtn.textContent = 'Update Idea';
    }
    
    document.getElementById('ideaModal').classList.add('active');
}

// Delete idea
function deleteIdea() {
    if (!selectedIdea || !hasPermission('ideas', 'delete')) {
        alert('You do not have permission to delete ideas');
        return;
    }
    
    if (confirm('Are you sure you want to delete this idea?')) {
        ideas = ideas.filter(i => i.id !== selectedIdea.id);
        // Also delete related notes
        notes = notes.filter(n => !(n.entity_type === 'idea' && n.entity_id === selectedIdea.id));
        
        saveIdeas();
        saveNotes();
        renderBoard();
        updateStats();
        closeDetailsModal();
        showNotification('Idea deleted successfully');
    }
}

// Delete selected idea (only for rejected/implemented)
function deleteSelectedIdea() {
    if (!selectedIdea) return;
    
    // Only allow deletion of rejected or implemented ideas
    if (selectedIdea.status !== 'rejected' && selectedIdea.status !== 'implemented') {
        alert('Only rejected or implemented ideas can be deleted');
        return;
    }
    
    if (confirm(`Are you sure you want to delete this ${selectedIdea.status} idea?`)) {
        ideas = ideas.filter(i => i.id !== selectedIdea.id);
        // Also delete related notes
        notes = notes.filter(n => !(n.entity_type === 'idea' && n.entity_id === selectedIdea.id));
        
        saveIdeas();
        saveNotes();
        renderBoard();
        updateStats();
        closeDetailsModal();
        showNotification('Idea deleted successfully');
    }
}



// Mark idea as ready for implementation
function markAsReady(event, ideaId) {
    event.stopPropagation();
    const idea = ideas.find(i => i.id === ideaId);
    if (!idea) return;
    
    idea.status = 'implemented';
    idea.ready_at = new Date().toISOString();
    idea.updated_at = new Date().toISOString();
    saveIdeas();
    renderBoard();
    updateStats();
    showNotification('Idea marked as ready for implementation');
}

// Mark idea as rejected
function markAsRejected(event, ideaId) {
    event.stopPropagation();
    const idea = ideas.find(i => i.id === ideaId);
    if (!idea) return;
    
    const reason = prompt('Reason for rejection (optional):');
    
    idea.status = 'rejected';
    idea.rejected_at = new Date().toISOString();
    idea.rejected_by = getCurrentUser().email;
    if (reason) {
        idea.rejection_reason = reason;
    }
    idea.updated_at = new Date().toISOString();
    saveIdeas();
    renderBoard();
    updateStats();
    showNotification('Idea rejected');
}

// Load comments for idea
function loadComments(ideaId) {
    const ideaComments = notes.filter(n => 
        n.entity_type === 'idea' && 
        n.entity_id === ideaId &&
        !n.deleted_at
    );
    
    const commentsList = document.getElementById('commentsList');
    
    if (ideaComments.length === 0) {
        commentsList.innerHTML = '<p class="empty-state">No comments yet. Be the first to share your thoughts!</p>';
        return;
    }
    
    commentsList.innerHTML = ideaComments
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
        .map(comment => `
            <div class="comment">
                <div class="comment-header">
                    <span class="comment-author">${comment.author.split('@')[0]}</span>
                    <span class="comment-time">${formatTimeAgo(comment.created_at)}</span>
                </div>
                <div class="comment-content">${comment.content}</div>
            </div>
        `).join('');
}

// Add comment
function addComment() {
    if (!selectedIdea || !hasPermission('notes', 'create')) {
        alert('You do not have permission to add comments');
        return;
    }
    
    const content = document.getElementById('newComment').value.trim();
    if (!content) return;
    
    const user = getCurrentUser();
    const comment = {
        id: 'note-' + Date.now(),
        entity_type: 'idea',
        entity_id: selectedIdea.id,
        content: MARKETING_CONFIG.SANDBOX_MODE ? 'SANDBOX TEST NOTE - ' + content : content,
        author: user.email,
        visibility: 'all',
        created_at: new Date().toISOString()
    };
    
    notes.push(comment);
    saveNotes();
    
    // Clear input and reload comments
    document.getElementById('newComment').value = '';
    loadComments(selectedIdea.id);
    showNotification('Comment added');
}

// Helper functions
function formatTimeAgo(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);
    
    if (seconds < 60) return 'just now';
    if (seconds < 3600) return Math.floor(seconds / 60) + ' minutes ago';
    if (seconds < 86400) return Math.floor(seconds / 3600) + ' hours ago';
    if (seconds < 604800) return Math.floor(seconds / 86400) + ' days ago';
    
    return date.toLocaleDateString();
}

// Helper function to check if user has role
function hasRole(roles) {
    const user = getCurrentUser();
    return roles.includes(user.role);
}

// Helper function to check permissions
function hasPermission(resource, action, owner = null) {
    const user = getCurrentUser();
    
    // Admin has all permissions
    if (user.role === 'admin') return true;
    
    // Check specific permissions
    if (resource === 'ideas') {
        if (action === 'create') return true; // Everyone can create
        if (action === 'edit' && owner === user.email) return true; // Can edit own ideas
        if (action === 'changeStatus') return hasRole(['management', 'admin']);
        if (action === 'delete') return hasRole(['admin']);
        if (action === 'vote') return true; // Everyone can vote
    }
    
    if (resource === 'notes' && action === 'create') return true; // Everyone can comment
    
    return false;
}

// Get current user
function getCurrentUser() {
    const userInfo = localStorage.getItem('userInfo');
    if (userInfo) {
        const parsed = JSON.parse(userInfo);
        return {
            email: parsed.username || parsed.email,
            role: parsed.role || 'staff'
        };
    }
    return { email: 'guest@bewelllifestylecenters.com', role: 'staff' };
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