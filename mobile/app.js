// Be Well Mobile - Main Application
// Phase 1: Simple task and notes management with offline support

class BeWellMobileApp {
    constructor() {
        this.auth = new MobileAuth();
        this.sync = null; // Initialize after login
        this.currentView = 'tasks';
        this.showCompleted = false;
        this.currentNote = null;
        this.testMode = localStorage.getItem('testMode') === 'true';
        
        this.init();
    }

    async init() {
        // Check authentication
        if (this.auth.isAuthenticated()) {
            await this.initializeApp();
        } else {
            this.showLoginScreen();
        }

        // Set up event listeners
        this.setupEventListeners();
        
        // Register service worker for PWA
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('service-worker.js');
        }
    }

    showLoginScreen() {
        document.getElementById('loginScreen').classList.add('active');
        document.getElementById('app').classList.remove('active');
    }

    async initializeApp() {
        // Initialize sync manager
        this.sync = new SyncManager();
        await this.sync.initDB();
        
        // Show main app
        document.getElementById('loginScreen').classList.remove('active');
        document.getElementById('app').classList.add('active');
        
        // Load user info
        this.loadUserInfo();
        
        // Load initial data
        await this.loadTasks();
        await this.loadNotes();
        
        // Update UI
        this.updateOnlineStatus(navigator.onLine);
        this.updateLastSyncTime();
        
        // Start auto-sync if enabled
        if (localStorage.getItem('autoSync') !== 'false') {
            this.startAutoSync();
        }
    }

    setupEventListeners() {
        // Login form
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        // Navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.addEventListener('click', (e) => {
                const view = e.currentTarget.dataset.view;
                this.switchView(view);
            });
        });

        // Tasks
        document.getElementById('showCompletedToggle').addEventListener('click', () => {
            this.toggleShowCompleted();
        });

        document.getElementById('addTaskBtn').addEventListener('click', () => {
            this.openAddTaskModal();
        });

        // Notes
        document.getElementById('addNoteBtn').addEventListener('click', () => {
            this.openNoteModal();
        });

        // Color picker
        document.querySelectorAll('.color-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.color-btn').forEach(b => b.classList.remove('active'));
                e.currentTarget.classList.add('active');
            });
        });

        // Account
        document.getElementById('testModeToggle').addEventListener('change', (e) => {
            this.testMode = e.target.checked;
            localStorage.setItem('testMode', this.testMode);
        });

        document.getElementById('autoSyncToggle').addEventListener('change', (e) => {
            localStorage.setItem('autoSync', e.target.checked);
            if (e.target.checked) {
                this.startAutoSync();
            } else {
                this.stopAutoSync();
            }
        });

        document.getElementById('logoutBtn').addEventListener('click', () => {
            this.handleLogout();
        });

        // Sync button
        document.getElementById('syncBtn').addEventListener('click', () => {
            this.manualSync();
        });

        // Pull to refresh
        this.setupPullToRefresh();
    }

    setupPullToRefresh() {
        let startY = 0;
        let pullDistance = 0;
        const threshold = 100;
        const content = document.querySelector('.content');
        const pullIndicator = document.querySelector('.pull-to-refresh');

        content.addEventListener('touchstart', (e) => {
            if (content.scrollTop === 0) {
                startY = e.touches[0].clientY;
            }
        });

        content.addEventListener('touchmove', (e) => {
            if (startY && content.scrollTop === 0) {
                pullDistance = e.touches[0].clientY - startY;
                
                if (pullDistance > 0 && pullDistance < threshold * 2) {
                    e.preventDefault();
                    pullIndicator.classList.add('active');
                    pullIndicator.style.transform = `translateY(${Math.min(pullDistance, threshold)}px)`;
                    
                    if (pullDistance > threshold) {
                        pullIndicator.innerHTML = '<i class="fas fa-arrow-up"></i><span>Release to refresh</span>';
                    }
                }
            }
        });

        content.addEventListener('touchend', async () => {
            if (pullDistance > threshold) {
                pullIndicator.innerHTML = '<i class="fas fa-spinner fa-spin"></i><span>Refreshing...</span>';
                await this.refresh();
            }
            
            pullIndicator.style.transform = '';
            pullIndicator.classList.remove('active');
            pullIndicator.innerHTML = '<i class="fas fa-arrow-down"></i><span>Pull to refresh</span>';
            startY = 0;
            pullDistance = 0;
        });
    }

    async handleLogin() {
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const button = document.querySelector('#loginForm button');
        const spinner = button.querySelector('.fa-spinner');
        const btnText = button.querySelector('.btn-text');
        
        // Show loading
        btnText.style.display = 'none';
        spinner.style.display = 'inline-block';
        button.disabled = true;
        
        const result = await this.auth.login(username, password);
        
        if (result.success) {
            await this.initializeApp();
        } else {
            document.getElementById('loginError').textContent = result.error;
        }
        
        // Reset button
        btnText.style.display = 'inline';
        spinner.style.display = 'none';
        button.disabled = false;
    }

    handleLogout() {
        if (confirm('Are you sure you want to logout?')) {
            this.auth.logout();
            this.stopAutoSync();
            location.reload();
        }
    }

    loadUserInfo() {
        const user = this.auth.getCurrentUser();
        document.getElementById('userFullName').textContent = user.fullName;
        document.getElementById('userRole').textContent = user.role;
        
        // Load settings
        document.getElementById('testModeToggle').checked = this.testMode;
        document.getElementById('autoSyncToggle').checked = localStorage.getItem('autoSync') !== 'false';
    }

    switchView(view) {
        this.currentView = view;
        
        // Update navigation
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.toggle('active', item.dataset.view === view);
        });
        
        // Update views
        document.querySelectorAll('.view').forEach(v => {
            v.classList.remove('active');
        });
        document.getElementById(`${view}View`).classList.add('active');
        
        // Update header
        const titles = {
            tasks: 'My Tasks',
            notes: 'Notes',
            account: 'Account'
        };
        document.getElementById('headerTitle').textContent = titles[view];
        
        // Hide FAB on account view
        document.querySelectorAll('.fab').forEach(fab => {
            fab.style.display = view === 'account' ? 'none' : 'flex';
        });
    }

    async loadTasks() {
        const user = this.auth.getCurrentUser();
        const tasks = await this.sync.getTasks(user.id);
        this.renderTasks(tasks);
    }

    renderTasks(tasks) {
        const tasksList = document.getElementById('tasksList');
        const noTasks = document.getElementById('noTasks');
        
        // Filter tasks based on showCompleted
        const filteredTasks = tasks.filter(task => {
            if (this.showCompleted) {
                return true;
            }
            return task.status !== 'completed';
        });
        
        if (filteredTasks.length === 0) {
            tasksList.innerHTML = '';
            noTasks.style.display = 'block';
            return;
        }
        
        noTasks.style.display = 'none';
        
        tasksList.innerHTML = filteredTasks.map(task => `
            <div class="task-item ${task.status === 'completed' ? 'completed' : ''}" 
                 data-id="${task.id}" 
                 onclick="app.toggleTask('${task.id}')">
                <div class="task-checkbox ${task.status === 'completed' ? 'checked' : ''}">
                    ${task.status === 'completed' ? '<i class="fas fa-check"></i>' : ''}
                </div>
                <div class="task-text">${this.escapeHtml(task.title || task.description || '')}</div>
            </div>
        `).join('');
    }

    async toggleTask(taskId) {
        const tasks = await this.sync.getTasks(this.auth.getCurrentUser().id);
        const task = tasks.find(t => t.id === taskId);
        
        if (task) {
            const newStatus = task.status === 'completed' ? 'pending' : 'completed';
            await this.sync.updateTaskStatus(taskId, newStatus);
            await this.loadTasks();
        }
    }

    toggleShowCompleted() {
        this.showCompleted = !this.showCompleted;
        const toggle = document.getElementById('showCompletedToggle');
        toggle.classList.toggle('active', this.showCompleted);
        toggle.innerHTML = this.showCompleted ? 
            '<i class="fas fa-eye-slash"></i> Hide Completed' : 
            '<i class="fas fa-eye"></i> Show Completed';
        
        this.loadTasks();
    }

    openAddTaskModal() {
        document.getElementById('addTaskModal').classList.add('active');
        document.getElementById('newTaskText').value = '';
        document.getElementById('newTaskText').focus();
    }

    closeAddTaskModal() {
        document.getElementById('addTaskModal').classList.remove('active');
    }

    async createTask() {
        const text = document.getElementById('newTaskText').value.trim();
        if (!text) return;
        
        const user = this.auth.getCurrentUser();
        const task = {
            title: text,
            description: text,
            assigned_to: user.id,
            created_by: user.id,
            priority: 'medium'
        };
        
        await this.sync.createTask(task);
        this.closeAddTaskModal();
        await this.loadTasks();
    }

    async loadNotes() {
        const notes = await this.sync.getNotes();
        this.renderNotes(notes);
    }

    renderNotes(notes) {
        const notesGrid = document.getElementById('notesGrid');
        
        if (notes.length === 0) {
            notesGrid.innerHTML = '<div class="empty-state"><i class="fas fa-sticky-note"></i><p>No notes yet</p></div>';
            return;
        }
        
        notesGrid.innerHTML = notes.map(note => `
            <div class="note-item ${note.color || 'yellow'}" 
                 data-id="${note.id}" 
                 onclick="app.editNote('${note.id}')">
                <div class="note-text">${this.escapeHtml(note.content || '')}</div>
                <div class="note-date">${this.formatDate(note.updated_at || note.created_at)}</div>
            </div>
        `).join('');
    }

    openNoteModal(note = null) {
        this.currentNote = note;
        const modal = document.getElementById('noteModal');
        const title = document.getElementById('noteModalTitle');
        const text = document.getElementById('noteText');
        const deleteBtn = document.getElementById('deleteNoteBtn');
        
        if (note) {
            title.textContent = 'Edit Note';
            text.value = note.content || '';
            deleteBtn.style.display = 'inline-flex';
            
            // Set color
            document.querySelectorAll('.color-btn').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.color === (note.color || 'yellow'));
            });
        } else {
            title.textContent = 'New Note';
            text.value = '';
            deleteBtn.style.display = 'none';
            
            // Default to yellow
            document.querySelectorAll('.color-btn').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.color === 'yellow');
            });
        }
        
        modal.classList.add('active');
        text.focus();
    }

    async editNote(noteId) {
        const notes = await this.sync.getNotes();
        const note = notes.find(n => n.id === noteId);
        if (note) {
            this.openNoteModal(note);
        }
    }

    closeNoteModal() {
        document.getElementById('noteModal').classList.remove('active');
        this.currentNote = null;
    }

    async saveNote() {
        const content = document.getElementById('noteText').value.trim();
        if (!content) return;
        
        const color = document.querySelector('.color-btn.active').dataset.color;
        const user = this.auth.getCurrentUser();
        
        const note = {
            ...(this.currentNote || {}),
            content: content,
            color: color,
            user_id: user.id
        };
        
        await this.sync.saveNote(note);
        this.closeNoteModal();
        await this.loadNotes();
    }

    async deleteNote() {
        if (!this.currentNote) return;
        
        if (confirm('Are you sure you want to delete this note?')) {
            await this.sync.deleteNote(this.currentNote.id);
            this.closeNoteModal();
            await this.loadNotes();
        }
    }

    async refresh() {
        if (this.currentView === 'tasks') {
            await this.loadTasks();
        } else if (this.currentView === 'notes') {
            await this.loadNotes();
        }
        
        // Sync if online
        if (navigator.onLine) {
            await this.sync.processSyncQueue();
        }
    }

    async manualSync() {
        const syncBtn = document.getElementById('syncBtn');
        syncBtn.classList.add('fa-spin');
        
        await this.sync.processSyncQueue();
        await this.refresh();
        
        setTimeout(() => {
            syncBtn.classList.remove('fa-spin');
        }, 500);
    }

    startAutoSync() {
        // Sync every 30 seconds when online
        this.autoSyncInterval = setInterval(() => {
            if (navigator.onLine) {
                this.sync.processSyncQueue();
            }
        }, 30000);
    }

    stopAutoSync() {
        if (this.autoSyncInterval) {
            clearInterval(this.autoSyncInterval);
        }
    }

    updateOnlineStatus(isOnline) {
        const indicator = document.getElementById('offlineIndicator');
        const message = document.getElementById('offlineMessage');
        
        if (isOnline) {
            indicator.style.display = 'none';
            message.classList.remove('active');
        } else {
            indicator.style.display = 'flex';
            message.classList.add('active');
        }
    }

    updateLastSyncTime() {
        const lastSync = this.sync?.lastSyncTime;
        const element = document.getElementById('lastSyncTime');
        
        if (lastSync) {
            const date = new Date(lastSync);
            element.textContent = `Last sync: ${this.formatTime(date)}`;
        } else {
            element.textContent = 'Last sync: Never';
        }
    }

    formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        const now = new Date();
        const diff = now - date;
        
        // Today
        if (diff < 86400000 && date.getDate() === now.getDate()) {
            return this.formatTime(date);
        }
        
        // Yesterday
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);
        if (date.getDate() === yesterday.getDate() && date.getMonth() === yesterday.getMonth()) {
            return 'Yesterday';
        }
        
        // This week
        if (diff < 604800000) {
            const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
            return days[date.getDay()];
        }
        
        // Older
        return `${date.getMonth() + 1}/${date.getDate()}`;
    }

    formatTime(date) {
        const hours = date.getHours();
        const minutes = date.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        const displayHours = hours % 12 || 12;
        const displayMinutes = minutes < 10 ? '0' + minutes : minutes;
        return `${displayHours}:${displayMinutes} ${ampm}`;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.app = new BeWellMobileApp();
});