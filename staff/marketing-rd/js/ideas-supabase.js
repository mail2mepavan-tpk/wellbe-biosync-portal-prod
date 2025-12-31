// Ideas & Innovation Board JavaScript - SUPABASE VERSION
// Version: 1.0.0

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
        
        await loadNotes();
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

// Save idea to Supabase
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
        console.error('Error message:', error?.message);
        console.error('Error code:', error?.code);
        console.error('Error details:', error?.details);
        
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
        const { error } = await supabase
            .from('marketing_ideas')
            .delete()
            .eq('id', ideaId);
        
        if (error) throw error;
        
        // Reload ideas
        await loadIdeas();
        renderBoard();
        updateStats();
        
    } catch (error) {
        console.error('Error deleting idea:', error);
        handleError(error, 'Delete idea');
    }
}

// Load notes from Supabase
async function loadNotes() {
    try {
        const { data, error } = await supabase
            .from('marketing_notes')
            .select('*')
            .eq('entity_type', 'idea')
            .order('created_at', { ascending: false });
        
        if (error) throw error;
        
        notes = data || [];
        
    } catch (error) {
        console.error('Error loading notes:', error);
        notes = [];
    }
}

// Save note to Supabase
async function saveNote(note) {
    try {
        const user = getCurrentUser();
        
        const { data, error } = await supabase
            .from('marketing_notes')
            .insert({
                entity_type: 'idea',
                entity_id: note.ideaId,
                content: note.content,
                created_by: user.name,
                created_at: new Date().toISOString()
            })
            .select()
            .single();
        
        if (error) throw error;
        
        // Reload notes
        await loadNotes();
        
        return data;
        
    } catch (error) {
        console.error('Error saving note:', error);
        handleError(error, 'Save note');
        throw error;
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
    
    console.log('Rendering board with', ideas.length, 'ideas');
    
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
            <div class="kanban-column" data-status="${column.status}">
                <div class="kanban-column-header">
                    <i class="fas ${column.icon}"></i>
                    <h3>${column.title}</h3>
                    <span class="idea-count">${columnIdeas.length}</span>
                </div>
                <div class="kanban-column-content" ondrop="handleDrop(event, '${column.status}')" ondragover="handleDragOver(event)">
                    ${columnIdeas.map(idea => `
                        <div class="idea-card priority-${idea.priority || 'low'}" 
                             draggable="true" 
                             ondragstart="handleDragStart(event, '${idea.id}')"
                             ondragend="handleDragEnd(event)"
                             onclick="viewIdea('${idea.id}')">
                            <div class="idea-header">
                                <h4>${escapeHtml(idea.title)}</h4>
                                ${idea.status === 'rejected' || idea.status === 'implemented' ? 
                                    `<button class="btn-icon" onclick="event.stopPropagation(); confirmDeleteIdea('${idea.id}')" title="Delete">
                                        <i class="fas fa-trash"></i>
                                    </button>` : ''}
                            </div>
                            <p>${escapeHtml(idea.description)}</p>
                            <div class="idea-meta">
                                <span class="idea-category">${idea.category}</span>
                                <span class="idea-date">${formatDate(idea.created_at)}</span>
                            </div>
                            ${idea.assigned_to ? `
                                <div class="idea-assignee">
                                    <i class="fas fa-user"></i> ${escapeHtml(idea.assigned_to)}
                                </div>
                            ` : ''}
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }).join('');
}

// Handle drag start
function handleDragStart(event, ideaId) {
    draggedElement = event.target;
    event.target.classList.add('dragging');
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('ideaId', ideaId);
}

// Handle drag end
function handleDragEnd(event) {
    event.target.classList.remove('dragging');
}

// Handle drag over
function handleDragOver(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
}

// Handle drop
async function handleDrop(event, newStatus) {
    event.preventDefault();
    
    const ideaId = event.dataTransfer.getData('ideaId');
    console.log('Dropping idea:', ideaId, 'to status:', newStatus);
    
    const idea = ideas.find(i => i.id === ideaId || i.id === parseInt(ideaId));
    
    if (!idea) {
        console.error('Could not find idea with ID:', ideaId);
        console.log('Available ideas:', ideas.map(i => ({ id: i.id, title: i.title })));
        return;
    }
    
    const user = getCurrentUser();
    const oldStatus = idea.status;
    
    // Check permissions for status change
    if (!MarketingAuth.hasPermission('ideas', 'update')) {
        alert('You do not have permission to move ideas');
        renderBoard();
        return;
    }
    
    // If moving to review and from new, ask for comment (skip in fallback mode)
    if (oldStatus === 'new' && newStatus === 'review' && !isUsingFallback) {
        const comment = prompt('Please provide a brief comment about why this idea should be reviewed:');
        if (!comment) {
            renderBoard();
            return;
        }
        
        // Add comment as a note
        try {
            await saveNote({
                ideaId: idea.id,
                content: `Moved to review: ${comment}`
            });
        } catch (e) {
            console.log('Note save failed, continuing with move');
        }
    }
    
    // Update idea status
    idea.status = newStatus;
    
    try {
        // If using fallback, update locally
        if (isUsingFallback && fallbackStorage) {
            const updated = fallbackStorage.updateIdea(idea.id, idea);
            if (updated) {
                // Update in ideas array
                const index = ideas.findIndex(i => i.id === idea.id);
                if (index !== -1) {
                    ideas[index] = updated;
                }
                renderBoard();
                updateStats();
                
                // Log activity
                await logActivity('idea_moved', {
                    idea_id: idea.id,
                    idea_title: idea.title,
                    from_status: oldStatus,
                    to_status: newStatus
                });
                return;
            }
        }
        
        // Try normal save
        await saveIdea(idea);
        
        // Log activity
        await logActivity('idea_moved', {
            idea_id: idea.id,
            idea_title: idea.title,
            from_status: oldStatus,
            to_status: newStatus
        });
        
    } catch (error) {
        console.error('Error updating idea status:', error);
        
        // If normal save failed, try fallback
        if (fallbackStorage) {
            const updated = fallbackStorage.updateIdea(idea.id, idea);
            if (updated) {
                const index = ideas.findIndex(i => i.id === idea.id);
                if (index !== -1) {
                    ideas[index] = updated;
                }
                renderBoard();
                updateStats();
                isUsingFallback = true;
                return;
            }
        }
        
        alert('Failed to update idea status. Please try again.');
        await loadIdeas(); // Reload to reset state
        renderBoard();
    }
}

// View idea details
async function viewIdea(ideaId) {
    selectedIdea = ideas.find(i => i.id === ideaId || i.id === parseInt(ideaId));
    if (!selectedIdea) return;
    
    const modal = document.getElementById('ideaDetailsModal');
    const content = document.getElementById('ideaDetailsContent');
    
    // Get notes for this idea
    const ideaNotes = notes.filter(n => n.entity_id === ideaId);
    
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
        
        ${selectedIdea.expected_impact ? `
            <div class="idea-details-section">
                <h3>Expected Impact</h3>
                <p>${escapeHtml(selectedIdea.expected_impact)}</p>
            </div>
        ` : ''}
        
        ${selectedIdea.resources_needed ? `
            <div class="idea-details-section">
                <h3>Resources Needed</h3>
                <p>${escapeHtml(selectedIdea.resources_needed)}</p>
            </div>
        ` : ''}
        
        <div class="idea-details-section">
            <h3>Details</h3>
            <div class="idea-info-grid">
                <div>
                    <strong>Submitted by:</strong> ${escapeHtml(selectedIdea.submitted_by)}
                </div>
                <div>
                    <strong>Date:</strong> ${formatDate(selectedIdea.created_at)}
                </div>
                ${selectedIdea.assigned_to ? `
                    <div>
                        <strong>Assigned to:</strong> ${escapeHtml(selectedIdea.assigned_to)}
                    </div>
                ` : ''}
                ${selectedIdea.updated_by ? `
                    <div>
                        <strong>Last updated by:</strong> ${escapeHtml(selectedIdea.updated_by)}
                    </div>
                ` : ''}
            </div>
        </div>
        
        <div class="idea-details-section">
            <h3>Notes & Comments</h3>
            <div class="notes-list">
                ${ideaNotes.map(note => `
                    <div class="note-item">
                        <div class="note-header">
                            <strong>${escapeHtml(note.created_by)}</strong>
                            <span>${formatDate(note.created_at)}</span>
                        </div>
                        <p>${escapeHtml(note.content)}</p>
                    </div>
                `).join('') || '<p class="no-notes">No notes yet</p>'}
            </div>
            
            ${MarketingAuth.hasPermission('notes', 'create') ? `
                <div class="add-note-form">
                    <textarea id="newNoteContent" placeholder="Add a note..." rows="3"></textarea>
                    <button class="btn btn-primary" onclick="addNote()">Add Note</button>
                </div>
            ` : ''}
        </div>
        
        <div class="modal-actions">
            ${MarketingAuth.hasPermission('ideas', 'update') ? `
                <button class="btn btn-primary" onclick="editIdea(${selectedIdea.id})">
                    <i class="fas fa-edit"></i> Edit
                </button>
            ` : ''}
            ${MarketingAuth.hasPermission('ideas', 'delete') && 
              (selectedIdea.status === 'rejected' || selectedIdea.status === 'implemented') ? `
                <button class="btn btn-danger" onclick="confirmDeleteIdea(${selectedIdea.id})">
                    <i class="fas fa-trash"></i> Delete
                </button>
            ` : ''}
            <button class="btn btn-secondary" onclick="closeIdeaDetailsModal()">Close</button>
        </div>
    `;
    
    modal.style.display = 'flex';
}

// Add note to idea
async function addNote() {
    const content = document.getElementById('newNoteContent').value.trim();
    if (!content) return;
    
    try {
        await saveNote({
            ideaId: selectedIdea.id,
            content: content
        });
        
        // Refresh the modal
        viewIdea(selectedIdea.id);
        
    } catch (error) {
        console.error('Error adding note:', error);
    }
}

// Open submit idea modal
function openSubmitIdea() {
    if (!MarketingAuth.hasPermission('ideas', 'create')) {
        alert('You do not have permission to create ideas');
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
        alert('You do not have permission to edit ideas');
        return;
    }
    
    // If no ideaId provided, use the currently selected idea
    if (!ideaId && selectedIdea) {
        ideaId = selectedIdea.id;
    }
    
    selectedIdea = ideas.find(i => i.id === ideaId);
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
    } else {
        // New idea
        ideaData.status = 'new';
        ideaData.submitted_by = user.name;
    }
    
    try {
        await saveIdea(ideaData);
        
        // Log activity
        await logActivity(selectedIdea ? 'idea_updated' : 'idea_created', {
            idea_id: ideaData.id,
            title: ideaData.title,
            category: ideaData.category
        });
        
        closeIdeaModal();
        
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
                const msg = document.createElement('div');
                msg.style.cssText = 'background: #4CAF50; color: white; padding: 15px; position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); border-radius: 5px; z-index: 10000;';
                msg.innerHTML = '✅ Idea saved locally! It will sync when connection is restored.';
                document.body.appendChild(msg);
                setTimeout(() => msg.remove(), 3000);
                
                isUsingFallback = true;
                return;
            }
        }
        
        alert('Failed to save idea. Please try again.');
    }
}

