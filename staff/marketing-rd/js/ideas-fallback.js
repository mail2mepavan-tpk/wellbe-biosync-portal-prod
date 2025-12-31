// Fallback storage for ideas when Supabase isn't working
// This ensures Gabby can still enter ideas while we fix the database

class IdeasFallbackStorage {
    constructor() {
        this.storageKey = 'marketing_ideas_fallback';
        this.syncKey = 'marketing_ideas_pending_sync';
    }

    // Get all ideas from localStorage
    getIdeas() {
        try {
            const stored = localStorage.getItem(this.storageKey);
            return stored ? JSON.parse(stored) : [];
        } catch (e) {
            console.error('Error reading fallback storage:', e);
            return [];
        }
    }

    // Save ideas to localStorage
    saveIdeas(ideas) {
        try {
            localStorage.setItem(this.storageKey, JSON.stringify(ideas));
            return true;
        } catch (e) {
            console.error('Error saving to fallback storage:', e);
            return false;
        }
    }

    // Add a new idea
    addIdea(ideaData) {
        const ideas = this.getIdeas();
        const newIdea = {
            ...ideaData,
            id: 'local_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
            created_at: new Date().toISOString(),
            is_local: true // Mark as needing sync
        };
        ideas.unshift(newIdea); // Add to beginning
        this.saveIdeas(ideas);
        
        // Also add to pending sync
        this.addToPendingSync(newIdea);
        
        return newIdea;
    }

    // Update an existing idea
    updateIdea(ideaId, updates) {
        const ideas = this.getIdeas();
        const index = ideas.findIndex(i => i.id === ideaId);
        if (index !== -1) {
            ideas[index] = {
                ...ideas[index],
                ...updates,
                updated_at: new Date().toISOString()
            };
            this.saveIdeas(ideas);
            
            // Add to pending sync if it's a local idea
            if (ideas[index].is_local) {
                this.addToPendingSync(ideas[index]);
            }
            
            return ideas[index];
        }
        return null;
    }

    // Delete an idea
    deleteIdea(ideaId) {
        const ideas = this.getIdeas();
        const filtered = ideas.filter(i => i.id !== ideaId);
        this.saveIdeas(filtered);
        
        // Remove from pending sync
        this.removeFromPendingSync(ideaId);
        
        return true;
    }

    // Get ideas that need to be synced
    getPendingSync() {
        try {
            const stored = localStorage.getItem(this.syncKey);
            return stored ? JSON.parse(stored) : [];
        } catch (e) {
            return [];
        }
    }

    // Add idea to pending sync queue
    addToPendingSync(idea) {
        const pending = this.getPendingSync();
        const exists = pending.findIndex(i => i.id === idea.id);
        if (exists !== -1) {
            pending[exists] = idea; // Update existing
        } else {
            pending.push(idea); // Add new
        }
        localStorage.setItem(this.syncKey, JSON.stringify(pending));
    }

    // Remove from pending sync
    removeFromPendingSync(ideaId) {
        const pending = this.getPendingSync();
        const filtered = pending.filter(i => i.id !== ideaId);
        localStorage.setItem(this.syncKey, JSON.stringify(filtered));
    }

    // Try to sync pending ideas to Supabase
    async syncToSupabase(supabase) {
        const pending = this.getPendingSync();
        if (pending.length === 0) return { success: 0, failed: 0 };

        let success = 0;
        let failed = 0;

        for (const idea of pending) {
            try {
                // Remove local-only fields
                const { id, is_local, ...ideaData } = idea;
                
                // Fix category values that don't match database constraint
                const categoryMap = {
                    'service': 'product',
                    'tech': 'process',
                    'technology': 'process',
                    'new service': 'product'
                };
                
                if (categoryMap[ideaData.category]) {
                    ideaData.category = categoryMap[ideaData.category];
                }
                
                // Ensure category is valid
                const validCategories = ['campaign', 'social', 'event', 'product', 'process', 'partnership', 'other'];
                if (!validCategories.includes(ideaData.category)) {
                    ideaData.category = 'other';
                }
                
                const { data, error } = await supabase
                    .from('marketing_ideas')
                    .insert(ideaData)
                    .select()
                    .single();

                if (!error && data) {
                    // Success! Update local storage with real ID
                    const ideas = this.getIdeas();
                    const index = ideas.findIndex(i => i.id === id);
                    if (index !== -1) {
                        ideas[index] = { ...data, is_local: false };
                        this.saveIdeas(ideas);
                    }
                    
                    // Remove from pending sync
                    this.removeFromPendingSync(id);
                    success++;
                } else {
                    failed++;
                    console.error('Failed to sync idea:', error);
                }
            } catch (e) {
                failed++;
                console.error('Error syncing idea:', e);
            }
        }

        return { success, failed };
    }
}

// Export for use in ideas-supabase.js
window.IdeasFallbackStorage = IdeasFallbackStorage;