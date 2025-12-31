// Analytics & Reports JavaScript - CLEAN VERSION
// Only shows REAL data - no dummy/placeholder metrics

let charts = {};
let campaignData = [];
let patientAnalyticsLoaded = false;

// Initialize Supabase client
if (!window.supabaseClient) {
    if (window.supabase && MARKETING_CONFIG) {
        window.supabaseClient = window.supabase.createClient(
            MARKETING_CONFIG.SUPABASE_URL,
            MARKETING_CONFIG.SUPABASE_ANON_KEY
        );
        console.log('[Analytics] Supabase client initialized');
    }
}

const supabase = window.supabaseClient;

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', function() {
    initializeDateRange();
    loadAnalyticsData();
    setupEventListeners();
});

// Initialize date range
function initializeDateRange() {
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    
    document.getElementById('startDate').value = todayStr;
    document.getElementById('endDate').value = todayStr;
}

// Load analytics data
async function loadAnalyticsData() {
    try {
        showLoadingState();
        
        // Load marketing campaigns from Supabase
        await loadMarketingCampaigns();
        
        // Load patient analytics
        await loadPatientAnalytics();
        
        // Render all components
        await renderAllComponents();
        
    } catch (error) {
        console.error('[Analytics] Error loading data:', error);
        showError('Failed to load analytics data. Please try again.');
    } finally {
        hideLoadingState();
    }
}

// Load marketing campaigns from Supabase
async function loadMarketingCampaigns() {
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    
    const { data, error } = await supabase
        .from('marketing_campaigns')
        .select('*')
        .gte('start_date', startDate)
        .lte('start_date', endDate)
        .order('start_date', { ascending: false });
    
    if (error) {
        console.error('[Analytics] Error loading campaigns:', error);
        return;
    }
    
    campaignData = data || [];
}

// Load patient analytics
async function loadPatientAnalytics() {
    if (!window.PatientAnalytics) {
        console.error('[Analytics] Patient analytics module not loaded');
        return;
    }
    
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    const location = document.getElementById('locationFilter')?.value || 'all';
    const service = document.getElementById('serviceFilter')?.value || 'all';
    
    console.log('[Analytics] Loading data for:', { startDate, endDate, location, service });
    
    // Load all patient metrics
    const [newPatients, returningPatients, visitsByService, retentionData, dailyTrends, locationComparison] = await Promise.all([
        PatientAnalytics.getNewPatients(startDate, endDate, location, service),
        PatientAnalytics.getReturningPatients(startDate, endDate, location, service),
        PatientAnalytics.getVisitsByService(startDate, endDate, location),
        PatientAnalytics.getRetentionRate(startDate, endDate, location),
        PatientAnalytics.getDailyVisitTrends(30, location),
        PatientAnalytics.getLocationComparison(startDate, endDate)
    ]);
    
    // Store for use in rendering
    window.patientMetrics = {
        newPatients,
        returningPatients,
        visitsByService,
        retentionData,
        dailyTrends,
        locationComparison
    };
    
    patientAnalyticsLoaded = true;
}

// Render all components
async function renderAllComponents() {
    if (patientAnalyticsLoaded) {
        renderPatientMetrics();
        renderPatientCharts();
    }
    renderCampaignTable();
}

// Setup event listeners
function setupEventListeners() {
    // Location filter
    const locationFilter = document.getElementById('locationFilter');
    if (locationFilter) {
        locationFilter.addEventListener('change', () => {
            updateDateRange();
        });
    }
    
    // Service filter
    const serviceFilter = document.getElementById('serviceFilter');
    if (serviceFilter) {
        serviceFilter.addEventListener('change', () => {
            updateDateRange();
        });
    }
    
    // Export menu
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.dropdown')) {
            document.getElementById('exportMenu').classList.remove('active');
        }
    });
}