// Confirm delete idea
function confirmDeleteIdea(ideaId) {
    if (!MarketingAuth.hasPermission('ideas', 'delete')) {
        alert('You do not have permission to delete ideas');
        return;
    }
    
    // If no ideaId provided, use the currently selected idea
    if (!ideaId && selectedIdea) {
        ideaId = selectedIdea.id;
    }
    
    const idea = ideas.find(i => i.id === ideaId);
    if (!idea) return;
    
    if (confirm(`Are you sure you want to delete "${idea.title}"? This action cannot be undone.`)) {
        deleteIdeaConfirmed(ideaId);
    }
}

// Delete idea confirmed
async function deleteIdeaConfirmed(ideaId) {
    const idea = ideas.find(i => i.id === ideaId);
    
    try {
        await deleteIdea(ideaId);
        
        // Log activity
        await logActivity('idea_deleted', {
            idea_id: ideaId,
            title: idea.title
        });
        
        closeIdeaDetailsModal();
        
    } catch (error) {
        console.error('Error deleting idea:', error);
        alert('Failed to delete idea. Please try again.');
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
    if (approvedElement) approvedElement.textContent = stats.testing; // Using testing count for approved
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

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Make functions available globally
window.openSubmitIdea = openSubmitIdea;
window.submitIdea = submitIdea;
window.closeIdeaModal = closeIdeaModal;
window.viewIdea = viewIdea;
window.editIdea = editIdea;
window.confirmDeleteIdea = confirmDeleteIdea;
window.closeIdeaDetailsModal = closeIdeaDetailsModal;
window.addNote = addNote;
window.handleDragStart = handleDragStart;
window.handleDragEnd = handleDragEnd;
window.handleDragOver = handleDragOver;
window.handleDrop = handleDrop;

// Stub for logActivity - implement later if needed
async function logActivity(action, details) {
    console.log('Activity:', action, details);
    // TODO: Implement activity logging to database
}