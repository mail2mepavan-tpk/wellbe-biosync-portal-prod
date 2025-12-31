// Configuration loader for Be Well website
// This fetches configuration from the secure Netlify function
// preventing API keys from being exposed in client-side code

window.BeWellConfigLoader = {
    config: null,
    loaded: false,
    loading: false,
    callbacks: [],

    // Load configuration from Netlify function
    async load() {
        if (this.loaded) {
            return this.config;
        }

        if (this.loading) {
            // Wait for ongoing load to complete
            return new Promise((resolve) => {
                this.callbacks.push(resolve);
            });
        }

        this.loading = true;

        try {
            // Fetch configuration from Netlify function
            const response = await fetch('/.netlify/functions/config');
            
            if (!response.ok) {
                throw new Error(`Config fetch failed: ${response.status}`);
            }

            const config = await response.json();
            
            // Merge with any existing window.BeWellConfig
            this.config = {
                ...window.BeWellConfig,
                api: {
                    ...window.BeWellConfig?.api,
                    ...config
                },
                features: {
                    ...window.BeWellConfig?.features,
                    ...config.features
                }
            };

            // Update window.BeWellConfig
            window.BeWellConfig = this.config;
            
            this.loaded = true;
            this.loading = false;

            // Notify waiting callbacks
            this.callbacks.forEach(cb => cb(this.config));
            this.callbacks = [];

            console.log('✅ Configuration loaded successfully');
            return this.config;

        } catch (error) {
            console.error('❌ Failed to load configuration:', error);
            
            // Fall back to existing config or defaults
            this.config = window.BeWellConfig || {
                api: {
                    supabase: {
                        url: 'https://atkfcwdmmwayzyixlpum.supabase.co',
                        anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI'
                    },
                    supabaseNotes: {
                        url: 'https://atkfcwdmmwayzyixlpum.supabase.co',
                        anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzY4NjExODYsImV4cCI6MjA1MjQzNzE4Nn0.wYt2r3Ke42e83vxN72hy-g5f2p7Y5B8x2_WfTrlGvnc'
                    }
                }
            };

            this.loaded = true;
            this.loading = false;

            // Notify waiting callbacks
            this.callbacks.forEach(cb => cb(this.config));
            this.callbacks = [];

            return this.config;
        }
    },

    // Get a specific configuration value
    async get(path) {
        const config = await this.load();
        const keys = path.split('.');
        let value = config;
        
        for (const key of keys) {
            if (value && typeof value === 'object' && key in value) {
                value = value[key];
            } else {
                return undefined;
            }
        }
        
        return value;
    },

    // Initialize Supabase with loaded configuration
    async initSupabase() {
        const config = await this.load();
        
        if (!window.supabase) {
            console.error('Supabase library not loaded');
            return null;
        }

        // Initialize main Supabase client
        const supabaseClient = window.supabase.createClient(
            config.api.supabase.url,
            config.api.supabase.anonKey
        );

        // Initialize notes Supabase client if needed
        const supabaseNotesClient = window.supabase.createClient(
            config.api.supabaseNotes.url,
            config.api.supabaseNotes.anonKey
        );

        return {
            main: supabaseClient,
            notes: supabaseNotesClient
        };
    }
};

// Auto-load configuration on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.BeWellConfigLoader.load();
    });
} else {
    window.BeWellConfigLoader.load();
}