// Render patient metrics
function renderPatientMetrics() {
    const metrics = window.patientMetrics;
    if (!metrics) return;
    
    // Calculate unique patients
    const uniqueNewPatients = [...new Set(metrics.newPatients.map(p => p.name))];
    const newPatientsCount = uniqueNewPatients.length;
    
    const uniqueReturningPatients = [...new Set(metrics.returningPatients.map(p => p.name))];
    const returningPatientsCount = uniqueReturningPatients.length;
    
    const totalVisits = metrics.newPatients.length + metrics.returningPatients.length;
    const retentionRate = metrics.retentionData.rate;
    
    // Update metric cards
    updateMetricCard('new-patients', newPatientsCount);
    updateMetricCard('returning-patients', returningPatientsCount);
    updateMetricCard('total-visits', totalVisits);
    updateMetricCard('retention-rate', `${retentionRate}%`);
    
    // Add service and location breakdown for new patients
    if (metrics.newPatients.length > 0) {
        // Group by location and service
        const locationServiceBreakdown = {};
        metrics.newPatients.forEach(patient => {
            const location = patient.location || 'Unknown';
            const service = patient.reason || 'Unknown';
            
            if (!locationServiceBreakdown[location]) {
                locationServiceBreakdown[location] = {};
            }
            locationServiceBreakdown[location][service] = (locationServiceBreakdown[location][service] || 0) + 1;
        });
        
        // Create detailed breakdown text
        let detailText = '';
        Object.entries(locationServiceBreakdown).forEach(([location, services]) => {
            const serviceText = Object.entries(services)
                .map(([service, count]) => `${service}: ${count}`)
                .join(', ');
            detailText += `${location} (${serviceText}) `;
        });
        
        const detailElement = document.getElementById('newPatientsDetail');
        if (detailElement) {
            detailElement.textContent = detailText.trim();
            detailElement.style.fontSize = '0.8rem';
            detailElement.style.color = '#9ca3af';
            detailElement.style.marginTop = '0.5rem';
        }
    }
}

// Update metric card
function updateMetricCard(id, value) {
    const card = document.getElementById(id);
    if (card) {
        const valueElement = card.querySelector('.metric-value');
        if (valueElement) {
            valueElement.textContent = value;
        }
    }
}

// Render patient charts
function renderPatientCharts() {
    const metrics = window.patientMetrics;
    if (!metrics) return;
    
    renderVisitTrendsChart();
    renderServiceBreakdownChart();
    renderLocationComparisonChart();
}

// Render visit trends chart
function renderVisitTrendsChart() {
    const trends = window.patientMetrics.dailyTrends;
    if (!trends || trends.dates.length === 0) return;
    
    let canvas = document.getElementById('visitTrendsChart');
    if (!canvas) {
        const chartsSection = document.querySelector('.charts-grid');
        const chartCard = createChartCard('Patient Visit Trends', 'visitTrendsChart');
        chartsSection.appendChild(chartCard);
        canvas = document.getElementById('visitTrendsChart');
    }
    
    const ctx = canvas.getContext('2d');
    
    if (charts.visitTrends) {
        charts.visitTrends.destroy();
    }
    
    charts.visitTrends = new Chart(ctx, {
        type: 'line',
        data: {
            labels: trends.dates,
            datasets: [{
                label: 'New Patients',
                data: trends.newPatients,
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                tension: 0.3
            }, {
                label: 'Returning Patients',
                data: trends.returningPatients,
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                tension: 0.3
            }]
        },
        options: getChartOptions()
    });
}

// Render service breakdown chart
function renderServiceBreakdownChart() {
    const visitsByService = window.patientMetrics.visitsByService;
    if (!visitsByService || Object.keys(visitsByService).length === 0) return;
    
    let canvas = document.getElementById('serviceBreakdownChart');
    if (!canvas) {
        const chartsSection = document.querySelector('.charts-grid');
        const chartCard = createChartCard('Visits by Service', 'serviceBreakdownChart');
        chartsSection.appendChild(chartCard);
        canvas = document.getElementById('serviceBreakdownChart');
    }
    
    const ctx = canvas.getContext('2d');
    
    const labels = Object.keys(visitsByService).map(service => 
        PatientAnalytics.SERVICE_CATEGORIES[service] || service
    );
    const data = Object.values(visitsByService);
    
    if (charts.serviceBreakdown) {
        charts.serviceBreakdown.destroy();
    }
    
    charts.serviceBreakdown = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: [
                    '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6',
                    '#ef4444', '#6b7280', '#84cc16', '#06b6d4',
                    '#ec4899', '#f97316', '#14b8a6'
                ],
                borderWidth: 0
            }]
        },
        options: {
            ...getChartOptions(),
            scales: undefined,
            plugins: {
                ...getChartOptions().plugins,
                legend: {
                    position: 'right',
                    labels: {
                        color: '#d1d5db',
                        font: {
                            size: 12
                        }
                    }
                }
            }
        }
    });
}

