/**
 * Dr. Bio - AI Lab Analysis Chatbot
 * A completely isolated chat widget for BioSync reports
 * No dependencies on existing code - fully self-contained
 */

(function() {
    'use strict';

    // Only initialize on BioSync reports pages
    if (!window.location.pathname.includes('biosync-reports')) {
        return;
    }

    class DrBioChat {
        constructor() {
            this.isOpen = false;
            this.messageHistory = []; // Changed from 'messages' to avoid DOM conflict
            this.sessionId = this.generateSessionId();
            this.uploadedFiles = [];
            this.init();
        }

        generateSessionId() {
            return 'drbio_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
        }

        init() {
            // Create chat widget elements
            this.createChatWidget();
            this.attachEventListeners();
            this.addInitialMessage();
        }

        createChatWidget() {
            // Main container
            this.container = document.createElement('div');
            this.container.className = 'dr-bio-container';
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
                            <button class="dr-bio-save" id="drBioSave" title="Save to patient record">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/>
                                    <polyline points="17 21 17 13 7 13 7 21"/>
                                    <polyline points="7 3 7 8 15 8"/>
                                </svg>
                            </button>
                            <button class="dr-bio-export" id="drBioExport" title="Export conversation">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
                                    <polyline points="7 10 12 15 17 10"/>
                                    <line x1="12" y1="15" x2="12" y2="3"/>
                                </svg>
                            </button>
                            <button class="dr-bio-clear" id="drBioClear" title="Clear conversation">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <polyline points="3 6 5 6 21 6"/>
                                    <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
                                </svg>
                            </button>
                            <button class="dr-bio-print" id="drBioPrint" title="Print conversation">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                    <path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6z"/>
                                </svg>
                            </button>
                            <button class="dr-bio-close" id="drBioClose">×</button>
                        </div>
                    </div>

                    <div class="dr-bio-messages" id="drBioMessages">
                        <!-- Messages will be inserted here -->
                    </div>

                    <div class="dr-bio-upload-zone" id="drBioUploadZone" style="display: none;">
                        <div class="upload-icon">📄</div>
                        <p>Drop lab files here or click to browse</p>
                        <p class="upload-hint">PDF, JPG, PNG (max 10MB)</p>
                        <input type="file" id="drBioFileInput" accept=".pdf,.jpg,.jpeg,.png" style="display: none;">
                    </div>

                    <div class="dr-bio-input-area">
                        <div class="dr-bio-actions">
                            <button class="dr-bio-upload-btn" id="drBioUploadBtn" title="Upload lab document">
                                📎
                            </button>
                        </div>
                        <textarea 
                            class="dr-bio-input" 
                            id="drBioInput" 
                            placeholder="Ask about lab results or upload a document..."
                            rows="1"
                        ></textarea>
                        <button class="dr-bio-send" id="drBioSend" disabled>
                            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                                <path d="M22 2L11 13" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                        </button>
                    </div>
                </div>
            `;

            // Append to body
            document.body.appendChild(this.container);

            // Cache DOM elements
            this.button = document.getElementById('drBioButton');
            this.chat = document.getElementById('drBioChat');
            this.closeBtn = document.getElementById('drBioClose');
            this.printBtn = document.getElementById('drBioPrint');
            this.saveBtn = document.getElementById('drBioSave');
            this.clearBtn = document.getElementById('drBioClear');
            this.exportBtn = document.getElementById('drBioExport');
            this.messagesEl = document.getElementById('drBioMessages'); // Renamed to avoid conflict
            this.input = document.getElementById('drBioInput');
            this.sendBtn = document.getElementById('drBioSend');
            this.uploadBtn = document.getElementById('drBioUploadBtn');
            this.uploadZone = document.getElementById('drBioUploadZone');
            this.fileInput = document.getElementById('drBioFileInput');
        }

        attachEventListeners() {
            // Toggle chat
            this.button.addEventListener('click', () => this.toggleChat());
            this.closeBtn.addEventListener('click', () => this.closeChat());
            this.printBtn.addEventListener('click', () => this.printConversation());
            this.saveBtn.addEventListener('click', () => this.saveToPatient());
            this.clearBtn.addEventListener('click', () => this.clearConversation());
            this.exportBtn.addEventListener('click', () => this.exportConversation());

            // Send message
            this.sendBtn.addEventListener('click', () => this.sendMessage());
            this.input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendMessage();
                }
            });

            // Enable/disable send button
            this.input.addEventListener('input', () => {
                this.sendBtn.disabled = !this.input.value.trim();
                this.autoResizeTextarea();
            });

            // File upload
            this.uploadBtn.addEventListener('click', () => this.fileInput.click());
            this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));

            // Drag and drop
            this.uploadZone.addEventListener('click', () => this.fileInput.click());
            this.uploadZone.addEventListener('dragover', (e) => {
                e.preventDefault();
                this.uploadZone.classList.add('drag-over');
            });
            this.uploadZone.addEventListener('dragleave', () => {
                this.uploadZone.classList.remove('drag-over');
            });
            this.uploadZone.addEventListener('drop', (e) => {
                e.preventDefault();
                this.uploadZone.classList.remove('drag-over');
                this.handleFileSelect(e);
            });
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
            this.uploadZone.style.display = 'none';
        }

        autoResizeTextarea() {
            this.input.style.height = 'auto';
            this.input.style.height = Math.min(this.input.scrollHeight, 120) + 'px';
        }

        addInitialMessage() {
            this.addMessage('assistant', `Hello! I'm Dr. Bio, your AI lab analysis assistant. 
                
I can help you:
• Analyze lab results and bloodwork
• Explain what values mean
• Provide insights and suggestions
• Answer questions about health markers

Simply upload a lab document or ask me a question!`);
        }

        addMessage(type, content, file = null) {
            const message = {
                type: type,
                content: content,
                file: file,
                timestamp: new Date().toISOString()
            };

            this.messageHistory.push(message);
            this.renderMessage(message);
        }

        renderMessage(message) {
            const messageEl = document.createElement('div');
            messageEl.className = `dr-bio-message dr-bio-message-${message.type}`;

            if (message.type === 'user') {
                messageEl.innerHTML = `
                    <div class="message-content">
                        ${message.file ? `<div class="file-info">📄 ${message.file.name}</div>` : ''}
                        <div class="message-text">${this.escapeHtml(message.content)}</div>
                    </div>
                `;
            } else {
                messageEl.innerHTML = `
                    <div class="message-avatar">🔬</div>
                    <div class="message-content">
                        <div class="message-text">${this.formatAssistantMessage(message.content)}</div>
                    </div>
                `;
            }

            this.messagesEl.appendChild(messageEl);
            this.scrollToBottom();
        }

        formatAssistantMessage(content) {
            // Convert markdown-like formatting to HTML
            return content
                .replace(/\n/g, '<br>')
                .replace(/•/g, '&bull;')
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        }

        escapeHtml(text) {
            const map = {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#039;'
            };
            return text.replace(/[&<>"']/g, m => map[m]);
        }

        scrollToBottom() {
            this.messagesEl.scrollTop = this.messagesEl.scrollHeight;
        }

        async sendMessage() {
            const text = this.input.value.trim();
            if (!text && this.uploadedFiles.length === 0) return;

            // Add user message
            this.addMessage('user', text);
            
            // Clear input
            this.input.value = '';
            this.sendBtn.disabled = true;
            this.autoResizeTextarea();

            // Show typing indicator
            this.showTypingIndicator();

            try {
                // Debug: Log what we're sending
                console.log('Dr. Bio sending to API:', {
                    message: text,
                    files: this.uploadedFiles,
                    sessionId: this.sessionId,
                    filesCount: this.uploadedFiles.length,
                    firstFile: this.uploadedFiles[0]
                });
                
                // Send to backend
                const response = await this.callDrBioAPI({
                    message: text,
                    files: this.uploadedFiles,
                    sessionId: this.sessionId,
                    context: this.getPageContext()
                });

                this.hideTypingIndicator();
                
                // Add AI response
                this.addMessage('assistant', response.message);

                // Clear uploaded files after sending
                this.uploadedFiles = [];
                this.uploadZone.style.display = 'none';

            } catch (error) {
                console.error('Dr. Bio error:', error);
                this.hideTypingIndicator();
                this.addMessage('assistant', 'I apologize, but I encountered an error. Please try again or contact support if the issue persists.');
            }
        }

        async handleFileSelect(e) {
            const files = e.target.files || e.dataTransfer.files;
            if (!files.length) return;

            const file = files[0];
            
            // Validate file
            if (!this.validateFile(file)) return;

            // Show upload zone with file info
            this.uploadZone.style.display = 'flex';
            this.uploadZone.innerHTML = `
                <div class="upload-progress">
                    <div class="file-preview">
                        📄 ${file.name}
                        <span class="file-size">(${this.formatFileSize(file.size)})</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: 0%"></div>
                    </div>
                </div>
            `;

            try {
                // Upload file
                const uploadedFile = await this.uploadFile(file);
                this.uploadedFiles.push(uploadedFile);

                // Update UI
                this.uploadZone.innerHTML = `
                    <div class="upload-success">
                        ✅ ${file.name} uploaded successfully!
                        <button class="remove-file" onclick="drBio.removeFile('${uploadedFile.id}')">Remove</button>
                    </div>
                `;

                // Enable send button
                this.sendBtn.disabled = false;
                

                // Auto-send if there's a file but no message
                if (!this.input.value.trim()) {
                    this.input.value = `Please analyze this lab document: ${file.name}`;
                    this.sendMessage();
                }

            } catch (error) {
                console.error('Upload error:', error);
                this.uploadZone.innerHTML = `
                    <div class="upload-error">
                        ❌ Upload failed. Please try again.
                    </div>
                `;
            }

            // Reset file input
            this.fileInput.value = '';
        }

        validateFile(file) {
            const maxSize = 10 * 1024 * 1024; // 10MB
            const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];

            if (file.size > maxSize) {
                alert('File size must be less than 10MB');
                return false;
            }

            if (!allowedTypes.includes(file.type)) {
                alert('Please upload PDF, JPG, or PNG files only');
                return false;
            }

            return true;
        }

        formatFileSize(bytes) {
            if (bytes < 1024) return bytes + ' B';
            if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
            return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
        }
        
        formatPhoneDisplay(phone) {
            if (!phone) return '';
            const cleaned = phone.replace(/\D/g, '');
            if (cleaned.length === 10) {
                return `(${cleaned.substring(0, 3)}) ${cleaned.substring(3, 6)}-${cleaned.substring(6)}`;
            }
            return phone;
        }

        async uploadFile(file) {
            // Create FormData
            const formData = new FormData();
            formData.append('file', file);
            formData.append('sessionId', this.sessionId);
            formData.append('type', 'dr-bio-lab');

            // Upload to server
            const response = await fetch('/.netlify/functions/dr-bio-upload', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                throw new Error('Upload failed');
            }

            return await response.json();
        }

        removeFile(fileId) {
            this.uploadedFiles = this.uploadedFiles.filter(f => f.id !== fileId);
            this.uploadZone.style.display = 'none';
        }

        showTypingIndicator() {
            const indicator = document.createElement('div');
            indicator.className = 'dr-bio-message dr-bio-message-assistant typing-indicator';
            indicator.id = 'typingIndicator';
            indicator.innerHTML = `
                <div class="message-avatar">🔬</div>
                <div class="message-content">
                    <div class="typing-dots">
                        <span></span><span></span><span></span>
                    </div>
                </div>
            `;
            this.messagesEl.appendChild(indicator);
            this.scrollToBottom();
        }

        hideTypingIndicator() {
            const indicator = document.getElementById('typingIndicator');
            if (indicator) {
                indicator.remove();
            }
        }

        getPageContext() {
            // Get current patient info if viewing a report
            const patientName = document.querySelector('.patient-name')?.textContent || '';
            const patientId = document.querySelector('.patient-id')?.textContent || '';

            return {
                page: 'biosync-reports',
                patient: {
                    name: patientName,
                    id: patientId
                },
                url: window.location.href
            };
        }

        async callDrBioAPI(data) {
            const response = await fetch('/.netlify/functions/dr-bio-chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });

            if (!response.ok) {
                throw new Error('API call failed');
            }

            return await response.json();
        }
        
        printConversation() {
            // Create print window
            const printWindow = window.open('', 'Print Dr. Bio Conversation', 'height=600,width=800');
            
            // Get current date/time
            const now = new Date().toLocaleString();
            
            // Build print content
            let printContent = `
                <!DOCTYPE html>
                <html>
                <head>
                    <title>Dr. Bio Conversation - ${now}</title>
                    <style>
                        body {
                            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                            line-height: 1.6;
                            color: #333;
                            max-width: 800px;
                            margin: 0 auto;
                            padding: 20px;
                        }
                        h1 {
                            color: #2563eb;
                            border-bottom: 2px solid #2563eb;
                            padding-bottom: 10px;
                        }
                        .message {
                            margin: 20px 0;
                            padding: 15px;
                            border-radius: 8px;
                        }
                        .user-message {
                            background: #f0f9ff;
                            text-align: right;
                        }
                        .assistant-message {
                            background: #f3f4f6;
                        }
                        .message-label {
                            font-weight: bold;
                            color: #666;
                            margin-bottom: 5px;
                        }
                        .timestamp {
                            font-size: 0.9em;
                            color: #999;
                        }
                        @media print {
                            body { margin: 0; }
                        }
                    </style>
                </head>
                <body>
                    <h1>🔬 Dr. Bio Lab Analysis Assistant</h1>
                    <p class="timestamp">Printed on: ${now}</p>
                    <hr>
            `;
            
            // Add messages
            this.messageHistory.forEach(msg => {
                const messageClass = msg.type === 'user' ? 'user-message' : 'assistant-message';
                const label = msg.type === 'user' ? 'You:' : 'Dr. Bio:';
                const timestamp = new Date(msg.timestamp).toLocaleTimeString();
                
                printContent += `
                    <div class="message ${messageClass}">
                        <div class="message-label">${label}</div>
                        <div>${msg.content.replace(/\n/g, '<br>')}</div>
                        <div class="timestamp">${timestamp}</div>
                    </div>
                `;
            });
            
            printContent += `
                    <hr>
                    <p style="text-align: center; color: #999; margin-top: 30px;">
                        Be Well LifeStyle Centers - bewelllifestylecenters.com
                    </p>
                </body>
                </html>
            `;
            
            // Write content and print
            printWindow.document.write(printContent);
            printWindow.document.close();
            printWindow.focus();
            
            // Trigger print after a short delay to ensure content is loaded
            setTimeout(() => {
                printWindow.print();
                printWindow.close();
            }, 250);
        }
        
        saveToPatient() {
            // Create save dialog
            this.createSaveDialog();
        }
        
        createSaveDialog() {
            const modal = document.createElement('div');
            modal.className = 'dr-bio-save-modal';
            modal.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.5);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 100000;
            `;
            
            modal.innerHTML = `
                <div style="background: white; border-radius: 12px; padding: 2rem; max-width: 500px; width: 90%; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);">
                    <h2 style="margin-bottom: 1.5rem; color: #1e40af; display: flex; align-items: center; gap: 0.5rem;">
                        <span style="font-size: 1.5rem;">💾</span>
                        Save Lab Analysis to Patient Record
                    </h2>
                    
                    <div style="margin-bottom: 1rem;">
                        <label style="display: block; margin-bottom: 0.5rem; color: #374151; font-weight: 600;">
                            <span style="font-size: 1.5rem;">🔍</span> Search Patient
                        </label>
                        <input type="text" id="drBioPatientSearch" placeholder="Enter patient name or phone..." 
                               style="width: 100%; padding: 0.75rem; border: 2px solid #e5e7eb; border-radius: 8px; font-size: 16px;"
                               autocomplete="off">
                        <div id="drBioPatientResults" style="margin-top: 0.5rem; max-height: 200px; overflow-y: auto;"></div>
                    </div>
                    
                    <div id="drBioNewPatient" style="display: none; background: #fef3c7; padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
                        <p style="margin-bottom: 0.5rem; color: #92400e;">
                            <strong>⚠️ Patient not found.</strong> Create new patient?
                        </p>
                        <label style="display: flex; align-items: center; gap: 0.5rem;">
                            <input type="checkbox" id="drBioCreatePatient">
                            <span>Create new patient record</span>
                        </label>
                        <div id="drBioNewPatientFields" style="display: none; margin-top: 1rem;">
                            <input type="email" id="drBioNewEmail" placeholder="Email (required)" required
                                   style="width: 100%; padding: 0.5rem; margin-bottom: 0.5rem; border: 1px solid #fbbf24; border-radius: 4px;">
                            <input type="tel" id="drBioNewPhone" placeholder="Phone: (xxx) xxx-xxxx" 
                                   style="width: 100%; padding: 0.5rem; margin-bottom: 0.5rem; border: 1px solid #fbbf24; border-radius: 4px;">
                            <label style="display: block; margin-top: 0.5rem; margin-bottom: 0.25rem; font-size: 0.875rem; color: #92400e;">Patient Date of Birth:</label>
                            <input type="date" id="drBioNewDOB" placeholder="Date of Birth" 
                                   style="width: 100%; padding: 0.5rem; border: 1px solid #fbbf24; border-radius: 4px;">
                        </div>
                    </div>
                    
                    <div style="margin-bottom: 1rem;">
                        <label style="display: block; margin-bottom: 0.5rem; color: #374151; font-weight: 600;">
                            <span style="font-size: 1.5rem;">📋</span> Lab Details
                        </label>
                        <input type="text" id="drBioLabName" placeholder="Lab Name (e.g., CBC Complete - Sept 2025)" 
                               value="Dr. Bio Lab Analysis - ${new Date().toLocaleDateString()}"
                               style="width: 100%; padding: 0.5rem; margin-bottom: 0.5rem; border: 1px solid #e5e7eb; border-radius: 4px;">
                        <input type="date" id="drBioLabDate" value="${new Date().toISOString().split('T')[0]}"
                               style="width: 100%; padding: 0.5rem; margin-bottom: 0.5rem; border: 1px solid #e5e7eb; border-radius: 4px;">
                        <select id="drBioLabProvider" style="width: 100%; padding: 0.5rem; border: 1px solid #e5e7eb; border-radius: 4px;">
                            <option value="">Select Lab Provider</option>
                            <option value="Quest Diagnostics">Quest Diagnostics</option>
                            <option value="LabCorp">LabCorp</option>
                            <option value="Access Medical Labs">Access Medical Labs</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>
                    
                    <div id="drBioSavePreview" style="background: #f0f9ff; padding: 1rem; border-radius: 8px; margin-bottom: 1rem;">
                        <p style="margin: 0; color: #1e40af; font-weight: 600;">
                            <span style="font-size: 1.5rem;">📊</span> What will be saved:
                        </p>
                        <ul style="margin: 0.5rem 0 0 1.5rem; color: #3730a3;">
                            <li>${this.messageHistory.length} messages in conversation</li>
                            <li>Dr. Bio AI analysis and recommendations</li>
                            <li>Lab results interpretation</li>
                            <li>Full conversation transcript with timestamps</li>
                        </ul>
                    </div>
                    
                    <div style="display: flex; justify-content: flex-end; gap: 1rem;">
                        <button onclick="document.querySelector('.dr-bio-save-modal').remove()" 
                                style="padding: 0.75rem 1.5rem; border: 2px solid #e5e7eb; background: white; border-radius: 8px; cursor: pointer; font-weight: 600;">
                            Cancel
                        </button>
                        <button id="drBioSaveButton" disabled
                                style="padding: 0.75rem 1.5rem; background: #2563eb; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; opacity: 0.5;"
                                title="Select a patient or create a new one with email">
                            Save to Patient Record
                        </button>
                    </div>
                </div>
            `;
            
            document.body.appendChild(modal);
            
            // Set up event handlers
            this.setupSaveDialog();
        }
        
        setupSaveDialog() {
            const searchInput = document.getElementById('drBioPatientSearch');
            const resultsDiv = document.getElementById('drBioPatientResults');
            const newPatientDiv = document.getElementById('drBioNewPatient');
            const createCheckbox = document.getElementById('drBioCreatePatient');
            const newFieldsDiv = document.getElementById('drBioNewPatientFields');
            const saveButton = document.getElementById('drBioSaveButton');
            
            let selectedPatientId = null;
            let selectedPatientName = null;
            let debounceTimer;
            
            // Search patients
            searchInput.addEventListener('input', (e) => {
                clearTimeout(debounceTimer);
                const query = e.target.value.trim();
                
                if (query.length < 2) {
                    resultsDiv.innerHTML = '';
                    newPatientDiv.style.display = 'none';
                    selectedPatientId = null;
                    selectedPatientName = null;
                    saveButton.disabled = true;
                    saveButton.style.opacity = '0.5';
                    return;
                }
                
                debounceTimer = setTimeout(async () => {
                    await this.searchPatients(query);
                }, 300);
            });
            
            // Create patient checkbox
            createCheckbox.addEventListener('change', (e) => {
                newFieldsDiv.style.display = e.target.checked ? 'block' : 'none';
                
                // Reset email field style
                const emailField = document.getElementById('drBioNewEmail');
                if (emailField) {
                    emailField.style.border = '1px solid #fbbf24';
                }
                
                // Only enable save button if checkbox is checked
                this.updateSaveButtonState();
            });
            
            // Add email field listener to validate on change
            const emailField = document.getElementById('drBioNewEmail');
            if (emailField) {
                emailField.addEventListener('input', () => {
                    emailField.style.border = emailField.value ? '1px solid #fbbf24' : '2px solid red';
                    this.updateSaveButtonState();
                });
                
                // Convert to lowercase on blur to match database requirement
                emailField.addEventListener('blur', () => {
                    if (emailField.value) {
                        emailField.value = emailField.value.toLowerCase();
                    }
                });
            }
            
            // Save button
            saveButton.addEventListener('click', async () => {
                await this.performSave();
            });
        }
        
        updateSaveButtonState() {
            const saveButton = document.getElementById('drBioSaveButton');
            const createCheckbox = document.getElementById('drBioCreatePatient');
            const emailField = document.getElementById('drBioNewEmail');
            
            if (!saveButton) return;
            
            // Enable save button if:
            // 1. A patient is selected OR
            // 2. Create new patient is checked AND email is filled
            const canSave = this.selectedPatientId || 
                           (createCheckbox?.checked && emailField?.value?.trim());
            
            saveButton.disabled = !canSave;
            saveButton.style.opacity = canSave ? '1' : '0.5';
        }
        
        async searchPatients(query) {
            const resultsDiv = document.getElementById('drBioPatientResults');
            const newPatientDiv = document.getElementById('drBioNewPatient');
            const saveButton = document.getElementById('drBioSaveButton');
            
            // Show loading state
            resultsDiv.innerHTML = '<p style="color: #6b7280; padding: 0.5rem;"><em>Searching...</em></p>';
            
            try {
                // Use server-side search instead of direct Supabase access
                const response = await fetch('/.netlify/functions/dr-bio-search-patients', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ query })
                });

                if (!response.ok) {
                    throw new Error('Search request failed');
                }

                const result = await response.json();
                
                if (result.error) {
                    console.error('Search error:', result.error);
                    resultsDiv.innerHTML = '<p style="color: #ef4444; padding: 0.5rem;">Error searching patients</p>';
                    newPatientDiv.style.display = 'block';
                    return;
                }
                
                const patients = result.patients || [];
                
                if (patients && patients.length > 0) {
                    // Show found patients
                    resultsDiv.innerHTML = patients.map(p => `
                        <div class="dr-bio-patient-result" 
                             style="padding: 0.75rem; border: 1px solid #e5e7eb; border-radius: 6px; margin-bottom: 0.5rem; cursor: pointer; transition: all 0.2s;"
                             onmouseover="this.style.backgroundColor='#f0f9ff'; this.style.borderColor='#3b82f6';" 
                             onmouseout="this.style.backgroundColor=''; this.style.borderColor='#e5e7eb';"
                             onclick="window.drBio.selectPatient('${p.id}', '${p.first_name} ${p.last_name}')">
                            <strong style="color: #1e40af;">${p.first_name} ${p.last_name}</strong><br>
                            <span style="color: #6b7280; font-size: 0.875rem;">
                                📧 ${p.email || 'No email'}<br>
                                📱 ${this.formatPhoneDisplay(p.phone) || 'No phone'}<br>
                                🆔 ${p.patient_id}
                            </span>
                        </div>
                    `).join('');
                    newPatientDiv.style.display = 'none';
                } else {
                    // No patients found
                    resultsDiv.innerHTML = '<p style="color: #6b7280; padding: 0.5rem;">No patients found. Create a new patient below.</p>';
                    newPatientDiv.style.display = 'block';
                    
                    // Pre-fill the name if it looks like a name was entered
                    if (query && !query.match(/^[\d@]+$/)) {
                        const createCheckbox = document.getElementById('drBioCreatePatient');
                        if (createCheckbox && !createCheckbox.checked) {
                            createCheckbox.checked = true;
                            const event = new Event('change');
                            createCheckbox.dispatchEvent(event);
                        }
                    }
                }
                
            } catch (err) {
                console.error('Search exception:', err);
                resultsDiv.innerHTML = '<p style="color: #ef4444; padding: 0.5rem;">Search unavailable</p>';
                newPatientDiv.style.display = 'block';
            }
        }
        
        selectPatient(patientId, patientName) {
            this.selectedPatientId = patientId;
            this.selectedPatientName = patientName;
            
            const searchInput = document.getElementById('drBioPatientSearch');
            const saveButton = document.getElementById('drBioSaveButton');
            const resultsDiv = document.getElementById('drBioPatientResults');
            
            searchInput.value = patientName;
            resultsDiv.innerHTML = `<p style="color: #22c55e; padding: 0.5rem;">✓ Patient selected: ${patientName}</p>`;
            saveButton.disabled = false;
            saveButton.style.opacity = '1';
        }
        
        async performSave() {
            const saveButton = document.getElementById('drBioSaveButton');
            const createCheckbox = document.getElementById('drBioCreatePatient');
            
            // Validate email if creating new patient
            if (createCheckbox.checked) {
                const emailField = document.getElementById('drBioNewEmail');
                console.log('Create patient checked, email field:', emailField);
                console.log('Email value:', emailField?.value);
                
                if (!emailField || !emailField.value || !emailField.value.trim()) {
                    alert('Please enter an email address for the new patient');
                    if (emailField) {
                        emailField.focus();
                        emailField.style.border = '2px solid red';
                    }
                    saveButton.disabled = false;
                    saveButton.textContent = 'Save to Patient Record';
                    return;
                }
            }
            
            saveButton.disabled = true;
            saveButton.textContent = 'Saving...';
            
            try {
                const response = await fetch('/.netlify/functions/dr-bio-save-conversation', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        sessionId: this.sessionId,
                        patientId: this.selectedPatientId,
                        patientName: createCheckbox.checked ? document.getElementById('drBioPatientSearch').value : null,
                        patientEmail: createCheckbox.checked ? document.getElementById('drBioNewEmail').value : null,
                        patientPhone: createCheckbox.checked ? document.getElementById('drBioNewPhone').value : null,
                        patientDOB: createCheckbox.checked ? document.getElementById('drBioNewDOB').value : null,
                        labName: document.getElementById('drBioLabName').value,
                        labDate: document.getElementById('drBioLabDate').value,
                        labProvider: document.getElementById('drBioLabProvider').value,
                        createPatient: createCheckbox.checked,
                        // Include the conversation history
                        conversationHistory: this.messageHistory
                    })
                });
                
                if (!response.ok) {
                    const errorText = await response.text();
                    console.error('Server response:', errorText);
                    let errorMessage = `HTTP error! status: ${response.status}`;
                    try {
                        const errorJson = JSON.parse(errorText);
                        errorMessage = errorJson.error || errorJson.message || errorMessage;
                    } catch (e) {
                        // If not JSON, use the text
                        errorMessage = errorText || errorMessage;
                    }
                    throw new Error(errorMessage);
                }
                
                const result = await response.json();
                
                if (result.success) {
                    // Success message
                    document.querySelector('.dr-bio-save-modal').innerHTML = `
                        <div style="background: white; border-radius: 12px; padding: 2rem; max-width: 400px; text-align: center;">
                            <div style="font-size: 3rem; margin-bottom: 1rem;">✅</div>
                            <h2 style="color: #22c55e; margin-bottom: 1rem;">Lab Saved Successfully!</h2>
                            <p style="color: #6b7280; margin-bottom: 1.5rem;">
                                ${result.labsCreated} lab(s) saved to patient record<br>
                                <small>Patient ID: ${result.patientId}</small>
                            </p>
                            <button onclick="document.querySelector('.dr-bio-save-modal').remove()" 
                                    style="padding: 0.75rem 2rem; background: #2563eb; color: white; border: none; border-radius: 8px; cursor: pointer;">
                                Close
                            </button>
                        </div>
                    `;
                    
                    // Close after 3 seconds
                    setTimeout(() => {
                        document.querySelector('.dr-bio-save-modal')?.remove();
                    }, 3000);
                } else {
                    throw new Error(result.error || 'Save failed');
                }
                
            } catch (error) {
                console.error('Save error:', error);
                saveButton.disabled = false;
                saveButton.textContent = 'Save to Patient Record';
                
                // Show detailed error message
                const errorDetails = error.response ? await error.response.text() : error.message;
                alert('Error saving to patient record: ' + errorDetails);
                
                // Log for debugging
                console.error('Full error details:', {
                    message: error.message,
                    sessionId: this.sessionId,
                    conversationLength: this.messageHistory.length,
                    selectedPatientId: this.selectedPatientId
                });
            }
        }

        clearConversation() {
            if (!confirm('Are you sure you want to clear the entire conversation? This cannot be undone.')) {
                return;
            }

            // Clear message history
            this.messageHistory = [];
            this.messagesEl.innerHTML = '';
            
            // Reset session ID
            this.sessionId = Date.now().toString();
            
            // Add welcome message
            this.addMessage('assistant', 'Conversation cleared. How can I help you today?');
            
            // Clear any uploaded files
            this.uploadedFiles = [];
            this.fileInput.value = '';
            
            // Reset input
            this.input.value = '';
            this.sendBtn.disabled = true;
        }

        exportConversation() {
            if (this.messageHistory.length === 0) {
                alert('No conversation to export');
                return;
            }

            // Create export modal
            const modal = document.createElement('div');
            modal.className = 'dr-bio-save-modal';
            modal.innerHTML = `
                <div style="background: white; border-radius: 12px; padding: 2rem; max-width: 500px; width: 90%;">
                    <h2 style="color: #2563eb; margin-bottom: 1.5rem;">Export Conversation</h2>
                    
                    <div style="margin-bottom: 1rem;">
                        <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Export Format:</label>
                        <select id="exportFormat" style="width: 100%; padding: 0.5rem; border: 1px solid #d1d5db; border-radius: 6px;">
                            <option value="text">Plain Text</option>
                            <option value="markdown">Markdown</option>
                            <option value="html">HTML Report</option>
                            <option value="json">JSON (Technical)</option>
                        </select>
                    </div>
                    
                    <div style="margin-bottom: 1rem;">
                        <label style="display: block; margin-bottom: 0.5rem;">
                            <input type="checkbox" id="includeTimestamps" checked> Include timestamps
                        </label>
                        <label style="display: block; margin-bottom: 0.5rem;">
                            <input type="checkbox" id="includeFiles" checked> Include file information
                        </label>
                    </div>
                    
                    <div style="display: flex; gap: 1rem; justify-content: flex-end;">
                        <button onclick="document.querySelector('.dr-bio-save-modal').remove()" 
                                style="padding: 0.5rem 1.5rem; background: #e5e7eb; color: #374151; border: none; border-radius: 6px; cursor: pointer;">
                            Cancel
                        </button>
                        <button onclick="window.drBio.performExport()" 
                                style="padding: 0.5rem 1.5rem; background: #2563eb; color: white; border: none; border-radius: 6px; cursor: pointer;">
                            Export
                        </button>
                    </div>
                </div>
            `;
            
            document.body.appendChild(modal);
        }

        performExport() {
            const format = document.getElementById('exportFormat').value;
            const includeTimestamps = document.getElementById('includeTimestamps').checked;
            const includeFiles = document.getElementById('includeFiles').checked;
            
            let content = '';
            let filename = `dr-bio-conversation-${new Date().toISOString().split('T')[0]}`;
            
            switch (format) {
                case 'text':
                    content = this.exportAsText(includeTimestamps, includeFiles);
                    filename += '.txt';
                    break;
                case 'markdown':
                    content = this.exportAsMarkdown(includeTimestamps, includeFiles);
                    filename += '.md';
                    break;
                case 'html':
                    content = this.exportAsHTML(includeTimestamps, includeFiles);
                    filename += '.html';
                    break;
                case 'json':
                    content = this.exportAsJSON();
                    filename += '.json';
                    break;
            }
            
            // Download file
            const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            a.click();
            URL.revokeObjectURL(url);
            
            // Close modal
            document.querySelector('.dr-bio-save-modal').remove();
        }

        exportAsText(includeTimestamps, includeFiles) {
            let content = 'Dr. Bio Lab Analysis Conversation\n';
            content += '=' .repeat(40) + '\n\n';
            
            this.messageHistory.forEach(msg => {
                if (includeTimestamps) {
                    content += `[${new Date(msg.timestamp).toLocaleString()}] `;
                }
                
                content += msg.type === 'user' ? 'You: ' : 'Dr. Bio: ';
                
                if (msg.file && includeFiles) {
                    content += `[Uploaded: ${msg.file.name}] `;
                }
                
                content += msg.content + '\n\n';
            });
            
            return content;
        }

        exportAsMarkdown(includeTimestamps, includeFiles) {
            let content = '# Dr. Bio Lab Analysis Conversation\n\n';
            
            this.messageHistory.forEach(msg => {
                if (includeTimestamps) {
                    content += `*${new Date(msg.timestamp).toLocaleString()}*\n\n`;
                }
                
                if (msg.type === 'user') {
                    content += '### You:\n';
                    if (msg.file && includeFiles) {
                        content += `📄 *Uploaded: ${msg.file.name}*\n\n`;
                    }
                    content += msg.content + '\n\n';
                } else {
                    content += '### Dr. Bio:\n';
                    content += msg.content + '\n\n';
                }
                
                content += '---\n\n';
            });
            
            return content;
        }

        exportAsHTML(includeTimestamps, includeFiles) {
            let content = `<!DOCTYPE html>
<html>
<head>
    <title>Dr. Bio Lab Analysis - ${new Date().toLocaleDateString()}</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
        .message { margin: 20px 0; padding: 15px; border-radius: 8px; }
        .user { background: #e3f2fd; }
        .assistant { background: #f3e5f5; }
        .timestamp { font-size: 0.8em; color: #666; }
        .file-info { font-style: italic; color: #666; margin: 5px 0; }
        h1 { color: #2563eb; }
        h2 { color: #6B46C1; margin-top: 0; }
    </style>
</head>
<body>
    <h1>Dr. Bio Lab Analysis Conversation</h1>
    <p>Generated on ${new Date().toLocaleString()}</p>
`;
            
            this.messageHistory.forEach(msg => {
                const className = msg.type === 'user' ? 'user' : 'assistant';
                const title = msg.type === 'user' ? 'You' : 'Dr. Bio';
                
                content += `<div class="message ${className}">`;
                content += `<h2>${title}</h2>`;
                
                if (includeTimestamps) {
                    content += `<div class="timestamp">${new Date(msg.timestamp).toLocaleString()}</div>`;
                }
                
                if (msg.file && includeFiles) {
                    content += `<div class="file-info">📄 Uploaded: ${msg.file.name}</div>`;
                }
                
                content += `<div>${msg.content.replace(/\n/g, '<br>')}</div>`;
                content += '</div>';
            });
            
            content += '</body></html>';
            return content;
        }

        exportAsJSON() {
            return JSON.stringify({
                sessionId: this.sessionId,
                exportDate: new Date().toISOString(),
                messageCount: this.messageHistory.length,
                messages: this.messageHistory
            }, null, 2);
        }
    }

    // Initialize Dr. Bio when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            window.drBio = new DrBioChat();
        });
    } else {
        window.drBio = new DrBioChat();
    }

})();