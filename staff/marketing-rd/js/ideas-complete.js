// Ideas & Innovation Board JavaScript - COMPLETE VERSION WITH NOTES
// Version: 2.0.0 - Restored from original with full features

let ideas = [];
let selectedIdea = null;
let draggedElement = null;
let notes = [];
let supabase = null;
let fallbackStorage = null;
let isUsingFallback = false;

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', async function() {
    await initializeIdeasBoard();
    setupEventListeners();
});

// Initialize ideas board with Supabase
async function initializeIdeasBoard() {
    try {
        // Initialize fallback storage
        fallbackStorage = new IdeasFallbackStorage();
        
        // Initialize Supabase
        supabase = await initializeSupabase();
        
        // Load user info
        const user = getCurrentUser();
        
        // Apply permissions
        if (typeof MarketingAuth !== 'undefined' && MarketingAuth.applyUIPermissions) {
            MarketingAuth.applyUIPermissions();
        }
        
        // Try to load from Supabase first
        const supabaseWorking = await loadIdeas();
        
        if (!supabaseWorking) {
            // Fallback to localStorage
            console.warn('Using localStorage fallback for ideas');
            isUsingFallback = true;
            ideas = fallbackStorage.getIdeas();
            
            // Show warning to user
            const warning = document.createElement('div');
            warning.style.cssText = 'background: #ff9800; color: white; padding: 10px; text-align: center; position: fixed; top: 0; left: 0; right: 0; z-index: 9999;';
            warning.innerHTML = '⚠️ Ideas are being saved locally. They will sync when the connection is restored.';
            document.body.appendChild(warning);
            setTimeout(() => warning.remove(), 5000);
        }
        
        // Load notes (always from localStorage for now)
        loadNotes();
        
        renderBoard();
        updateStats();
        
        // Try to sync any pending ideas
        if (!isUsingFallback && fallbackStorage.getPendingSync().length > 0) {
            const result = await fallbackStorage.syncToSupabase(supabase);
            if (result.success > 0) {
                console.log(`Synced ${result.success} pending ideas to Supabase`);
                await loadIdeas(); // Reload to show synced ideas
                renderBoard();
            }
        }
        
    } catch (error) {
        handleError(error, 'Ideas board initialization');
        
        // Use fallback on any error
        isUsingFallback = true;
        ideas = fallbackStorage.getIdeas();
        loadNotes();
        renderBoard();
        updateStats();
    }
}

// Load ideas from Supabase
async function loadIdeas() {
    try {
        const { data, error } = await supabase
            .from('marketing_ideas')
            .select('*')
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        ideas = data || [];
        console.log(`Loaded ${ideas.length} ideas from Supabase`);
        return true; // Success
        
    } catch (error) {
        console.error('Error loading ideas:', error);
        ideas = [];
        return false; // Failed
    }
}

// Load notes from localStorage (will be moved to Supabase later)
function loadNotes() {
    const storedNotes = localStorage.getItem('marketing_ideas_notes');
    if (storedNotes) {
        notes = JSON.parse(storedNotes);
    } else {
        notes = [];
    }
}

// Save notes to localStorage
function saveNotes() {
    localStorage.setItem('marketing_ideas_notes', JSON.stringify(notes));
}

// Save idea to Supabase or fallback
async function saveIdea(idea) {
    // If using fallback, update locally
    if (isUsingFallback && fallbackStorage) {
        if (idea.id && idea.id.toString().startsWith('local_')) {
            // Update existing local idea
            const updated = fallbackStorage.updateIdea(idea.id, idea);
            if (updated) {
                // Update in ideas array
                const index = ideas.findIndex(i => i.id === idea.id);
                if (index !== -1) {
                    ideas[index] = updated;
                }
                renderBoard();
                updateStats();
                return updated;
            }
        }
    }
    
    try {
        const user = getCurrentUser();
        
        let result;
        if (idea.id && !idea.id.toString().startsWith('local_')) {
            // Update existing idea in Supabase
            const { data, error } = await supabase
                .from('marketing_ideas')
                .update({
                    title: idea.title,
                    description: idea.description,
                    category: idea.category,
                    priority: idea.priority,
                    status: idea.status
                })
                .eq('id', idea.id)
                .select()
                .single();
            
            if (error) throw error;
            result = data;
        } else {
            // Create new idea - minimal fields only
            const { data, error } = await supabase
                .from('marketing_ideas')
                .insert({
                    title: idea.title,
                    description: idea.description,
                    category: idea.category,
                    priority: idea.priority || 'low',
                    status: idea.status || 'new',
                    submitted_by: idea.submitted_by || user.name
                })
                .select()
                .single();
            
            if (error) throw error;
            result = data;
        }
        
        // Reload ideas to sync with database
        await loadIdeas();
        renderBoard();
        updateStats();
        
        return result;
        
    } catch (error) {
        console.error('Error saving idea - Full error object:', error);
        
        // If Supabase fails, use fallback for updates too
        if (fallbackStorage && idea.id) {
            console.log('Using fallback for update due to Supabase error');
            const updated = fallbackStorage.updateIdea(idea.id, idea);
            if (updated) {
                const index = ideas.findIndex(i => i.id === idea.id);
                if (index !== -1) {
                    ideas[index] = updated;
                }
                renderBoard();
                updateStats();
                isUsingFallback = true;
                return updated;
            }
        }
        
        handleError(error, 'Save idea');
        throw error;
    }
}

