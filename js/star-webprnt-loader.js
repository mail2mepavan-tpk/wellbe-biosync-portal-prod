/**
 * Star WebPRNT SDK Loader
 * Dynamically loads Star Micronics WebPRNT SDK for thermal printer integration
 * Created: November 5, 2025
 */

class StarWebPRNTLoader {
    constructor() {
        this.isLoaded = false;
        this.isLoading = false;
        this.loadPromise = null;
    }

    /**
     * Load Star WebPRNT SDK dynamically
     */
    async loadSDK() {
        if (this.isLoaded) {
            return true;
        }

        if (this.isLoading) {
            return await this.loadPromise;
        }

        this.isLoading = true;
        this.loadPromise = this._performLoad();
        
        try {
            const result = await this.loadPromise;
            this.isLoaded = result;
            return result;
        } finally {
            this.isLoading = false;
        }
    }

    async _performLoad() {
        try {
            console.log('📦 Loading Star WebPRNT SDK...');

            // Create and inject Star WebPRNT SDK script
            const script = document.createElement('script');
            script.src = 'https://cdn.star-m.jp/starmicronics/webprnt/release/webprnt.js';
            script.type = 'text/javascript';

            // Create promise to wait for script load
            const loadPromise = new Promise((resolve, reject) => {
                script.onload = () => {
                    console.log('✅ Star WebPRNT SDK loaded successfully');
                    resolve(true);
                };
                script.onerror = () => {
                    console.error('❌ Failed to load Star WebPRNT SDK from CDN');
                    // Fallback to local implementation
                    this._createFallbackSDK();
                    resolve(true);
                };
            });

            // Inject script into document
            document.head.appendChild(script);

            return await loadPromise;

        } catch (error) {
            console.error('❌ Error loading Star WebPRNT SDK:', error);
            // Create fallback implementation
            this._createFallbackSDK();
            return true;
        }
    }

    /**
     * Create fallback SDK implementation for development/testing
     */
    _createFallbackSDK() {
        console.log('🔧 Creating fallback Star WebPRNT implementation...');

        // Basic StarWebPrintBuilder implementation for development
        window.StarWebPrintBuilder = class {
            constructor() {
                this.commands = [];
                this.currentAlignment = 'left';
                this.currentTextSize = { width: 1, height: 1 };
            }

            static get AlignmentPosition() {
                return {
                    Left: 'left',
                    Center: 'center',
                    Right: 'right'
                };
            }

            alignment(position) {
                this.currentAlignment = position;
                this.commands.push({ type: 'alignment', value: position });
                return this;
            }

            characterSpace(space) {
                this.commands.push({ type: 'characterSpace', value: space });
                return this;
            }

            textSize(width, height) {
                this.currentTextSize = { width, height };
                this.commands.push({ type: 'textSize', width, height });
                return this;
            }

            text(content) {
                this.commands.push({ type: 'text', value: content, size: {...this.currentTextSize}, alignment: this.currentAlignment });
                return this;
            }

            cut() {
                this.commands.push({ type: 'cut' });
                return this;
            }

            getCommand() {
                // Return command structure for fallback
                return {
                    type: 'fallback',
                    commands: this.commands,
                    generatedAt: new Date().toISOString()
                };
            }
        };

        console.log('✅ Fallback Star WebPRNT SDK created');
    }

    /**
     * Check if SDK is available
     */
    isSDKAvailable() {
        return typeof StarWebPrintBuilder !== 'undefined';
    }

    /**
     * Get SDK status
     */
    getStatus() {
        return {
            isLoaded: this.isLoaded,
            isLoading: this.isLoading,
            isAvailable: this.isSDKAvailable(),
            sdkType: window.StarWebPrintBuilder?.prototype?.getCommand ? 'official' : 'fallback'
        };
    }
}

// Global instance
window.starWebPRNTLoader = new StarWebPRNTLoader();

// Auto-load on page ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.starWebPRNTLoader.loadSDK();
    });
} else {
    // Document already loaded
    window.starWebPRNTLoader.loadSDK();
}

console.log('📦 Star WebPRNT Loader initialized');