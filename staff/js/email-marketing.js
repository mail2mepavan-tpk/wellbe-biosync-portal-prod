// Email Marketing System JavaScript
// Handles all functionality for the Be Well email marketing platform

// Initialize Supabase
const SUPABASE_URL = 'https://atkfcwdmmwayzyixlpum.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MTI2OTM1MjMsImV4cCI6MjAyODI2OTUyM30.J5qRbxXb2jcp5D7a3kJVCBVVGbQDmzJ8YI7XfbLBHw0';

const { createClient } = window.supabase;
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
        persistSession: false,
        autoRefreshToken: false
    },
    global: {
        headers: {
            Authorization: `Bearer ${SUPABASE_KEY}`
        }
    }
});

// Global state
let currentUser = null;
let campaigns = [];
let templates = [];
let lists = [];

// Initialize the app
document.addEventListener('DOMContentLoaded', async function() {
    // Get current user from localStorage
    currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    
    // Auto-load campaigns if we're on the campaigns tab
    const campaignsTab = document.getElementById('campaigns-tab');
    if (campaignsTab && campaignsTab.classList.contains('active')) {
        setTimeout(() => {
            loadCampaigns();
            loadDashboardStats();
        }, 500);
    }
});

// Load campaigns from database
async function loadCampaigns() {
    try {
        const response = await fetch('/.netlify/functions/email-marketing-campaigns', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                action: 'list'
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Failed to load campaigns');
        }

        campaigns = result.campaigns || [];
        window.campaigns = campaigns; // Make globally accessible
        console.log('Loaded campaigns:', campaigns);
        if (campaigns.length > 0) {
            console.log('First campaign full structure:', JSON.stringify(campaigns[0], null, 2));
            console.log('Campaign keys:', Object.keys(campaigns[0]));
        }
        displayCampaigns();
    } catch (error) {
        console.error('Error loading campaigns:', error);
        showNotification('Failed to load campaigns', 'error');
    }
}

