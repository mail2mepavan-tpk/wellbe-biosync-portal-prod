// IT Ideas Manager - Handles storage and management of IT improvement ideas
// This will be enhanced to use Supabase in the future, currently uses localStorage

class ITIdeasManager {
    constructor() {
        this.storageKey = 'bewell-it-ideas';
        this.ideas = this.loadIdeas();
    }
    
    loadIdeas() {
        const stored = localStorage.getItem(this.storageKey);
        if (stored) {
            return JSON.parse(stored);
        }
        
        // Initialize with the ordering system idea
        return [{
            id: 'ordering-system-2025-09-06',
            title: 'Tablet-Based Ordering & Distribution System',
            status: 'proposed', // proposed, review, approved, development, completed
            priority: 'high', // high, medium, low
            dateAdded: '2025-09-06',
            requestedBy: 'Silvio',
            description: 'Create a tablet-based ordering system where each location can add items they need to a distribution list.',
            category: 'inventory',
            estimatedEffort: '1-3 weeks',
            impact: 'high'
        }, {
            id: 'dr-bio-practitioner-2025-09-06',
            title: 'Dr. Bio Practitioner Configuration System',
            status: 'proposed',
            priority: 'medium',
            dateAdded: '2025-09-06',
            requestedBy: 'User',
            description: 'Dr. Bayer was not showing up in the BioSync/Dr. Bio page. Need to add practitioner configuration system.',
            category: 'patient-care',
            estimatedEffort: '1-2 days',
            impact: 'medium',
            issueType: 'bug-enhancement'
        }];
    }
    
    saveIdeas() {
        localStorage.setItem(this.storageKey, JSON.stringify(this.ideas));
    }
    
    addIdea(idea) {
        idea.id = `${idea.title.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().split('T')[0]}`;
        idea.dateAdded = new Date().toISOString().split('T')[0];
        this.ideas.push(idea);
        this.saveIdeas();
        return idea;
    }
    
    updateIdea(id, updates) {
        const index = this.ideas.findIndex(i => i.id === id);
        if (index !== -1) {
            this.ideas[index] = { ...this.ideas[index], ...updates };
            this.saveIdeas();
            return this.ideas[index];
        }
        return null;
    }
    
    getIdea(id) {
        return this.ideas.find(i => i.id === id);
    }
    
    getAllIdeas() {
        return this.ideas;
    }
    
    getIdeasByStatus(status) {
        return this.ideas.filter(i => i.status === status);
    }
    
    getIdeasByCategory(category) {
        return this.ideas.filter(i => i.category === category);
    }
    
    deleteIdea(id) {
        const index = this.ideas.findIndex(i => i.id === id);
        if (index !== -1) {
            this.ideas.splice(index, 1);
            this.saveIdeas();
            return true;
        }
        return false;
    }
    
    // Future enhancement: sync with Supabase
    async syncWithDatabase() {
        // TODO: Implement Supabase sync
        console.log('Database sync not yet implemented');
    }
}

// Export for use in other files
window.ITIdeasManager = ITIdeasManager;