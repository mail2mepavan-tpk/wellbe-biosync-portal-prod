/**
 * Dr. Bio Force Initialization - Debug Version
 * This version bypasses the path check and always initializes
 */

(function() {
    'use strict';
    
    console.log('Dr. Bio Force: Starting initialization...');
    console.log('Dr. Bio Force: Current pathname:', window.location.pathname);

    class DrBioChat {
        constructor() {
            console.log('Dr. Bio Force: Constructor called');
            this.isOpen = false;
            this.messageHistory = [];
            this.sessionId = this.generateSessionId();
            this.uploadedFiles = [];
            console.log('Dr. Bio Force: Session ID:', this.sessionId);
            this.init();
            console.log('Dr. Bio Force: Initialization complete');
        }

        generateSessionId() {
            return 'drbio_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        }

        init() {
            console.log('Dr. Bio Force: init() called');
            this.createChatWidget();
            this.attachEventListeners();
            this.addInitialMessage();
            console.log('Dr. Bio Force: init() complete');
        }

        createChatWidget() {
            console.log('Dr. Bio Force: createChatWidget() called');
            
            // Check if container already exists
            const existingContainer = document.querySelector('.dr-bio-container');
            if (existingContainer) {
                console.log('Dr. Bio Force: Removing existing container');
                existingContainer.remove();
            }
            
            // Main container
            this.container = document.createElement('div');
            this.container.className = 'dr-bio-container';
            console.log('Dr. Bio Force: Container created:', this.container);
            
            // Create the HTML
            this.container.innerHTML = `
                <!-- Floating button -->
                <button class="dr-bio-button" id="drBioButton">
                    <div class="dr-bio-icon">🔬</div>
                    <span class="dr-bio-label">Dr. Bio</span>
                </button>

                <!-- Chat window -->
                <div class="dr-bio-chat" id="drBioChat" style="display: none;">
                    <div class="dr-bio-header">
                        <div class="dr-bio-title">
                            <span class="dr-bio-avatar">🔬</span>
                            <h3>Dr. Bio - Lab Analysis Assistant</h3>
                        </div>
                        <div class="dr-bio-header-actions">
                            <button class="dr-bio-close" id="drBioClose">×</button>
                        </div>
                    </div>

                    <div class="dr-bio-messages" id="drBioMessages">
                        <!-- Messages will be inserted here -->
                    </div>

                    <div class="dr-bio-input-area">
                        <textarea 
                            class="dr-bio-input" 
                            id="drBioInput" 
                            placeholder="Ask about lab results..."
                            rows="1"
                        ></textarea>
                        <button class="dr-bio-send" id="drBioSend" disabled>Send</button>
                    </div>
                </div>
            `;

            // Append to body
            console.log('Dr. Bio Force: Appending container to body...');
            document.body.appendChild(this.container);
            console.log('Dr. Bio Force: Container appended to body');
            
            // Add some inline styles to ensure visibility
            this.container.style.cssText = 'position: fixed !important; bottom: 20px !important; right: 20px !important; z-index: 99999 !important;';
            
            // Cache DOM elements
            this.button = document.getElementById('drBioButton');
            this.chat = document.getElementById('drBioChat');
            this.closeBtn = document.getElementById('drBioClose');
            this.messagesEl = document.getElementById('drBioMessages');
            this.input = document.getElementById('drBioInput');
            this.sendBtn = document.getElementById('drBioSend');
            
            // Ensure button is visible
            if (this.button) {
                this.button.style.cssText = 'display: flex !important; visibility: visible !important;';
                console.log('Dr. Bio Force: Button styles applied');
            }
        }

        attachEventListeners() {
            console.log('Dr. Bio Force: Attaching event listeners...');
            
            if (this.button) {
                this.button.addEventListener('click', () => this.toggleChat());
            }
            if (this.closeBtn) {
                this.closeBtn.addEventListener('click', () => this.closeChat());
            }
            if (this.sendBtn) {
                this.sendBtn.addEventListener('click', () => this.sendMessage());
            }
            if (this.input) {
                this.input.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        this.sendMessage();
                    }
                });
                this.input.addEventListener('input', () => {
                    this.sendBtn.disabled = !this.input.value.trim();
                });
            }
        }

        toggleChat() {
            this.isOpen = !this.isOpen;
            if (this.isOpen) {
                this.chat.style.display = 'flex';
                this.button.style.display = 'none';
                this.input.focus();
            } else {
                this.closeChat();
            }
        }

        closeChat() {
            this.isOpen = false;
            this.chat.style.display = 'none';
            this.button.style.display = 'flex';
        }

        addInitialMessage() {
            this.addMessage('assistant', 'Hello! I\'m Dr. Bio. This is a test version for debugging.');
        }

        addMessage(type, content) {
            const message = {
                type: type,
                content: content,
                timestamp: new Date().toISOString()
            };
            this.messageHistory.push(message);
            this.renderMessage(message);
        }

        renderMessage(message) {
            const messageEl = document.createElement('div');
            messageEl.className = `dr-bio-message dr-bio-message-${message.type}`;
            messageEl.style.padding = '10px';
            messageEl.style.margin = '5px';
            messageEl.style.borderRadius = '8px';
            messageEl.style.background = message.type === 'user' ? '#e3f2fd' : '#f5f5f5';
            messageEl.textContent = message.content;
            this.messagesEl.appendChild(messageEl);
        }

        sendMessage() {
            const text = this.input.value.trim();
            if (!text) return;
            
            this.addMessage('user', text);
            this.input.value = '';
            this.sendBtn.disabled = true;
            
            // Simulate response
            setTimeout(() => {
                this.addMessage('assistant', 'This is a test response. The full Dr. Bio functionality is not active in this debug version.');
            }, 1000);
        }
    }

    // Make the class available globally
    window.DrBioChat = DrBioChat;

    // Initialize Dr. Bio when DOM is ready
    function initializeDrBio() {
        try {
            console.log('Dr. Bio Force: Creating instance...');
            window.drBio = new DrBioChat();
            console.log('Dr. Bio Force: Instance created successfully:', window.drBio);
            
            // Double-check visibility
            const button = document.getElementById('drBioButton');
            if (button) {
                const rect = button.getBoundingClientRect();
                console.log('Dr. Bio Force: Button position:', rect);
                console.log('Dr. Bio Force: Button computed style:', {
                    display: window.getComputedStyle(button).display,
                    visibility: window.getComputedStyle(button).visibility,
                    opacity: window.getComputedStyle(button).opacity
                });
            }
        } catch (error) {
            console.error('Dr. Bio Force: Error during initialization:', error);
            console.error('Dr. Bio Force: Stack trace:', error.stack);
        }
    }

    if (document.readyState === 'loading') {
        console.log('Dr. Bio Force: Waiting for DOMContentLoaded...');
        document.addEventListener('DOMContentLoaded', initializeDrBio);
    } else {
        console.log('Dr. Bio Force: Document already loaded, initializing...');
        // Small delay to ensure all other scripts have loaded
        setTimeout(initializeDrBio, 100);
    }

})();