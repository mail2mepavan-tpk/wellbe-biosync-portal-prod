// Analytics & Reports JavaScript - PRODUCTION VERSION
// Integrates real patient data with marketing analytics
// READ-ONLY access to patient data - no writes or modifications

let charts = {};
let metricsData = [];
let campaignData = [];
let patientAnalyticsLoaded = false;

// Initialize Supabase client (check if not already initialized)
if (!window.supabaseClient) {
    if (window.supabase && MARKETING_CONFIG) {
        window.supabaseClient = window.supabase.createClient(
            MARKETING_CONFIG.SUPABASE_URL,
            MARKETING_CONFIG.SUPABASE_ANON_KEY
        );
        console.log('[Analytics] Supabase client initialized');
    } else {
        console.error('[Analytics] Supabase or MARKETING_CONFIG not available');
    }
}

// Use the global supabase client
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
    
    // Default to today's date for both start and end
    const todayStr = today.toISOString().split('T')[0];
    
    document.getElementById('startDate').value = todayStr;
    document.getElementById('endDate').value = todayStr;
}

// Load analytics data
async function loadAnalyticsData() {
    try {
        // Show loading state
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
    renderMetrics();
    initializeCharts();
    renderCampaignTable();
    if (patientAnalyticsLoaded) {
        renderPatientMetrics();
        renderPatientCharts();
    }
}

// Setup event listeners
function setupEventListeners() {
    // Location filter
    const locationFilter = document.getElementById('locationFilter');
    if (locationFilter) {
        locationFilter.addEventListener('change', () => {
            console.log('[Analytics] Location filter changed to:', locationFilter.value);
            updateDateRange();
        });
    }
    
    // Service filter
    const serviceFilter = document.getElementById('serviceFilter');
    if (serviceFilter) {
        serviceFilter.addEventListener('change', () => {
            console.log('[Analytics] Service filter changed to:', serviceFilter.value);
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
    
    // Calculate unique patients vs total records
    const newPatientsRecords = metrics.newPatients;
    const uniqueNewPatients = [...new Set(newPatientsRecords.map(p => p.name))];
    const newPatientsCount = uniqueNewPatients.length;
    
    const returningPatientsRecords = metrics.returningPatients;
    const uniqueReturningPatients = [...new Set(returningPatientsRecords.map(p => p.name))];
    const returningPatientsCount = uniqueReturningPatients.length;
    
    const totalVisits = newPatientsRecords.length + returningPatientsRecords.length;
    const retentionRate = metrics.retentionData.rate;
    
    // Find or create patient metric cards
    updateMetricCard('new-patients', newPatientsCount, 'New Patients');
    updateMetricCard('returning-patients', returningPatientsCount, 'Returning Patients');
    updateMetricCard('total-visits', totalVisits, 'Total Visits');
    updateMetricCard('retention-rate', `${retentionRate}%`, 'Retention Rate');
    
    // Add service and location breakdown for new patients
    if (newPatientsRecords.length > 0) {
        // Group by location and service
        const locationServiceBreakdown = {};
        newPatientsRecords.forEach(patient => {
            const location = patient.location || 'Unknown';
            const service = patient.reason || 'Unknown';
            const key = `${location}-${service}`;
            
            if (!locationServiceBreakdown[location]) {
                locationServiceBreakdown[location] = {};
            }
            locationServiceBreakdown[location][service] = (locationServiceBreakdown[location][service] || 0) + 1;
        });
        
        // Create detailed breakdown text
        let detailText = '';
        Object.entries(locationServiceBreakdown).forEach(([location, services]) => {
            const serviceText = Object.entries(services)
                .map(([service, count]) => `${service}:${count}`)
                .join(', ');
            detailText += `${location} (${serviceText}) `;
        });
        
        const detailElement = document.getElementById('newPatientsDetail');
        if (detailElement) {
            detailElement.textContent = detailText.trim();
        }
        
        // Log detailed breakdown for debugging
        console.log('[Analytics] New Patients Breakdown by Location/Service:', locationServiceBreakdown);
        console.log('[Analytics] All new patient names:', uniqueNewPatients);
        console.log('[Analytics] Full new patient records:');
        newPatientsRecords.forEach(p => {
            console.log(`  - ${p.name} | ${p.location} | ${p.reason} | ${p.time_in}`);
        });
    }
}

// Update or create metric card
function updateMetricCard(id, value, label) {
    let card = document.getElementById(id);
    
    if (!card) {
        // Create new card if it doesn't exist
        const metricsGrid = document.querySelector('.metrics-grid');
        if (!metricsGrid) return;
        
        const newCard = document.createElement('div');
        newCard.className = 'metric-card';
        newCard.id = id;
        newCard.innerHTML = `
            <div class="metric-header">
                <span class="metric-label">${label}</span>
                <i class="fas fa-${getIconForMetric(id)} metric-icon"></i>
            </div>
            <div class="metric-value">${value}</div>
            <div class="metric-trend">
                <div id="${id}Sparkline" class="sparkline"></div>
            </div>
        `;
        metricsGrid.appendChild(newCard);
    } else {
        // Update existing card
        const valueElement = card.querySelector('.metric-value');
        if (valueElement) {
            valueElement.textContent = value;
        }
    }
}

// Get icon for metric type
function getIconForMetric(metricId) {
    const icons = {
        'new-patients': 'user-plus',
        'returning-patients': 'users',
        'total-visits': 'calendar-check',
        'retention-rate': 'percentage'
    };
    return icons[metricId] || 'chart-line';
}

// Render patient charts
function renderPatientCharts() {
    const metrics = window.patientMetrics;
    if (!metrics) return;
    
    // Add patient visit trends chart
    renderVisitTrendsChart();
    
    // Add service breakdown chart
    renderServiceBreakdownChart();
    
    // Add location comparison chart
    renderLocationComparisonChart();
}

// Render visit trends chart
function renderVisitTrendsChart() {
    const trends = window.patientMetrics.dailyTrends;
    if (!trends) return;
    
    // Find or create canvas
    let canvas = document.getElementById('visitTrendsChart');
    if (!canvas) {
        const chartsSection = document.querySelector('.charts-grid') || createChartsSection();
        const chartCard = createChartCard('Patient Visit Trends', 'visitTrendsChart');
        chartsSection.appendChild(chartCard);
        canvas = document.getElementById('visitTrendsChart');
    }
    
    const ctx = canvas.getContext('2d');
    
    // Destroy existing chart if it exists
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
    
    // Find or create canvas
    let canvas = document.getElementById('serviceBreakdownChart');
    if (!canvas) {
        const chartsSection = document.querySelector('.charts-grid') || createChartsSection();
        const chartCard = createChartCard('Visits by Service', 'serviceBreakdownChart');
        chartsSection.appendChild(chartCard);
        canvas = document.getElementById('serviceBreakdownChart');
    }
    
    const ctx = canvas.getContext('2d');
    
    // Prepare data
    const labels = Object.keys(visitsByService).map(service => 
        PatientAnalytics.SERVICE_CATEGORIES[service] || service
    );
    const data = Object.values(visitsByService);
    
    // Destroy existing chart if it exists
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
    
    // Find or create canvas
    let canvas = document.getElementById('locationComparisonChart');
    if (!canvas) {
        const chartsSection = document.querySelector('.charts-grid') || createChartsSection();
        const chartCard = createChartCard('Location Performance', 'locationComparisonChart');
        chartsSection.appendChild(chartCard);
        canvas = document.getElementById('locationComparisonChart');
    }
    
    const ctx = canvas.getContext('2d');
    
    // Prepare data
    const locations = Object.keys(locationData);
    const newPatientData = locations.map(loc => locationData[loc].new);
    const returningPatientData = locations.map(loc => locationData[loc].returning);
    
    // Destroy existing chart if it exists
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

// Create charts section if it doesn't exist
function createChartsSection() {
    const container = document.querySelector('.container');
    const section = document.createElement('div');
    section.className = 'charts-grid';
    section.innerHTML = '<h2 class="section-title">Patient Analytics</h2>';
    container.appendChild(section);
    return section;
}

// Create chart card
function createChartCard(title, canvasId) {
    const card = document.createElement('div');
    card.className = 'chart-card';
    card.innerHTML = `
        <div class="chart-header">
            <h3>${title}</h3>
            <button class="chart-options-btn" onclick="toggleChartOptions('${canvasId}')">
                <i class="fas fa-ellipsis-v"></i>
            </button>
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

// Render metrics
function renderMetrics() {
    // Render any existing marketing metrics
    const campaignMetrics = calculateCampaignMetrics();
    
    updateMetricCard('total-reach', campaignMetrics.totalReach, 'Total Reach');
    updateMetricCard('avg-engagement', `${campaignMetrics.avgEngagement}%`, 'Avg Engagement');
    updateMetricCard('total-conversions', campaignMetrics.totalConversions, 'Conversions');
    
    if (hasRole(['management', 'admin'])) {
        updateMetricCard('roi', `${campaignMetrics.roi}%`, 'ROI');
    }
}

// Calculate campaign metrics
function calculateCampaignMetrics() {
    // In production, these would come from real campaign data
    return {
        totalReach: '45.2K',
        avgEngagement: '4.8',
        totalConversions: 342,
        roi: 124
    };
}

// Initialize marketing charts
function initializeCharts() {
    // Keep existing marketing charts
    initializeMarketingCharts();
}

// Initialize marketing charts
function initializeMarketingCharts() {
    const chartOptions = getChartOptions();
    
    // Traffic Sources Chart
    const trafficCanvas = document.getElementById('trafficChart');
    if (trafficCanvas) {
        const trafficCtx = trafficCanvas.getContext('2d');
        
        if (charts.traffic) {
            charts.traffic.destroy();
        }
        
        charts.traffic = new Chart(trafficCtx, {
            type: 'doughnut',
            data: {
                labels: ['Organic Search', 'Social Media', 'Direct', 'Email', 'Referral', 'Paid Ads'],
                datasets: [{
                    data: [35, 25, 18, 12, 7, 3],
                    backgroundColor: [
                        '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6',
                        '#ef4444', '#6b7280'
                    ],
                    borderWidth: 0
                }]
            },
            options: {
                ...chartOptions,
                scales: undefined,
                plugins: {
                    ...chartOptions.plugins,
                    legend: {
                        position: 'right'
                    }
                }
            }
        });
    }
    
    // Other marketing charts...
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
                <td>-</td>
                <td>-</td>
                <td data-role="management,admin">${(campaign.budget || 0).toLocaleString()}</td>
                <td data-role="management,admin">-</td>
                <td>
                    <button class="action-btn" onclick="viewCampaignDetails('${campaign.id}')">
                        <i class="fas fa-chart-bar"></i> Details
                    </button>
                </td>
            </tr>
        `;
    }).join('');
    
    // Apply permissions
    MarketingAuth.applyUIPermissions();
}

// Update date range
async function updateDateRange() {
    // Clear cache for fresh data
    if (window.PatientAnalytics) {
        PatientAnalytics.clearCache();
    }
    
    // Reload all data
    await loadAnalyticsData();
    
    showNotification('Analytics updated');
}

// Toggle export menu
function toggleExportMenu() {
    const menu = document.getElementById('exportMenu');
    menu.classList.toggle('active');
}

// Export data
async function exportData(format) {
    if (!hasPermission('analytics', 'export')) {
        alert('You do not have permission to export data');
        return;
    }
    
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    
    switch (format) {
        case 'csv':
            await exportCSV(startDate, endDate);
            break;
        case 'pdf':
            alert('PDF export will be available soon');
            break;
        case 'email':
            alert('Email report will be available soon');
            break;
    }
    
    document.getElementById('exportMenu').classList.remove('active');
}

// Export CSV with patient data
async function exportCSV(startDate, endDate) {
    try {
        // Prepare headers
        const headers = [
            'Date', 'Type', 'Category', 'Location', 'Count', 'Details'
        ];
        
        const rows = [];
        
        // Add patient data if available
        if (patientAnalyticsLoaded) {
            const metrics = window.patientMetrics;
            
            // Summary row
            rows.push([
                `${startDate} to ${endDate}`,
                'Summary',
                'Patients',
                'All',
                metrics.newPatients.length + metrics.returningPatients.length,
                `New: ${metrics.newPatients.length}, Returning: ${metrics.returningPatients.length}, Retention: ${metrics.retentionData.rate}%`
            ]);
            
            // Service breakdown
            Object.entries(metrics.visitsByService).forEach(([service, count]) => {
                const serviceName = PatientAnalytics.SERVICE_CATEGORIES[service] || service;
                rows.push([
                    endDate,
                    'Service',
                    serviceName,
                    'All',
                    count,
                    ''
                ]);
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
    
    // Show campaign details modal or navigate to detail page
    alert(`Campaign: ${campaign.title}\nStatus: ${campaign.status}\nLocation: ${campaign.location || 'All'}`);
}

// Toggle chart options
function toggleChartOptions(chartName) {
    // In production, this would show chart configuration options
    console.log(`Chart options for ${chartName}`);
}

// Show loading state
function showLoadingState() {
    // Add loading overlay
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

// Add loading styles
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
    
    .section-title {
        font-size: 1.5rem;
        margin: 2rem 0 1rem;
        color: var(--text-primary);
    }
    
    .charts-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(400px, 1fr));
        gap: 1.5rem;
        margin-top: 2rem;
    }
    
    .charts-grid h2 {
        grid-column: 1 / -1;
    }
`;
document.head.appendChild(style);