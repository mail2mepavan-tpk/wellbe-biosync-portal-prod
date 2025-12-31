// Be Well Mobile - Sync Module
// Handles offline storage and synchronization with Supabase

class SyncManager {
    constructor() {
        this.TASKS_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co';
        this.TASKS_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
        
        this.NOTES_URL = 'https://ecobmlezbqjbmsmhjwgi.supabase.co';
        this.NOTES_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVjb2JtbGV6YnFqYm1zbWhqd2dpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjEzMTEyMjksImV4cCI6MjAzNjg4NzIyOX0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI';
        
        this.syncQueue = [];
        this.isOnline = navigator.onLine;
        this.lastSyncTime = localStorage.getItem('lastSyncTime') || null;
        
        // Initialize IndexedDB
        this.initDB();
        
        // Set up online/offline listeners
        window.addEventListener('online', () => this.handleOnline());
        window.addEventListener('offline', () => this.handleOffline());
    }

    // Initialize IndexedDB for offline storage
    async initDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open('BeWellMobileDB', 1);
            
            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                resolve();
            };
            
            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                
                // Tasks store
                if (!db.objectStoreNames.contains('tasks')) {
                    const tasksStore = db.createObjectStore('tasks', { keyPath: 'id' });
                    tasksStore.createIndex('assigned_to', 'assigned_to');
                    tasksStore.createIndex('status', 'status');
                    tasksStore.createIndex('sync_status', 'sync_status');
                }
                
                // Notes store
                if (!db.objectStoreNames.contains('notes')) {
                    const notesStore = db.createObjectStore('notes', { keyPath: 'id' });
                    notesStore.createIndex('user_id', 'user_id');
                    notesStore.createIndex('sync_status', 'sync_status');
                }
                
                // Sync queue store
                if (!db.objectStoreNames.contains('syncQueue')) {
                    const syncStore = db.createObjectStore('syncQueue', { keyPath: 'id', autoIncrement: true });
                    syncStore.createIndex('timestamp', 'timestamp');
                }
            };
        });
    }

    // Handle coming online
    async handleOnline() {
        this.isOnline = true;
        window.app?.updateOnlineStatus(true);
        
        // Process sync queue
        await this.processSyncQueue();
    }

    // Handle going offline
    handleOffline() {
        this.isOnline = false;
        window.app?.updateOnlineStatus(false);
    }

    // Get all tasks for current user
    async getTasks(userId) {
        if (this.isOnline) {
            try {
                // Fetch from Supabase
                const response = await fetch(
                    `${this.TASKS_URL}/rest/v1/tasks?assigned_to=eq.${userId}&status=neq.cancelled&order=created_at.desc`,
                    {
                        headers: {
                            'apikey': this.TASKS_KEY,
                            'Authorization': `Bearer ${this.TASKS_KEY}`
                        }
                    }
                );

                if (response.ok) {
                    const tasks = await response.json();
                    
                    // Store in IndexedDB for offline access
                    await this.storeTasks(tasks);
                    
                    return tasks;
                }
            } catch (error) {
                console.error('Error fetching tasks:', error);
            }
        }
        
        // Fallback to IndexedDB
        return await this.getTasksFromDB(userId);
    }

    // Store tasks in IndexedDB
    async storeTasks(tasks) {
        const transaction = this.db.transaction(['tasks'], 'readwrite');
        const store = transaction.objectStore('tasks');
        
        for (const task of tasks) {
            task.sync_status = 'synced';
            await store.put(task);
        }
    }

    // Get tasks from IndexedDB
    async getTasksFromDB(userId) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['tasks'], 'readonly');
            const store = transaction.objectStore('tasks');
            const index = store.index('assigned_to');
            const request = index.getAll(userId);
            
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    // Update task status
    async updateTaskStatus(taskId, status) {
        const update = {
            id: taskId,
            status: status,
            updated_at: new Date().toISOString()
        };

        if (this.isOnline) {
            try {
                const response = await fetch(
                    `${this.TASKS_URL}/rest/v1/tasks?id=eq.${taskId}`,
                    {
                        method: 'PATCH',
                        headers: {
                            'apikey': this.TASKS_KEY,
                            'Authorization': `Bearer ${this.TASKS_KEY}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(update)
                    }
                );

                if (response.ok) {
                    // Update local copy
                    await this.updateTaskInDB(taskId, { status, sync_status: 'synced' });
                    return true;
                }
            } catch (error) {
                console.error('Error updating task:', error);
            }
        }
        
        // Queue for sync
        await this.addToSyncQueue('updateTask', update);
        await this.updateTaskInDB(taskId, { status, sync_status: 'pending' });
        return true;
    }

    // Update task in IndexedDB
    async updateTaskInDB(taskId, updates) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['tasks'], 'readwrite');
            const store = transaction.objectStore('tasks');
            const request = store.get(taskId);
            
            request.onsuccess = () => {
                const task = request.result;
                if (task) {
                    Object.assign(task, updates);
                    store.put(task);
                    resolve();
                }
            };
            
            request.onerror = () => reject(request.error);
        });
    }

    // Create new task
    async createTask(task) {
        const newTask = {
            ...task,
            id: `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            created_at: new Date().toISOString(),
            status: 'pending'
        };

        if (this.isOnline) {
            try {
                const response = await fetch(
                    `${this.TASKS_URL}/rest/v1/tasks`,
                    {
                        method: 'POST',
                        headers: {
                            'apikey': this.TASKS_KEY,
                            'Authorization': `Bearer ${this.TASKS_KEY}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(newTask)
                    }
                );

                if (response.ok) {
                    const created = await response.json();
                    newTask.id = created[0].id;
                    newTask.sync_status = 'synced';
                    await this.storeTaskInDB(newTask);
                    return newTask;
                }
            } catch (error) {
                console.error('Error creating task:', error);
            }
        }
        
        // Queue for sync
        await this.addToSyncQueue('createTask', newTask);
        newTask.sync_status = 'pending';
        await this.storeTaskInDB(newTask);
        return newTask;
    }

    // Store single task in DB
    async storeTaskInDB(task) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['tasks'], 'readwrite');
            const store = transaction.objectStore('tasks');
            const request = store.put(task);
            
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    // Get all notes
    async getNotes() {
        if (this.isOnline) {
            try {
                const response = await fetch(
                    `${this.NOTES_URL}/rest/v1/notes?is_deleted=eq.false&order=created_at.desc`,
                    {
                        headers: {
                            'apikey': this.NOTES_KEY,
                            'Authorization': `Bearer ${this.NOTES_KEY}`
                        }
                    }
                );

                if (response.ok) {
                    const notes = await response.json();
                    await this.storeNotes(notes);
                    return notes;
                }
            } catch (error) {
                console.error('Error fetching notes:', error);
            }
        }
        
        return await this.getNotesFromDB();
    }

    // Store notes in IndexedDB
    async storeNotes(notes) {
        const transaction = this.db.transaction(['notes'], 'readwrite');
        const store = transaction.objectStore('notes');
        
        for (const note of notes) {
            note.sync_status = 'synced';
            await store.put(note);
        }
    }

    // Get notes from IndexedDB
    async getNotesFromDB() {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['notes'], 'readonly');
            const store = transaction.objectStore('notes');
            const request = store.getAll();
            
            request.onsuccess = () => {
                const notes = request.result.filter(n => !n.is_deleted);
                resolve(notes);
            };
            request.onerror = () => reject(request.error);
        });
    }

    // Create or update note
    async saveNote(note) {
        const isNew = !note.id;
        
        if (isNew) {
            note.id = `note_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            note.created_at = new Date().toISOString();
        }
        
        note.updated_at = new Date().toISOString();

        if (this.isOnline) {
            try {
                const method = isNew ? 'POST' : 'PATCH';
                const url = isNew ? 
                    `${this.NOTES_URL}/rest/v1/notes` : 
                    `${this.NOTES_URL}/rest/v1/notes?id=eq.${note.id}`;
                
                const response = await fetch(url, {
                    method: method,
                    headers: {
                        'apikey': this.NOTES_KEY,
                        'Authorization': `Bearer ${this.NOTES_KEY}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(note)
                });

                if (response.ok) {
                    note.sync_status = 'synced';
                    await this.storeNoteInDB(note);
                    return note;
                }
            } catch (error) {
                console.error('Error saving note:', error);
            }
        }
        
        // Queue for sync
        await this.addToSyncQueue(isNew ? 'createNote' : 'updateNote', note);
        note.sync_status = 'pending';
        await this.storeNoteInDB(note);
        return note;
    }

    // Store single note in DB
    async storeNoteInDB(note) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['notes'], 'readwrite');
            const store = transaction.objectStore('notes');
            const request = store.put(note);
            
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    // Delete note (soft delete)
    async deleteNote(noteId) {
        const update = {
            id: noteId,
            is_deleted: true,
            deleted_at: new Date().toISOString()
        };

        if (this.isOnline) {
            try {
                const response = await fetch(
                    `${this.NOTES_URL}/rest/v1/notes?id=eq.${noteId}`,
                    {
                        method: 'PATCH',
                        headers: {
                            'apikey': this.NOTES_KEY,
                            'Authorization': `Bearer ${this.NOTES_KEY}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify(update)
                    }
                );

                if (response.ok) {
                    await this.updateNoteInDB(noteId, { is_deleted: true, sync_status: 'synced' });
                    return true;
                }
            } catch (error) {
                console.error('Error deleting note:', error);
            }
        }
        
        // Queue for sync
        await this.addToSyncQueue('deleteNote', update);
        await this.updateNoteInDB(noteId, { is_deleted: true, sync_status: 'pending' });
        return true;
    }

    // Update note in IndexedDB
    async updateNoteInDB(noteId, updates) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['notes'], 'readwrite');
            const store = transaction.objectStore('notes');
            const request = store.get(noteId);
            
            request.onsuccess = () => {
                const note = request.result;
                if (note) {
                    Object.assign(note, updates);
                    store.put(note);
                    resolve();
                }
            };
            
            request.onerror = () => reject(request.error);
        });
    }

    // Add to sync queue
    async addToSyncQueue(action, data) {
        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['syncQueue'], 'readwrite');
            const store = transaction.objectStore('syncQueue');
            
            const queueItem = {
                action: action,
                data: data,
                timestamp: new Date().toISOString()
            };
            
            const request = store.add(queueItem);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    // Process sync queue
    async processSyncQueue() {
        if (!this.isOnline) return;
        
        const transaction = this.db.transaction(['syncQueue'], 'readonly');
        const store = transaction.objectStore('syncQueue');
        const request = store.getAll();
        
        request.onsuccess = async () => {
            const items = request.result;
            
            for (const item of items) {
                try {
                    await this.processSyncItem(item);
                    
                    // Remove from queue
                    const deleteTransaction = this.db.transaction(['syncQueue'], 'readwrite');
                    const deleteStore = deleteTransaction.objectStore('syncQueue');
                    deleteStore.delete(item.id);
                } catch (error) {
                    console.error('Error processing sync item:', error);
                }
            }
            
            // Update last sync time
            this.lastSyncTime = new Date().toISOString();
            localStorage.setItem('lastSyncTime', this.lastSyncTime);
            window.app?.updateLastSyncTime();
        };
    }

    // Process individual sync item
    async processSyncItem(item) {
        switch (item.action) {
            case 'updateTask':
                await this.syncUpdateTask(item.data);
                break;
            case 'createTask':
                await this.syncCreateTask(item.data);
                break;
            case 'createNote':
                await this.syncCreateNote(item.data);
                break;
            case 'updateNote':
                await this.syncUpdateNote(item.data);
                break;
            case 'deleteNote':
                await this.syncDeleteNote(item.data);
                break;
        }
    }

    // Sync task update
    async syncUpdateTask(data) {
        const response = await fetch(
            `${this.TASKS_URL}/rest/v1/tasks?id=eq.${data.id}`,
            {
                method: 'PATCH',
                headers: {
                    'apikey': this.TASKS_KEY,
                    'Authorization': `Bearer ${this.TASKS_KEY}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            }
        );

        if (response.ok) {
            await this.updateTaskInDB(data.id, { sync_status: 'synced' });
        }
    }

    // Sync task creation
    async syncCreateTask(data) {
        const response = await fetch(
            `${this.TASKS_URL}/rest/v1/tasks`,
            {
                method: 'POST',
                headers: {
                    'apikey': this.TASKS_KEY,
                    'Authorization': `Bearer ${this.TASKS_KEY}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            }
        );

        if (response.ok) {
            await this.updateTaskInDB(data.id, { sync_status: 'synced' });
        }
    }

    // Sync note creation
    async syncCreateNote(data) {
        const response = await fetch(
            `${this.NOTES_URL}/rest/v1/notes`,
            {
                method: 'POST',
                headers: {
                    'apikey': this.NOTES_KEY,
                    'Authorization': `Bearer ${this.NOTES_KEY}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            }
        );

        if (response.ok) {
            await this.updateNoteInDB(data.id, { sync_status: 'synced' });
        }
    }

    // Sync note update
    async syncUpdateNote(data) {
        const response = await fetch(
            `${this.NOTES_URL}/rest/v1/notes?id=eq.${data.id}`,
            {
                method: 'PATCH',
                headers: {
                    'apikey': this.NOTES_KEY,
                    'Authorization': `Bearer ${this.NOTES_KEY}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            }
        );

        if (response.ok) {
            await this.updateNoteInDB(data.id, { sync_status: 'synced' });
        }
    }

    // Sync note deletion
    async syncDeleteNote(data) {
        const response = await fetch(
            `${this.NOTES_URL}/rest/v1/notes?id=eq.${data.id}`,
            {
                method: 'PATCH',
                headers: {
                    'apikey': this.NOTES_KEY,
                    'Authorization': `Bearer ${this.NOTES_KEY}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            }
        );

        if (response.ok) {
            await this.updateNoteInDB(data.id, { sync_status: 'synced' });
        }
    }
}

// Export for use in app.js
window.SyncManager = SyncManager;