// Delete idea from Supabase
async function deleteIdea(ideaId) {
    try {
        if (isUsingFallback) {
            // Delete from fallback storage
            fallbackStorage.deleteIdea(ideaId);
            ideas = ideas.filter(i => i.id !== ideaId);
            // Also delete related notes
            notes = notes.filter(n => !(n.entity_type === 'idea' && n.entity_id === ideaId));
            saveNotes();
            renderBoard();
            updateStats();
            return;
        }
        
        const { error } = await supabase
            .from('marketing_ideas')
            .delete()
            .eq('id', ideaId);
        
        if (error) throw error;
        
        // Delete related notes
        notes = notes.filter(n => !(n.entity_type === 'idea' && n.entity_id === ideaId));
        saveNotes();
        
        // Reload ideas
        await loadIdeas();
        renderBoard();
        updateStats();
        
    } catch (error) {
        console.error('Error deleting idea:', error);
        handleError(error, 'Delete idea');
    }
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
        const columnIdeas = ideas.filter(idea => {
            const matchesStatus = idea.status === column.status;
            const matchesCategory = categoryFilter === 'all' || idea.category === categoryFilter;
            return matchesStatus && matchesCategory;
        });
        
        return `
            <div class="kanban-column" data-status="${column.status}">
                <div class="kanban-column-header">
                    <i class="fas ${column.icon}"></i>
                    <h3>${column.title}</h3>
                    <span class="idea-count">${columnIdeas.length}</span>
                </div>
                <div class="kanban-column-content ideas-container" 
                     ondrop="drop(event, '${column.status}')" 
                     ondragover="allowDrop(event)"
                     ondragleave="dragLeave(event)">
                    ${columnIdeas.map(idea => createIdeaCard(idea)).join('')}
                </div>
            </div>
        `;
    }).join('');
}