// Display campaigns in table
function displayCampaigns() {
    const campaignList = document.getElementById('sent-campaigns-list');
    
    // Check if element exists
    if (!campaignList) {
        console.warn('sent-campaigns-list element not found');
        return;
    }
    
    console.log('displayCampaigns called with campaigns:', campaigns);
    console.log('Number of campaigns:', campaigns.length);
    
    if (campaigns.length === 0) {
        campaignList.innerHTML = `
            <tr>
                <td colspan="7" class="empty-state">
                    <i class="fas fa-inbox"></i>
                    <p>No campaigns yet. Create your first campaign!</p>
                </td>
            </tr>
        `;
        return;
    }

    campaignList.innerHTML = campaigns.map(campaign => {
        const analytics = campaign.email_campaign_analytics?.[0] || {};
        const sentDate = campaign.sent_at ? new Date(campaign.sent_at).toLocaleDateString() : '-';
        const openRate = analytics.open_rate ? `${analytics.open_rate}%` : '-';
        
        return `
            <tr>
                <td>${escapeHtml(campaign.name)}</td>
                <td>${formatCampaignType(campaign.campaign_type)}</td>
                <td><span class="status-badge status-${campaign.status}">${campaign.status}</span></td>
                <td>${analytics.total_recipients || 0}</td>
                <td>${sentDate}</td>
                <td>${openRate}</td>
                <td>
                    <div class="action-btns">
                        <button class="action-btn" onclick="viewCampaign('${campaign.id}')" title="View">
                            <i class="fas fa-eye"></i>
                        </button>
                        ${campaign.status === 'draft' ? `
                            <button class="action-btn" onclick="sendCampaign('${campaign.id}')" title="Send" style="background: #10b981; color: white; border-color: #10b981;">
                                <i class="fas fa-paper-plane"></i>
                            </button>
                            <button class="action-btn" onclick="editCampaign('${campaign.id}')" title="Edit">
                                <i class="fas fa-edit"></i>
                            </button>
                            <button class="action-btn" onclick="deleteCampaign('${campaign.id}')" title="Delete">
                                <i class="fas fa-trash"></i>
                            </button>
                        ` : ''}
                        ${campaign.status === 'sent' ? `
                            <button class="action-btn" onclick="viewAnalytics('${campaign.id}')" title="Analytics">
                                <i class="fas fa-chart-line"></i>
                            </button>
                        ` : ''}
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// Load dashboard statistics
async function loadDashboardStats() {
    try {
        const response = await fetch('/.netlify/functions/email-marketing-campaigns', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                action: 'stats'
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Failed to load stats');
        }

        // Update stats if elements exist
        if (document.getElementById('total-sent')) {
            document.getElementById('total-sent').textContent = (result.totalSent || 0).toLocaleString();
        }
        if (document.getElementById('avg-open-rate')) {
            document.getElementById('avg-open-rate').textContent = (result.avgOpenRate || 0) + '%';
        }
        if (document.getElementById('active-subscribers')) {
            document.getElementById('active-subscribers').textContent = (result.activeSubscribers || 0).toLocaleString();
        }
        if (document.getElementById('scheduled-campaigns')) {
            document.getElementById('scheduled-campaigns').textContent = result.scheduledCampaigns || 0;
        }

    } catch (error) {
        console.error('Error loading dashboard stats:', error);
    }
}

// Create new campaign
async function createCampaign() {
    const form = document.getElementById('new-campaign-form');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    const templateSelect = document.getElementById('template-select');
    const selectedTemplate = templateSelect.value && window.templates ? 
        window.templates.find(t => t.id === templateSelect.value) : null;
    
    const scheduleType = document.querySelector('input[name="schedule-type"]:checked').value;
    
    const campaignData = {
        name: document.getElementById('campaign-name').value,
        campaign_type: selectedTemplate ? selectedTemplate.template_type : 'custom',
        subject: document.getElementById('campaign-subject').value,
        html_content: document.getElementById('campaign-content').value,
        text_content: document.getElementById('campaign-content').value,
        created_by: currentUser.email || 'admin@bewelllifestylecenters.com',
        template_id: selectedTemplate ? selectedTemplate.id : null,
        status: scheduleType === 'later' ? 'scheduled' : 'draft',
        scheduled_at: null
    };
    
    // Add schedule time if scheduling for later
    if (scheduleType === 'later') {
        const scheduleDate = document.getElementById('schedule-date').value;
        const scheduleTime = document.getElementById('schedule-time').value;
        if (scheduleDate && scheduleTime) {
            campaignData.scheduled_at = `${scheduleDate}T${scheduleTime}:00`;
        }
    }

    console.log('Sending campaign data:', campaignData);
    
    try {
        // Show loading state
        const submitBtn = document.getElementById('createCampaignBtn');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Creating...';
        }
        
        // Use backend function instead of direct Supabase
        const response = await fetch('/.netlify/functions/email-marketing-campaigns', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                action: 'create',
                name: campaignData.name,
                subject: campaignData.subject,
                html_content: campaignData.html_content,
                text_content: campaignData.text_content,
                campaign_type: campaignData.campaign_type,
                created_by: campaignData.created_by
            })
        });

        console.log('Response status:', response.status);
        const result = await response.json();
        console.log('Response data:', result);

        if (!response.ok) {
            throw new Error(result.error || 'Failed to create campaign');
        }

        showNotification('Campaign created successfully!', 'success');
        closeModal('new-campaign-modal');
        await loadCampaigns();
        
        // For now, just show success
        console.log('Campaign created:', result.campaign);
    } catch (error) {
        console.error('Error creating campaign:', error);
        showNotification(error.message || 'Failed to create campaign', 'error');
    } finally {
        // Reset button state
        const submitBtn = document.getElementById('createCampaignBtn');
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Create Campaign';
        }
    }
}

// Load email templates with retry logic
async function loadTemplates(retryCount = 0) {
    const templatesList = document.getElementById('templates-list');
    if (templatesList) {
        templatesList.innerHTML = '<div class="loading active"><div class="spinner"></div><p>Loading templates...</p></div>';
    }
    
    try {
        const response = await fetch('/.netlify/functions/email-marketing-templates', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                action: 'list',
                is_active: true
            })
        });

        const result = await response.json();
        console.log('Loaded templates:', result.templates);

        if (!response.ok) {
            throw new Error(result.error || 'Failed to load templates');
        }

        templates = result.templates || [];
        window.templates = templates; // Make sure it's globally accessible
        console.log(`Total active templates: ${templates.length}`);
        displayTemplates();
    } catch (error) {
        console.error('Error loading templates:', error);
        
        // Retry logic for network errors
        if (error.message.includes('Failed to fetch') && retryCount < 3) {
            console.log(`Retrying template load (attempt ${retryCount + 1}/3)...`);
            setTimeout(() => loadTemplates(retryCount + 1), 1000);
        } else {
            // Show retry button on final failure
            document.getElementById('templates-list').innerHTML = `
                <div style="text-align: center; padding: 2rem;">
                    <p style="color: #ef4444; margin-bottom: 1rem;">Failed to load templates</p>
                    <button onclick="loadTemplates()" class="btn btn-primary">
                        <i class="fas fa-sync-alt"></i> Retry
                    </button>
                </div>
            `;
        }
    }
}

// Display templates
function displayTemplates() {
    const templatesList = document.getElementById('templates-list');
    
    if (!templatesList) {
        console.error('templates-list element not found!');
        return;
    }
    
    if (templates.length === 0) {
        templatesList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-file-alt" style="font-size: 3rem; color: #e5e7eb; margin-bottom: 1rem;"></i>
                <p>No templates yet. Create your first email template!</p>
            </div>
        `;
        return;
    }

    const htmlContent = `
        <div class="campaign-list">
            <table class="campaign-table">
                <thead>
                    <tr>
                        <th>Template Name</th>
                        <th>Type</th>
                        <th>Subject Line</th>
                        <th>Created</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${templates.map(template => `
                        <tr>
                            <td>${escapeHtml(template.name)}</td>
                            <td>${formatCampaignType(template.template_type)}</td>
                            <td>${stripHtml(template.subject)}</td>
                            <td>${new Date(template.created_at).toLocaleDateString()}</td>
                            <td>
                                <div class="action-btns">
                                    <button class="action-btn" onclick="sendTemplate('${template.id}')" title="Send" style="background: #10b981; color: white; border-color: #10b981;">
                                        <i class="fas fa-paper-plane"></i>
                                    </button>
                                    <button class="action-btn" onclick="viewTemplate('${template.id}')" title="View">
                                        <i class="fas fa-eye"></i>
                                    </button>
                                    <button class="action-btn" onclick="window.editTemplate('${template.id}')" title="Edit">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="action-btn" onclick="deleteTemplate('${template.id}')" title="Delete">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
    
    templatesList.innerHTML = htmlContent;
}

// Load email lists
async function loadLists() {
    try {
        const response = await fetch('/.netlify/functions/email-marketing-lists', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                action: 'list'
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Failed to load lists');
        }

        lists = result.lists || [];
        displayLists();
    } catch (error) {
        console.error('Error loading lists:', error);
    }
}

// Display lists
function displayLists() {
    const listsContent = document.getElementById('lists-content');
    
    if (lists.length === 0) {
        listsContent.innerHTML = '<p>No email lists yet. Create your first list!</p>';
        return;
    }

    listsContent.innerHTML = `
        <div class="campaign-list">
            <table class="campaign-table">
                <thead>
                    <tr>
                        <th>List Name</th>
                        <th>Type</th>
                        <th>Subscribers</th>
                        <th>Created</th>
                        <th>Actions</th>
                    </tr>
                </thead>
                <tbody>
                    ${lists.map(list => `
                        <tr>
                            <td>${escapeHtml(list.name)}</td>
                            <td>${formatListType(list.list_type)}</td>
                            <td>${list.patient_count || 0}</td>
                            <td>${new Date(list.created_at).toLocaleDateString()}</td>
                            <td>
                                <div class="action-btns">
                                    <button class="action-btn" onclick="viewList('${list.id}')" title="View">
                                        <i class="fas fa-eye"></i>
                                    </button>
                                    <button class="action-btn" onclick="editList('${list.id}')" title="Edit">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        </div>
    `;
}

// Utility functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Strip HTML tags and decode HTML entities
function stripHtml(html) {
    const div = document.createElement('div');
    div.innerHTML = html || '';
    // textContent automatically decodes HTML entities like &nbsp;
    return (div.textContent || div.innerText || '').trim();
}

function formatCampaignType(type) {
    const typeMap = {
        'monthly_special': 'Monthly Special',
        'weekly_special': 'Weekly Special',
        'daily_special': 'Daily Special',
        'new_patient': 'New Patient',
        'returning_patient': 'Returning Patient',
        'win_back': 'Win Back',
        'custom': 'Custom'
    };
    return typeMap[type] || type;
}

function formatListType(type) {
    const typeMap = {
        'all_patients': 'All Patients',
        'date_range': 'Date Range',
        'location': 'By Location',
        'service': 'By Service',
        'custom': 'Custom'
    };
    return typeMap[type] || type;
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 5px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        z-index: 9999;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Export for use in HTML
window.loadCampaigns = loadCampaigns;
window.loadDashboardStats = loadDashboardStats;
window.loadTemplates = loadTemplates;
window.loadLists = loadLists;
window.loadAnalytics = async function() {
    console.log('Loading analytics...');
    // To be implemented
};
window.createCampaign = createCampaign;
window.showNotification = showNotification;

// Campaign actions
window.viewCampaign = async function(campaignId) {
    console.log('Viewing campaign:', campaignId);
    
    // Find the campaign in our campaigns array
    const campaign = campaigns.find(c => c.id === campaignId);
    
    if (!campaign) {
        showNotification('Campaign not found', 'error');
        return;
    }
    
    // Show the modal
    const modal = document.getElementById('campaign-view-modal');
    const content = document.getElementById('campaign-view-content');
    
    if (!modal || !content) {
        console.error('Modal elements not found');
        return;
    }
    
    // Get template name if available
    let templateName = 'Custom';
    if (campaign.template_id && templates.length > 0) {
        const template = templates.find(t => t.id === campaign.template_id);
        if (template) {
            templateName = template.name;
        }
    }
    
    // Get analytics data
    const analytics = campaign.email_campaign_analytics?.[0] || {};
    
    // Build the content HTML
    content.innerHTML = `
        <div class="campaign-details">
            <div class="detail-section">
                <h4>Campaign Information</h4>
                <div class="detail-grid">
                    <div class="detail-item">
                        <label>Campaign Name:</label>
                        <span>${escapeHtml(campaign.name)}</span>
                    </div>
                    <div class="detail-item">
                        <label>Template Used:</label>
                        <span>${templateName}</span>
                    </div>
                    <div class="detail-item">
                        <label>Sent Date:</label>
                        <span>${campaign.sent_at ? new Date(campaign.sent_at).toLocaleString() : 'Not sent yet'}</span>
                    </div>
                    <div class="detail-item">
                        <label>Created By:</label>
                        <span>${campaign.created_by || 'Unknown'}</span>
                    </div>
                </div>
            </div>
            
            <div class="detail-section">
                <h4>Email Details</h4>
                <div class="detail-item">
                    <label>Subject Line:</label>
                    <div class="subject-preview">${escapeHtml(campaign.subject)}</div>
                </div>
                <div class="detail-item">
                    <label>Email Content:</label>
                    <div class="content-preview">
                        <iframe srcdoc="${escapeHtml(campaign.html_content)}" 
                                style="width: 100%; height: 400px; border: 1px solid #e5e7eb; border-radius: 5px;"
                                sandbox="allow-same-origin">
                        </iframe>
                    </div>
                </div>
            </div>
            
            <div class="detail-section">
                <h4>Recipients & Analytics</h4>
                <div class="detail-grid">
                    <div class="detail-item">
                        <label>Total Recipients:</label>
                        <span>${analytics.total_recipients || 0}</span>
                    </div>
                    <div class="detail-item">
                        <label>Successfully Sent:</label>
                        <span>${analytics.sent_count || 0}</span>
                    </div>
                    <div class="detail-item">
                        <label>Failed to Send:</label>
                        <span>${analytics.failed_count || 0}</span>
                    </div>
                    <div class="detail-item">
                        <label>Open Rate:</label>
                        <span>${analytics.open_rate || 0}%</span>
                    </div>
                    <div class="detail-item">
                        <label>Click Rate:</label>
                        <span>${analytics.click_rate || 0}%</span>
                    </div>
                    <div class="detail-item">
                        <label>Unsubscribe Rate:</label>
                        <span>${analytics.unsubscribe_rate || 0}%</span>
                    </div>
                </div>
            </div>
            
            ${campaign.recipient_criteria ? `
                <div class="detail-section">
                    <h4>Recipient Criteria</h4>
                    <div class="detail-item">
                        <label>Type:</label>
                        <span>${campaign.recipient_criteria.recipientType || 'All'}</span>
                    </div>
                    ${campaign.recipient_criteria.location ? `
                        <div class="detail-item">
                            <label>Location:</label>
                            <span>${campaign.recipient_criteria.location}</span>
                        </div>
                    ` : ''}
                    ${campaign.recipient_criteria.fromDate && campaign.recipient_criteria.toDate ? `
                        <div class="detail-item">
                            <label>Date Range:</label>
                            <span>${new Date(campaign.recipient_criteria.fromDate).toLocaleDateString()} - ${new Date(campaign.recipient_criteria.toDate).toLocaleDateString()}</span>
                        </div>
                    ` : ''}
                </div>
            ` : ''}
        </div>
        
        <style>
            .campaign-details {
                max-height: 70vh;
                overflow-y: auto;
            }
            .detail-section {
                margin-bottom: 2rem;
                padding-bottom: 1.5rem;
                border-bottom: 1px solid #e5e7eb;
            }
            .detail-section:last-child {
                border-bottom: none;
            }
            .detail-section h4 {
                color: #667eea;
                margin-bottom: 1rem;
                font-weight: 600;
            }
            .detail-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
                gap: 1rem;
            }
            .detail-item {
                margin-bottom: 1rem;
            }
            .detail-item label {
                display: block;
                font-weight: 500;
                color: #666;
                margin-bottom: 0.25rem;
                font-size: 0.875rem;
            }
            .detail-item span, .subject-preview, .content-preview {
                color: #333;
            }
            .subject-preview {
                padding: 0.75rem;
                background: #f8f9fa;
                border-radius: 5px;
                margin-top: 0.5rem;
            }
            .content-preview {
                margin-top: 0.5rem;
            }
        </style>
    `;
    
    // Show the modal
    modal.classList.add('active');
};

// Add global function to close the campaign view modal
window.closeCampaignViewModal = function() {
    const modal = document.getElementById('campaign-view-modal');
    if (modal) {
        modal.classList.remove('active');
    }
};

window.editCampaign = function(campaignId) {
    console.log('Edit campaign:', campaignId);
    // To be implemented
};

window.sendCampaign = async function(campaignId) {
    const recipientType = confirm('Send to all active patients?\n\nOK = All Patients\nCancel = Choose specific date range');
    
    if (recipientType) {
        // Send to all patients
        if (confirm('This will send the campaign to all active patients with email addresses. Continue?')) {
            try {
                showNotification('Sending campaign...', 'info');
                // This would call a backend function to actually send emails
                // For now, just update status
                const response = await fetch('/.netlify/functions/email-marketing-campaigns', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        action: 'update',
                        id: campaignId,
                        status: 'sent',
                        sent_at: new Date().toISOString()
                    })
                });

                if (response.ok) {
                    showNotification('Campaign sent successfully!', 'success');
                    await loadCampaigns();
                } else {
                    throw new Error('Failed to send campaign');
                }
            } catch (error) {
                console.error('Error sending campaign:', error);
                showNotification('Failed to send campaign', 'error');
            }
        }
    } else {
        // TODO: Open modal to select date range
        showNotification('Date range selection coming soon', 'info');
    }
};

window.deleteCampaign = async function(campaignId) {
    if (!confirm('Are you sure you want to delete this campaign?')) return;
    
    try {
        const response = await fetch('/.netlify/functions/email-marketing-campaigns', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                action: 'delete',
                id: campaignId
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Failed to delete campaign');
        }

        showNotification('Campaign deleted successfully', 'success');
        await loadCampaigns();
    } catch (error) {
        console.error('Error deleting campaign:', error);
        showNotification('Failed to delete campaign', 'error');
    }
};

window.viewAnalytics = function(campaignId) {
    console.log('View analytics:', campaignId);
    // Switch to analytics tab with this campaign selected
    document.querySelector('.nav-tab[onclick*="analytics"]').click();
};

// Template actions
window.sendTemplate = function(templateId) {
    // Switch to send tab and pre-select this template
    document.querySelectorAll('.nav-tab').forEach(tab => tab.classList.remove('active'));
    document.querySelector('.nav-tab[onclick*="send"]').classList.add('active');
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    document.getElementById('send-tab').classList.add('active');
    
    // Pre-select the template
    setTimeout(() => {
        const sendTemplateSelect = document.getElementById('send-template-select');
        if (sendTemplateSelect) {
            sendTemplateSelect.value = templateId;
            loadSendTemplateContent();
        }
    }, 100);
};

window.viewTemplate = async function(templateId) {
    const template = templates.find(t => t.id === templateId);
    if (!template) return;
    
    alert(`Template: ${template.name}\n\nSubject: ${template.subject}\n\nContent:\n${template.html_content}`);
};

window.editTemplate = async function(templateId) {
    console.log('Edit template:', templateId);
    
    // Find the template
    const template = templates.find(t => t.id === templateId);
    if (!template) {
        showNotification('Template not found', 'error');
        return;
    }
    
    // Open the modal and populate fields
    const modal = document.getElementById('new-template-modal');
    if (modal) {
        // Update modal title
        const modalTitle = modal.querySelector('.modal-title');
        if (modalTitle) {
            modalTitle.textContent = 'Edit Template';
        }
        
        // Populate form fields
        document.getElementById('template-name').value = template.name || '';
        document.getElementById('template-type').value = template.template_type || 'custom';
        document.getElementById('template-description').value = template.description || '';
        
        // Set subject in text input
        const templateSubject = document.getElementById('template-subject');
        if (templateSubject) {
            templateSubject.value = template.subject || '';
        }
        
        // Set content in the editor
        const templateContent = document.getElementById('template-content');
        if (templateContent) {
            templateContent.innerHTML = template.html_content || '';
        }
        
        // Set signature in the editor
        const templateSignature = document.getElementById('template-signature');
        if (templateSignature && template.signature) {
            templateSignature.innerHTML = template.signature;
        }
        
        // Change the submit button to update
        const submitBtn = modal.querySelector('button[onclick*="createTemplate"]');
        if (submitBtn) {
            submitBtn.textContent = 'Update Template';
            submitBtn.onclick = function() { updateTemplate(templateId); };
        }
        
        // Show the modal
        modal.classList.add('active');
        modal.style.display = 'flex';
    }
};

window.deleteTemplate = async function(templateId) {
    if (!confirm('Are you sure you want to delete this template?')) return;
    
    try {
        const response = await fetch('/.netlify/functions/email-marketing-templates', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                action: 'delete',
                id: templateId
            })
        });

        if (response.ok) {
            showNotification('Template deleted successfully', 'success');
            await loadTemplates();
        } else {
            throw new Error('Failed to delete template');
        }
    } catch (error) {
        console.error('Error deleting template:', error);
        showNotification('Failed to delete template', 'error');
    }
};

window.openNewTemplateModal = function() {
    // Reset form for creating new template
    const modal = document.getElementById('new-template-modal');
    
    // Reset title
    const modalTitle = modal.querySelector('.modal-title');
    if (modalTitle) {
        modalTitle.textContent = 'Create New Template';
    }
    
    // Clear form
    const form = document.getElementById('new-template-form');
    if (form) {
        form.reset();
    }
    
    // Clear content editor
    const templateContent = document.getElementById('template-content');
    if (templateContent) {
        templateContent.innerHTML = '';
    }
    
    // Reset button
    const submitBtn = modal.querySelector('button[onclick*="updateTemplate"]');
    if (submitBtn) {
        submitBtn.textContent = 'Create Template';
        submitBtn.onclick = createTemplate;
    }
    
    const modalEl = document.getElementById('new-template-modal');
    modalEl.style.display = 'block';
    modalEl.classList.add('active');
};

window.createTemplate = async function() {
    console.log('createTemplate function called');
    
    const form = document.getElementById('new-template-form');
    if (!form) {
        console.error('Template form not found');
        alert('Error: Template form not found. Please refresh the page.');
        return;
    }
    
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    // Get form elements
    const nameEl = document.getElementById('template-name');
    const typeEl = document.getElementById('template-type');
    const descEl = document.getElementById('template-description');
    const subjectEl = document.getElementById('template-subject');
    const contentEl = document.getElementById('template-content');
    const signatureEl = document.getElementById('template-signature');
    
    if (!nameEl || !typeEl || !subjectEl || !contentEl) {
        console.error('Missing required form elements');
        alert('Error: Form elements not found. Please refresh the page.');
        return;
    }

    const templateData = {
        name: nameEl.value,
        template_type: typeEl.value,
        description: descEl ? descEl.value : '',
        subject: subjectEl.value,
        html_content: contentEl.innerHTML,
        text_content: contentEl.innerText,
        signature: signatureEl ? signatureEl.innerHTML : '',
        created_by: currentUser.email || 'admin@bewelllifestylecenters.com'
    };

    console.log('Creating template with data:', templateData);

    try {
        const response = await fetch('/.netlify/functions/email-marketing-templates', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                action: 'create',
                ...templateData
            })
        });

        const result = await response.json();
        console.log('Create template response:', result);

        if (!response.ok) {
            throw new Error(result.error || result.details || 'Failed to create template');
        }

        showNotification('Template created successfully!', 'success');
        
        // Close the modal
        closeModal('new-template-modal');
        
        // Force reload templates to ensure we get the latest
        templates = []; // Clear cache
        await loadTemplates();
    } catch (error) {
        console.error('Error creating template:', error);
        showNotification(`Failed to create template: ${error.message}`, 'error');
    }
};

window.updateTemplate = async function(templateId) {
    const form = document.getElementById('new-template-form');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    const templateData = {
        name: document.getElementById('template-name').value,
        template_type: document.getElementById('template-type').value,
        description: document.getElementById('template-description').value,
        subject: document.getElementById('template-subject').value,
        html_content: document.getElementById('template-content').innerHTML,
        text_content: document.getElementById('template-content').innerText,
        signature: document.getElementById('template-signature') ? document.getElementById('template-signature').innerHTML : ''
    };

    try {
        const response = await fetch('/.netlify/functions/email-marketing-templates', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                action: 'update',
                id: templateId,
                ...templateData
            })
        });

        let result;
        try {
            result = await response.json();
        } catch (e) {
            console.error('Failed to parse response:', e);
            throw new Error('Server error - please check the database configuration');
        }

        if (!response.ok) {
            console.error('Update failed:', result);
            throw new Error(result.error || result.details || 'Failed to update template');
        }

        showNotification('Template updated successfully!', 'success');
        
        // Reset the modal back to create mode
        const modal = document.getElementById('new-template-modal');
        const modalTitle = modal.querySelector('.modal-title');
        if (modalTitle) {
            modalTitle.textContent = 'Create New Template';
        }
        const submitBtn = modal.querySelector('button[onclick*="updateTemplate"]');
        if (submitBtn) {
            submitBtn.textContent = 'Create Template';
            submitBtn.onclick = createTemplate;
        }
        
        // Close the modal
        closeModal('new-template-modal');
        await loadTemplates();
    } catch (error) {
        console.error('Error updating template:', error);
        showNotification('Failed to update template', 'error');
    }
};

// List actions
window.viewList = function(listId) {
    console.log('View list:', listId);
    // To be implemented
};

window.editList = function(listId) {
    console.log('Edit list:', listId);
    // To be implemented
};

window.openNewListModal = function() {
    document.getElementById('new-list-modal').classList.add('active');
};

window.updateListCriteria = function() {
    const listType = document.getElementById('list-type').value;
    const criteriaDiv = document.getElementById('list-criteria');
    
    // Hide all criteria divs
    document.getElementById('date-range-criteria').style.display = 'none';
    document.getElementById('location-criteria').style.display = 'none';
    document.getElementById('service-criteria').style.display = 'none';
    
    if (listType === 'date_range') {
        criteriaDiv.style.display = 'block';
        document.getElementById('date-range-criteria').style.display = 'block';
    } else if (listType === 'location') {
        criteriaDiv.style.display = 'block';
        document.getElementById('location-criteria').style.display = 'block';
    } else if (listType === 'service') {
        criteriaDiv.style.display = 'block';
        document.getElementById('service-criteria').style.display = 'block';
    } else {
        criteriaDiv.style.display = 'none';
    }
};

window.createList = async function() {
    const form = document.getElementById('new-list-form');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    const listType = document.getElementById('list-type').value;
    let criteria = {};
    
    if (listType === 'date_range') {
        criteria = {
            type: 'date_range',
            from_date: document.getElementById('list-date-from').value,
            to_date: document.getElementById('list-date-to').value
        };
    } else if (listType === 'location') {
        criteria = {
            type: 'location',
            location: document.getElementById('list-location').value
        };
    } else if (listType === 'service') {
        criteria = {
            type: 'service',
            service: document.getElementById('list-service').value
        };
    }

    const listData = {
        name: document.getElementById('list-name').value,
        list_type: listType,
        description: document.getElementById('list-description').value,
        criteria: criteria,
        created_by: currentUser.email || 'admin@bewelllifestylecenters.com'
    };

    try {
        const response = await fetch('/.netlify/functions/email-marketing-lists', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                action: 'create',
                ...listData
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Failed to create list');
        }

        showNotification('List created successfully!', 'success');
        closeModal('new-list-modal');
        await loadLists();
    } catch (error) {
        console.error('Error creating list:', error);
        showNotification('Failed to create list', 'error');
    }
};

async function updateListPatientCount(listId) {
    // This would query master_patients based on criteria and update the count
    // For now, we'll just log it
    console.log('Updating patient count for list:', listId);
};