// Render location comparison chart
function renderLocationComparisonChart() {
    const locationData = window.patientMetrics.locationComparison;
    if (!locationData || Object.keys(locationData).length === 0) return;
    
    let canvas = document.getElementById('locationComparisonChart');
    if (!canvas) {
        const chartsSection = document.querySelector('.charts-grid');
        const chartCard = createChartCard('Location Performance', 'locationComparisonChart');
        chartsSection.appendChild(chartCard);
        canvas = document.getElementById('locationComparisonChart');
    }
    
    const ctx = canvas.getContext('2d');
    
    const locations = Object.keys(locationData);
    const newPatientData = locations.map(loc => locationData[loc].new);
    const returningPatientData = locations.map(loc => locationData[loc].returning);
    
    if (charts.locationComparison) {
        charts.locationComparison.destroy();
    }
    
    charts.locationComparison = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: locations,
            datasets: [{
                label: 'New Patients',
                data: newPatientData,
                backgroundColor: 'rgba(16, 185, 129, 0.8)'
            }, {
                label: 'Returning Patients',
                data: returningPatientData,
                backgroundColor: 'rgba(59, 130, 246, 0.8)'
            }]
        },
        options: {
            ...getChartOptions(),
            scales: {
                ...getChartOptions().scales,
                x: {
                    stacked: true,
                    ...getChartOptions().scales.x
                },
                y: {
                    stacked: true,
                    ...getChartOptions().scales.y
                }
            }
        }
    });
}

// Create chart card
function createChartCard(title, canvasId) {
    const card = document.createElement('div');
    card.className = 'chart-card';
    card.innerHTML = `
        <div class="chart-header">
            <h3>${title}</h3>
        </div>
        <canvas id="${canvasId}"></canvas>
    `;
    return card;
}

// Get chart options
function getChartOptions() {
    return {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                labels: {
                    color: '#d1d5db',
                    font: {
                        family: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                    }
                }
            }
        },
        scales: {
            x: {
                ticks: { color: '#8892A0' },
                grid: { color: 'rgba(75, 85, 99, 0.3)' }
            },
            y: {
                ticks: { color: '#8892A0' },
                grid: { color: 'rgba(75, 85, 99, 0.3)' }
            }
        }
    };
}

