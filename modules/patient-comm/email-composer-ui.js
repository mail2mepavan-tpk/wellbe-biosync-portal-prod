/**
 * Email Composer UI Component
 * This creates the email composer interface for the Master Patient Database
 * NON-DESTRUCTIVE - Only adds UI elements, doesn't modify existing functionality
 */

class EmailComposerUI {
    constructor() {
        this.modal = null;
        this.currentCommunication = null;
        this.isFeatureEnabled = false;
        this.checkFeatureFlag();
    }

    /**
     * Check if the email feature is enabled
     */
    async checkFeatureFlag() {
        try {
            const response = await fetch('/.netlify/functions/check-feature-flag', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ feature: 'email_from_report' })
            });
            
            const data = await response.json();
            this.isFeatureEnabled = data.enabled || false;
        } catch (error) {
            console.log('Email composer feature check failed:', error);
            this.isFeatureEnabled = false;
        }
    }

    /**
     * Add compose email buttons to Dr. Bio reports
     */
    addComposeButtons() {
        if (!this.isFeatureEnabled) return;

        // Add button to each Dr. Bio lab entry
        const labEntries = document.querySelectorAll('.dr-bio-lab-entry');
        labEntries.forEach(entry => {
            if (!entry.querySelector('.compose-email-btn')) {
                const buttonContainer = entry.querySelector('.lab-actions') || entry;
                const button = document.createElement('button');
                button.className = 'compose-email-btn';
                button.innerHTML = '<i class="fas fa-envelope"></i> Compose Email';
                button.onclick = () => this.handleComposeClick(entry);
                buttonContainer.appendChild(button);
            }
        });
    }

    /**
     * Handle compose button click
     */
    async handleComposeClick(labEntry) {
        const patientId = labEntry.dataset.patientId;
        const drBioId = labEntry.dataset.drBioId;
        
        if (!patientId || !drBioId) {
            alert('Missing patient or lab information');
            return;
        }

        try {
            // Show loading state
            this.showLoading();

            // Generate the email
            const response = await fetch('/.netlify/functions/generate-patient-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    patientId,
                    drBioId,
                    templateName: 'DrBio_Analysis'
                })
            });

            if (!response.ok) throw new Error('Failed to generate email');
            
            const communication = await response.json();
            this.currentCommunication = communication;
            
            // Show the composer
            this.showComposer(communication);
            
        } catch (error) {
            console.error('Error generating email:', error);
            alert('Failed to generate email. Please try again.');
        } finally {
            this.hideLoading();
        }
    }

    /**
     * Show the email composer modal
     */
    showComposer(communication) {
        // Create modal if it doesn't exist
        if (!this.modal) {
            this.createModal();
        }

        // Populate the modal
        document.getElementById('email-subject').value = communication.subject;
        
        // Initialize the rich text editor
        if (window.tinymce) {
            tinymce.get('email-body').setContent(communication.body_html);
        } else {
            // Fallback to contenteditable
            document.getElementById('email-body').innerHTML = communication.body_html;
        }

        // Update patient info
        document.getElementById('email-patient-name').textContent = 
            `${communication.merge_payload.patient.first_name} ${communication.merge_payload.patient.last_name}`;
        document.getElementById('email-patient-email').textContent = 
            communication.merge_payload.patient.email;

        // Show the modal
        this.modal.style.display = 'block';
        setTimeout(() => {
            this.modal.classList.add('active');
        }, 10);
    }

    /**
     * Create the modal HTML
     */
    createModal() {
        const modalHtml = `
            <div id="email-composer-modal" class="email-composer-modal">
                <div class="modal-content">
                    <div class="modal-header">
                        <h2>Compose Patient Email</h2>
                        <button class="close-btn" onclick="emailComposer.closeModal()">&times;</button>
                    </div>
                    
                    <div class="modal-body">
                        <div class="patient-info">
                            <p><strong>Patient:</strong> <span id="email-patient-name"></span></p>
                            <p><strong>Email:</strong> <span id="email-patient-email"></span></p>
                        </div>
                        
                        <div class="form-group">
                            <label for="email-subject">Subject:</label>
                            <input type="text" id="email-subject" class="form-control" />
                        </div>
                        
                        <div class="form-group">
                            <label for="email-body">Email Content:</label>
                            <div class="editor-toolbar">
                                <button type="button" onclick="emailComposer.formatText('bold')" title="Bold">
                                    <i class="fas fa-bold"></i>
                                </button>
                                <button type="button" onclick="emailComposer.formatText('italic')" title="Italic">
                                    <i class="fas fa-italic"></i>
                                </button>
                                <button type="button" onclick="emailComposer.formatText('underline')" title="Underline">
                                    <i class="fas fa-underline"></i>
                                </button>
                                <span class="toolbar-separator"></span>
                                <button type="button" onclick="emailComposer.formatText('insertUnorderedList')" title="Bullet List">
                                    <i class="fas fa-list-ul"></i>
                                </button>
                                <button type="button" onclick="emailComposer.formatText('insertOrderedList')" title="Numbered List">
                                    <i class="fas fa-list-ol"></i>
                                </button>
                                <span class="toolbar-separator"></span>
                                <button type="button" onclick="emailComposer.insertLink()" title="Insert Link">
                                    <i class="fas fa-link"></i>
                                </button>
                            </div>
                            <div id="email-body" contenteditable="true" class="email-editor"></div>
                        </div>
                        
                        <div class="template-actions">
                            <button class="btn btn-secondary" onclick="emailComposer.loadTemplate('BeWell_Lab_Summary')">
                                Load Standard Template
                            </button>
                            <button class="btn btn-secondary" onclick="emailComposer.loadTemplate('DrBio_Analysis')">
                                Load Dr. Bio Template
                            </button>
                        </div>
                    </div>
                    
                    <div class="modal-footer">
                        <button class="btn btn-secondary" onclick="emailComposer.saveDraft()">
                            <i class="fas fa-save"></i> Save Draft
                        </button>
                        <button class="btn btn-secondary" onclick="emailComposer.printEmail()">
                            <i class="fas fa-print"></i> Print
                        </button>
                        <button class="btn btn-primary" onclick="emailComposer.sendEmail()">
                            <i class="fas fa-paper-plane"></i> Send Email
                        </button>
                        <button class="btn btn-secondary" onclick="emailComposer.closeModal()">
                            Cancel
                        </button>
                    </div>
                </div>
            </div>
        `;

        // Add styles
        const styles = `
            <style>
                .email-composer-modal {
                    display: none;
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0, 0, 0, 0.5);
                    z-index: 9999;
                    opacity: 0;
                    transition: opacity 0.3s ease;
                }
                
                .email-composer-modal.active {
                    opacity: 1;
                }
                
                .email-composer-modal .modal-content {
                    position: relative;
                    background: white;
                    margin: 2% auto;
                    width: 90%;
                    max-width: 900px;
                    max-height: 90vh;
                    border-radius: 8px;
                    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
                    display: flex;
                    flex-direction: column;
                }
                
                .email-composer-modal .modal-header {
                    padding: 20px;
                    border-bottom: 1px solid #e5e7eb;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                }
                
                .email-composer-modal .modal-header h2 {
                    margin: 0;
                    color: #1f2937;
                }
                
                .email-composer-modal .close-btn {
                    background: none;
                    border: none;
                    font-size: 24px;
                    cursor: pointer;
                    color: #6b7280;
                    padding: 0;
                    width: 30px;
                    height: 30px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                
                .email-composer-modal .modal-body {
                    padding: 20px;
                    overflow-y: auto;
                    flex: 1;
                }
                
                .email-composer-modal .patient-info {
                    background: #f3f4f6;
                    padding: 10px 15px;
                    border-radius: 5px;
                    margin-bottom: 20px;
                }
                
                .email-composer-modal .patient-info p {
                    margin: 5px 0;
                }
                
                .email-composer-modal .form-group {
                    margin-bottom: 20px;
                }
                
                .email-composer-modal label {
                    display: block;
                    margin-bottom: 5px;
                    font-weight: 600;
                    color: #374151;
                }
                
                .email-composer-modal .form-control {
                    width: 100%;
                    padding: 8px 12px;
                    border: 1px solid #d1d5db;
                    border-radius: 4px;
                    font-size: 14px;
                }
                
                .email-composer-modal .editor-toolbar {
                    display: flex;
                    gap: 5px;
                    padding: 10px;
                    background: #f9fafb;
                    border: 1px solid #d1d5db;
                    border-bottom: none;
                    border-radius: 4px 4px 0 0;
                }
                
                .email-composer-modal .editor-toolbar button {
                    background: white;
                    border: 1px solid #d1d5db;
                    padding: 5px 10px;
                    cursor: pointer;
                    border-radius: 3px;
                    transition: all 0.2s;
                }
                
                .email-composer-modal .editor-toolbar button:hover {
                    background: #f3f4f6;
                }
                
                .email-composer-modal .toolbar-separator {
                    width: 1px;
                    background: #d1d5db;
                    margin: 0 5px;
                }
                
                .email-composer-modal .email-editor {
                    min-height: 300px;
                    max-height: 400px;
                    overflow-y: auto;
                    padding: 15px;
                    border: 1px solid #d1d5db;
                    border-radius: 0 0 4px 4px;
                    background: white;
                }
                
                .email-composer-modal .template-actions {
                    margin-top: 10px;
                    display: flex;
                    gap: 10px;
                }
                
                .email-composer-modal .modal-footer {
                    padding: 20px;
                    border-top: 1px solid #e5e7eb;
                    display: flex;
                    justify-content: flex-end;
                    gap: 10px;
                }
                
                .email-composer-modal .btn {
                    padding: 8px 16px;
                    border: none;
                    border-radius: 4px;
                    font-size: 14px;
                    cursor: pointer;
                    display: inline-flex;
                    align-items: center;
                    gap: 5px;
                    transition: all 0.2s;
                }
                
                .email-composer-modal .btn-primary {
                    background: #6B46C1;
                    color: white;
                }
                
                .email-composer-modal .btn-primary:hover {
                    background: #553C9A;
                }
                
                .email-composer-modal .btn-secondary {
                    background: #f3f4f6;
                    color: #374151;
                    border: 1px solid #d1d5db;
                }
                
                .email-composer-modal .btn-secondary:hover {
                    background: #e5e7eb;
                }
                
                .compose-email-btn {
                    background: #6B46C1;
                    color: white;
                    border: none;
                    padding: 6px 12px;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 13px;
                    margin-left: 5px;
                    transition: all 0.2s;
                }
                
                .compose-email-btn:hover {
                    background: #553C9A;
                }
                
                @media print {
                    .email-composer-modal .modal-header,
                    .email-composer-modal .modal-footer,
                    .email-composer-modal .editor-toolbar,
                    .email-composer-modal .template-actions,
                    .email-composer-modal .patient-info {
                        display: none !important;
                    }
                    
                    .email-composer-modal {
                        position: static;
                        background: none;
                    }
                    
                    .email-composer-modal .modal-content {
                        box-shadow: none;
                        margin: 0;
                        width: 100%;
                        max-width: none;
                    }
                    
                    .email-composer-modal .modal-body {
                        padding: 0;
                    }
                    
                    .email-composer-modal .email-editor {
                        border: none;
                        min-height: auto;
                    }
                }
            </style>
        `;

        // Add to page
        document.head.insertAdjacentHTML('beforeend', styles);
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        this.modal = document.getElementById('email-composer-modal');
    }

    /**
     * Format text in the editor
     */
    formatText(command) {
        document.execCommand(command, false, null);
        document.getElementById('email-body').focus();
    }

    /**
     * Insert a link
     */
    insertLink() {
        const url = prompt('Enter the URL:');
        if (url) {
            document.execCommand('createLink', false, url);
            document.getElementById('email-body').focus();
        }
    }

    /**
     * Save draft
     */
    async saveDraft() {
        try {
            const subject = document.getElementById('email-subject').value;
            const bodyHtml = document.getElementById('email-body').innerHTML;
            
            const response = await fetch('/.netlify/functions/update-patient-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: this.currentCommunication.id,
                    updates: {
                        subject,
                        body_html: bodyHtml,
                        body_text: this.htmlToText(bodyHtml)
                    }
                })
            });

            if (!response.ok) throw new Error('Failed to save draft');
            
            this.showNotification('Draft saved successfully', 'success');
            
        } catch (error) {
            console.error('Error saving draft:', error);
            this.showNotification('Failed to save draft', 'error');
        }
    }

    /**
     * Send email
     */
    async sendEmail() {
        if (!confirm('Are you sure you want to send this email?')) return;
        
        try {
            // Save any changes first
            await this.saveDraft();
            
            // Send the email
            const response = await fetch('/.netlify/functions/send-patient-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: this.currentCommunication.id
                })
            });

            if (!response.ok) throw new Error('Failed to send email');
            
            this.showNotification('Email sent successfully', 'success');
            this.closeModal();
            
            // Refresh the page to show updated status
            setTimeout(() => {
                window.location.reload();
            }, 1500);
            
        } catch (error) {
            console.error('Error sending email:', error);
            this.showNotification('Failed to send email', 'error');
        }
    }

    /**
     * Print email
     */
    printEmail() {
        // Save any changes first
        this.saveDraft().then(() => {
            window.print();
        });
    }

    /**
     * Close modal
     */
    closeModal() {
        if (this.modal) {
            this.modal.classList.remove('active');
            setTimeout(() => {
                this.modal.style.display = 'none';
            }, 300);
        }
    }

    /**
     * Load a template
     */
    async loadTemplate(templateName) {
        if (!confirm('This will replace the current content. Continue?')) return;
        
        try {
            const response = await fetch('/.netlify/functions/generate-patient-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    patientId: this.currentCommunication.patient_id,
                    drBioId: this.currentCommunication.generated_from_dr_bio_id,
                    templateName
                })
            });

            if (!response.ok) throw new Error('Failed to load template');
            
            const newComm = await response.json();
            document.getElementById('email-subject').value = newComm.subject;
            document.getElementById('email-body').innerHTML = newComm.body_html;
            
            this.showNotification('Template loaded', 'success');
            
        } catch (error) {
            console.error('Error loading template:', error);
            this.showNotification('Failed to load template', 'error');
        }
    }

    /**
     * Show loading state
     */
    showLoading() {
        // Add loading overlay
        const overlay = document.createElement('div');
        overlay.id = 'email-loading-overlay';
        overlay.innerHTML = '<div class="spinner"></div><p>Generating email...</p>';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.5);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            z-index: 10000;
            color: white;
        `;
        document.body.appendChild(overlay);
    }

    /**
     * Hide loading state
     */
    hideLoading() {
        const overlay = document.getElementById('email-loading-overlay');
        if (overlay) overlay.remove();
    }

    /**
     * Show notification
     */
    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 20px;
            background: ${type === 'error' ? '#ef4444' : '#10b981'};
            color: white;
            border-radius: 4px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.2);
            z-index: 10001;
            animation: slideIn 0.3s ease;
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    /**
     * Convert HTML to plain text
     */
    htmlToText(html) {
        const temp = document.createElement('div');
        temp.innerHTML = html;
        return temp.textContent || temp.innerText || '';
    }
}

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.emailComposer = new EmailComposerUI();
    });
} else {
    window.emailComposer = new EmailComposerUI();
}

// Export for module usage
export default EmailComposerUI;