// Create idea card HTML
function createIdeaCard(idea) {
    const user = getCurrentUser();
    const hasVoted = idea.voted_by && idea.voted_by.includes(user.email || user.name);
    
    // Determine if drag handle should be shown
    const canChangeStatus = MarketingAuth.hasPermission('ideas', 'changeStatus') || 
                           MarketingAuth.hasPermission('ideas', 'update');
    
    return `
        <div class="idea-card priority-${idea.priority || 'low'} ${canChangeStatus ? 'draggable' : ''}" 
             data-id="${idea.id}"
             ${canChangeStatus ? 'draggable="true"' : ''}
             ${canChangeStatus ? 'ondragstart="dragStart(event)"' : ''}
             ${canChangeStatus ? 'ondragend="dragEnd(event)"' : ''}>
            ${canChangeStatus ? '<div class="drag-handle"><i class="fas fa-grip-vertical"></i></div>' : ''}
            <div class="idea-header" onclick="viewIdea('${idea.id}')">
                <h4>${escapeHtml(idea.title)}</h4>
                ${idea.status === 'rejected' || idea.status === 'implemented' ? 
                    `<button class="btn-icon" onclick="event.stopPropagation(); confirmDeleteIdea('${idea.id}')" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>` : ''}
            </div>
            <p onclick="viewIdea('${idea.id}')">${escapeHtml(idea.description)}</p>
            <div class="idea-meta">
                <span class="idea-category">${idea.category}</span>
                <span class="idea-date">${formatDate(idea.created_at)}</span>
            </div>
            <div class="idea-footer">
                <div class="idea-author">
                    <i class="fas fa-user"></i>
                    ${escapeHtml(idea.submitted_by || 'Unknown')}
                </div>
                ${(idea.status === 'rejected' || idea.status === 'implemented') ? 
                    '' :
                    `<div class="idea-votes ${hasVoted ? 'voted' : ''}" 
                         onclick="quickVote(event, '${idea.id}')"
                         title="${hasVoted ? 'You voted' : 'Click to vote'}">
                        <i class="fas fa-thumbs-up"></i>
                        <span>${idea.votes || 0}</span>
                    </div>`
                }
            </div>
        </div>
    `;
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

async function drop(ev, newStatus) {
    ev.preventDefault();
    ev.currentTarget.classList.remove('drag-over');
    
    if (!draggedElement) return;
    
    const ideaId = draggedElement.dataset.id;
    const idea = ideas.find(i => i.id == ideaId || i.id === ideaId);
    
    if (!idea) {
        console.error('Could not find idea with ID:', ideaId);
        return;
    }
    
    const user = getCurrentUser();
    const oldStatus = idea.status;
    
    // Check permissions for status change
    if (!MarketingAuth.hasPermission('ideas', 'update') && !MarketingAuth.hasPermission('ideas', 'changeStatus')) {
        showNotification('You do not have permission to move ideas', 'error');
        renderBoard();
        return;
    }
    
    // If moving to review from new, prompt for comment
    if (oldStatus === 'new' && newStatus === 'review') {
        const comment = prompt('Add a comment for the review (optional):');
        if (comment) {
            idea.review_comment = comment;
            // Also add as a note
            const noteData = {
                id: 'note-' + Date.now(),
                entity_type: 'idea',
                entity_id: idea.id,
                content: `Moved to review: ${comment}`,
                author: user.email || user.name,
                visibility: 'all',
                created_at: new Date().toISOString()
            };
            notes.push(noteData);
            saveNotes();
        }
    }
    
    // Update idea status
    idea.status = newStatus;
    
    try {
        await saveIdea(idea);
        showNotification(`Idea moved to ${newStatus.replace('_', ' ')}`);
    } catch (error) {
        console.error('Error updating idea status:', error);
        showNotification('Failed to update idea status. Please try again.', 'error');
        await loadIdeas(); // Reload to reset state
        renderBoard();
    }
}

// View idea details
async function viewIdea(ideaId) {
    selectedIdea = ideas.find(i => i.id == ideaId || i.id === ideaId);
    if (!selectedIdea) return;
    
    const modal = document.getElementById('ideaDetailsModal');
    const content = document.getElementById('ideaDetailsContent');
    
    const user = getCurrentUser();
    const hasVoted = selectedIdea.voted_by && selectedIdea.voted_by.includes(user.email || user.name);
    
    content.innerHTML = `
        <h2>${escapeHtml(selectedIdea.title)}</h2>
        <div class="idea-details-meta">
            <span class="priority-badge priority-${selectedIdea.priority}">${selectedIdea.priority} priority</span>
            <span class="category-badge">${selectedIdea.category}</span>
            <span class="status-badge">${selectedIdea.status.replace('_', ' ')}</span>
        </div>
        
        <div class="idea-details-section">
            <h3>Description</h3>
            <p>${escapeHtml(selectedIdea.description)}</p>
        </div>
        
        <div class="idea-details-section">
            <h3>Details</h3>
            <div class="idea-info-grid">
                <div>
                    <strong>Submitted by:</strong> ${escapeHtml(selectedIdea.submitted_by || 'Unknown')}
                </div>
                <div>
                    <strong>Date:</strong> ${formatDate(selectedIdea.created_at)}
                </div>
                <div>
                    <strong>Votes:</strong> ${selectedIdea.votes || 0}
                </div>
            </div>
        </div>
        
        ${selectedIdea.review_comment ? `
            <div class="idea-details-section">
                <h3>Review Comment</h3>
                <p>${escapeHtml(selectedIdea.review_comment)}</p>
            </div>
        ` : ''}
    `;
    
    // Load comments
    loadComments(ideaId);
    
    // Update vote button
    const voteBtn = document.getElementById('voteBtn');
    voteBtn.style.display = 'inline-block';
    
    if (selectedIdea.status === 'rejected' || selectedIdea.status === 'implemented') {
        voteBtn.innerHTML = '<i class="fas fa-trash"></i> Delete';
        voteBtn.className = 'btn btn-danger';
        voteBtn.onclick = function() { confirmDeleteIdea(selectedIdea.id); };
        voteBtn.disabled = false;
    } else {
        voteBtn.className = 'btn btn-primary';
        voteBtn.onclick = function() { voteForIdea(); };
        if (hasVoted) {
            voteBtn.innerHTML = '<i class="fas fa-check"></i> Voted';
            voteBtn.disabled = true;
        } else {
            voteBtn.innerHTML = `<i class="fas fa-thumbs-up"></i> Vote (${selectedIdea.votes || 0})`;
            voteBtn.disabled = false;
        }
    }
    
    modal.style.display = 'flex';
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
                    <span class="comment-author">${escapeHtml(comment.author.split('@')[0])}</span>
                    <span class="comment-time">${formatTimeAgo(comment.created_at)}</span>
                </div>
                <div class="comment-content">${escapeHtml(comment.content)}</div>
            </div>
        `).join('');
}

// Add comment
function addComment() {
    if (!selectedIdea || !MarketingAuth.hasPermission('notes', 'create')) {
        showNotification('You do not have permission to add comments', 'error');
        return;
    }
    
    const content = document.getElementById('newComment').value.trim();
    if (!content) return;
    
    const user = getCurrentUser();
    const comment = {
        id: 'note-' + Date.now(),
        entity_type: 'idea',
        entity_id: selectedIdea.id,
        content: content,
        author: user.email || user.name,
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

// Quick vote from card
function quickVote(event, ideaId) {
    event.stopPropagation();
    
    if (!MarketingAuth.hasPermission('ideas', 'vote')) {
        showNotification('You do not have permission to vote', 'error');
        return;
    }
    
    const idea = ideas.find(i => i.id == ideaId || i.id === ideaId);
    if (!idea) return;
    
    const user = getCurrentUser();
    const userIdentifier = user.email || user.name;
    
    if (!idea.voted_by) idea.voted_by = [];
    
    if (idea.voted_by.includes(userIdentifier)) {
        showNotification('You have already voted for this idea', 'warning');
        return;
    }
    
    idea.voted_by.push(userIdentifier);
    idea.votes = (idea.votes || 0) + 1;
    
    saveIdea(idea).then(() => {
        showNotification('Vote recorded!');
    }).catch(() => {
        // Revert if save failed
        idea.voted_by = idea.voted_by.filter(v => v !== userIdentifier);
        idea.votes = Math.max((idea.votes || 1) - 1, 0);
        renderBoard();
    });
}

// Vote for idea from modal
function voteForIdea() {
    if (!selectedIdea) return;
    quickVote(new Event('click'), selectedIdea.id);
    
    // Update vote button
    const voteBtn = document.getElementById('voteBtn');
    voteBtn.innerHTML = '<i class="fas fa-check"></i> Voted';
    voteBtn.disabled = true;
}

// Open submit idea modal
function openSubmitIdea() {
    if (!MarketingAuth.hasPermission('ideas', 'create')) {
        showNotification('You do not have permission to create ideas', 'error');
        return;
    }
    
    selectedIdea = null;
    document.getElementById('modalTitle').textContent = 'Submit New Idea';
    document.getElementById('ideaForm').reset();
    document.getElementById('submitBtn').textContent = 'Submit Idea';
    document.getElementById('ideaModal').style.display = 'flex';
}

// Edit idea
function editIdea(ideaId) {
    if (!MarketingAuth.hasPermission('ideas', 'update')) {
        showNotification('You do not have permission to edit ideas', 'error');
        return;
    }
    
    // If no ideaId provided, use the currently selected idea
    if (!ideaId && selectedIdea) {
        ideaId = selectedIdea.id;
    }
    
    selectedIdea = ideas.find(i => i.id == ideaId || i.id === ideaId);
    if (!selectedIdea) return;
    
    document.getElementById('modalTitle').textContent = 'Edit Idea';
    document.getElementById('ideaTitle').value = selectedIdea.title;
    document.getElementById('ideaCategory').value = selectedIdea.category;
    document.getElementById('ideaPriority').value = selectedIdea.priority || 'low';
    document.getElementById('ideaDescription').value = selectedIdea.description;
    document.getElementById('submitBtn').textContent = 'Update Idea';
    
    closeIdeaDetailsModal();
    document.getElementById('ideaModal').style.display = 'flex';
}

// Submit idea
async function submitIdea() {
    const form = document.getElementById('ideaForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const user = getCurrentUser();
    
    const ideaData = {
        title: document.getElementById('ideaTitle').value.trim(),
        category: document.getElementById('ideaCategory').value,
        priority: document.getElementById('ideaPriority').value,
        description: document.getElementById('ideaDescription').value.trim()
    };
    
    if (selectedIdea) {
        // Update existing idea
        ideaData.id = selectedIdea.id;
        ideaData.status = selectedIdea.status;
        ideaData.submitted_by = selectedIdea.submitted_by;
        ideaData.created_at = selectedIdea.created_at;
        ideaData.votes = selectedIdea.votes;
        ideaData.voted_by = selectedIdea.voted_by;
    } else {
        // New idea
        ideaData.status = 'new';
        ideaData.submitted_by = user.name || user.email;
        ideaData.votes = 0;
        ideaData.voted_by = [];
    }
    
    try {
        await saveIdea(ideaData);
        closeIdeaModal();
        showNotification(selectedIdea ? 'Idea updated!' : 'Idea submitted!');
    } catch (error) {
        console.error('Error submitting idea:', error);
        
        // Try fallback storage
        if (fallbackStorage) {
            console.log('Using fallback storage due to Supabase error');
            const fallbackIdea = fallbackStorage.addIdea(ideaData);
            if (fallbackIdea) {
                // Add to local ideas array
                ideas.unshift(fallbackIdea);
                renderBoard();
                updateStats();
                closeIdeaModal();
                
                // Show success with warning
                showNotification('Idea saved locally! It will sync when connection is restored.', 'warning');
                isUsingFallback = true;
                return;
            }
        }
        
        showNotification('Failed to save idea. Please try again.', 'error');
    }
}

// Confirm delete idea
function confirmDeleteIdea(ideaId) {
    if (!MarketingAuth.hasPermission('ideas', 'delete')) {
        showNotification('You do not have permission to delete ideas', 'error');
        return;
    }
    
    // If no ideaId provided, use the currently selected idea
    if (!ideaId && selectedIdea) {
        ideaId = selectedIdea.id;
    }
    
    const idea = ideas.find(i => i.id == ideaId || i.id === ideaId);
    if (!idea) return;
    
    if (confirm(`Are you sure you want to delete "${idea.title}"? This action cannot be undone.`)) {
        deleteIdea(ideaId).then(() => {
            closeIdeaDetailsModal();
            showNotification('Idea deleted');
        });
    }
}

// Update statistics
function updateStats() {
    const stats = {
        total: ideas.length,
        new: ideas.filter(i => i.status === 'new').length,
        review: ideas.filter(i => i.status === 'review').length,
        testing: ideas.filter(i => i.status === 'testing').length,
        implemented: ideas.filter(i => i.status === 'implemented').length
    };
    
    // Update elements if they exist
    const totalElement = document.getElementById('totalIdeas');
    const reviewElement = document.getElementById('inReview');
    const approvedElement = document.getElementById('approved');
    const implementedElement = document.getElementById('implemented');
    
    if (totalElement) totalElement.textContent = stats.total;
    if (reviewElement) reviewElement.textContent = stats.review;
    if (approvedElement) approvedElement.textContent = stats.testing;
    if (implementedElement) implementedElement.textContent = stats.implemented;
}

// Close modals
function closeIdeaModal() {
    document.getElementById('ideaModal').style.display = 'none';
}

function closeIdeaDetailsModal() {
    document.getElementById('ideaDetailsModal').style.display = 'none';
}

// Utility functions
function formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: 'numeric' 
    });
}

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

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    
    const bgColor = type === 'error' ? '#ef4444' : type === 'warning' ? '#f59e0b' : '#10b981';
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${bgColor};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 4px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 10000;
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

// Stub for logActivity - implement later if needed
async function logActivity(action, details) {
    console.log('Activity:', action, details);
    // TODO: Implement activity logging to database
}

// Make functions available globally
window.openSubmitIdea = openSubmitIdea;
window.submitIdea = submitIdea;
window.closeIdeaModal = closeIdeaModal;
window.viewIdea = viewIdea;
window.editIdea = editIdea;
window.confirmDeleteIdea = confirmDeleteIdea;
window.closeIdeaDetailsModal = closeIdeaDetailsModal;
window.addComment = addComment;
window.voteForIdea = voteForIdea;
window.quickVote = quickVote;
window.allowDrop = allowDrop;
window.dragLeave = dragLeave;
window.dragStart = dragStart;
window.dragEnd = dragEnd;
window.drop = drop;