// Render campaign table
function renderCampaignTable() {
    const tbody = document.getElementById('campaignTableBody');
    if (!tbody) return;
    
    const locationFilter = document.getElementById('locationFilter')?.value || 'all';
    
    // Filter campaigns
    let filteredCampaigns = campaignData.filter(campaign => {
        if (locationFilter !== 'all' && campaign.location !== 'all' && campaign.location !== locationFilter) {
            return false;
        }
        return true;
    });
    
    if (filteredCampaigns.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; color: #9ca3af;">No campaigns found for selected date range</td></tr>';
        return;
    }
    
    tbody.innerHTML = filteredCampaigns.map(campaign => {
        const type = MARKETING_CONFIG.EVENT_TYPES.find(t => t.value === campaign.event_type);
        const location = MARKETING_CONFIG.LOCATIONS.find(l => l.value === campaign.location);
        
        return `
            <tr>
                <td class="campaign-name">${campaign.title}</td>
                <td><span class="campaign-type type-${campaign.event_type}">${type?.label || campaign.event_type}</span></td>
                <td>${location?.label || 'All'}</td>
                <td>${new Date(campaign.start_date).toLocaleDateString()}</td>
                <td><span class="status-badge status-${campaign.status}">${campaign.status}</span></td>
                <td>
                    <button class="action-btn" onclick="viewCampaignDetails('${campaign.id}')">
                        <i class="fas fa-eye"></i> View
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

// Update date range
async function updateDateRange() {
    if (window.PatientAnalytics) {
        PatientAnalytics.clearCache();
    }
    
    await loadAnalyticsData();
    
    showNotification('Analytics updated');
}

// Make function available globally
window.updateDateRange = updateDateRange;

// Toggle export menu
function toggleExportMenu() {
    const menu = document.getElementById('exportMenu');
    menu.classList.toggle('active');
}

// Make function available globally
window.toggleExportMenu = toggleExportMenu;

// Export data
async function exportData(format) {
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    
    if (format === 'csv') {
        await exportCSV(startDate, endDate);
    }
    
    document.getElementById('exportMenu').classList.remove('active');
}

// Make function available globally
window.exportData = exportData;

// Export CSV with patient data
async function exportCSV(startDate, endDate) {
    try {
        const headers = ['Date', 'Type', 'Category', 'Location', 'Count', 'Details'];
        const rows = [];
        
        if (patientAnalyticsLoaded) {
            const metrics = window.patientMetrics;
            
            // Summary row
            rows.push([
                `${startDate} to ${endDate}`,
                'Summary',
                'Patients',
                'All',
                metrics.newPatients.length + metrics.returningPatients.length,
                `New: ${[...new Set(metrics.newPatients.map(p => p.name))].length}, Returning: ${[...new Set(metrics.returningPatients.map(p => p.name))].length}`
            ]);
            
            // Service breakdown
            Object.entries(metrics.visitsByService).forEach(([service, count]) => {
                const serviceName = PatientAnalytics.SERVICE_CATEGORIES[service] || service;
                rows.push([endDate, 'Service', serviceName, 'All', count, '']);
            });
            
            // Location breakdown
            Object.entries(metrics.locationComparison).forEach(([location, stats]) => {
                rows.push([
                    endDate,
                    'Location',
                    location,
                    location,
                    stats.total,
                    `New: ${stats.new}, Returning: ${stats.returning}`
                ]);
            });
        }
        
        // Add campaign data
        campaignData.forEach(campaign => {
            rows.push([
                campaign.start_date,
                'Campaign',
                campaign.event_type,
                campaign.location || 'All',
                '-',
                campaign.title
            ]);
        });
        
        // Create CSV
        const csv = [
            headers.join(','),
            ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
        ].join('\n');
        
        // Download
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bewell-analytics-${startDate}-to-${endDate}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        showNotification('Analytics exported successfully');
    } catch (error) {
        console.error('[Analytics] Export error:', error);
        showError('Failed to export data');
    }
}

// View campaign details
function viewCampaignDetails(campaignId) {
    const campaign = campaignData.find(c => c.id === campaignId);
    if (!campaign) return;
    
    alert(`Campaign: ${campaign.title}\nType: ${campaign.event_type}\nLocation: ${campaign.location || 'All'}\nStatus: ${campaign.status}\nDate: ${new Date(campaign.start_date).toLocaleDateString()}`);
}

// Make function available globally
window.viewCampaignDetails = viewCampaignDetails;

// Helper functions for permissions (if not available from auth)
if (!window.hasPermission) {
    window.hasPermission = function(resource, action) {
        // Default to true for now, should be integrated with auth system
        return true;
    };
}

if (!window.hasRole) {
    window.hasRole = function(roles) {
        // Check user role from auth system
        if (window.MarketingAuth && window.MarketingAuth.getCurrentUser) {
            const user = window.MarketingAuth.getCurrentUser();
            if (!user) return false;
            const userRole = user.role ? user.role.toLowerCase() : '';
            const allowedRoles = Array.isArray(roles) ? roles : [roles];
            return allowedRoles.some(role => userRole === role.toLowerCase());
        }
        return false;
    };
}

// Show loading state
function showLoadingState() {
    const overlay = document.createElement('div');
    overlay.id = 'loadingOverlay';
    overlay.className = 'loading-overlay';
    overlay.innerHTML = `
        <div class="loading-spinner">
            <i class="fas fa-spinner fa-spin"></i>
            <p>Loading analytics...</p>
        </div>
    `;
    document.body.appendChild(overlay);
}

// Hide loading state
function hideLoadingState() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.remove();
    }
}

// Show error message
function showError(message) {
    showNotification(message, 'error');
}

// Show notification
function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'error' ? '#ef4444' : 'var(--accent-green)'};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 4px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// Add styles
const style = document.createElement('style');
style.textContent = `
    .loading-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
    }
    
    .loading-spinner {
        text-align: center;
        color: white;
    }
    
    .loading-spinner i {
        font-size: 3rem;
        margin-bottom: 1rem;
    }
    
    .alert {
        display: flex;
        align-items: flex-start;
        gap: 1rem;
    }
    
    .alert ul {
        margin: 0;
        padding: 0;
        list-style: disc;
    }
    
    .alert-info {
        color: #93c5fd;
    }
    
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .metric-detail {
        font-size: 0.8rem;
        color: #9ca3af;
        margin-top: 0.5rem;
        line-height: 1.4;
    }
`;
document.head.appendChild(style);