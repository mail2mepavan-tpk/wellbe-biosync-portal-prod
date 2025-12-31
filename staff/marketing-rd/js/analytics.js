// Analytics & Reports JavaScript
// Version: 1.0.0

let charts = {};
let metricsData = [];
let campaignData = [];

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', function() {
    initializeSandboxBanner();
    initializeDateRange();
    loadAnalyticsData();
    renderMetrics();
    initializeCharts();
    renderCampaignTable();
    setupEventListeners();
});

// Initialize sandbox banner
function initializeSandboxBanner() {
    if (MARKETING_CONFIG.SANDBOX_MODE) {
        document.body.classList.add('sandbox-mode');
        
        const banner = document.createElement('div');
        banner.className = 'sandbox-banner';
        banner.innerHTML = `
            <i class="fas fa-flask"></i>
            ${MARKETING_CONFIG.SANDBOX_BANNER_TEXT}
            <button onclick="resetSandboxData()">Reset Test Data</button>
        `;
        document.body.insertBefore(banner, document.body.firstChild);
    }
}

// Initialize date range
function initializeDateRange() {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 1);
    
    document.getElementById('startDate').value = startDate.toISOString().split('T')[0];
    document.getElementById('endDate').value = endDate.toISOString().split('T')[0];
}

// Load analytics data
function loadAnalyticsData() {
    // Load from localStorage (sandbox mode)
    const storedMetrics = localStorage.getItem('marketing_sandbox_analytics');
    if (storedMetrics) {
        metricsData = JSON.parse(storedMetrics);
    }
    
    // Load campaign data
    const storedEvents = localStorage.getItem('marketing_sandbox_events');
    if (storedEvents) {
        campaignData = JSON.parse(storedEvents);
    }
}

// Setup event listeners
function setupEventListeners() {
    // Location filter
    document.getElementById('locationFilter').addEventListener('change', renderCampaignTable);
    
    // Export menu close on outside click
    document.addEventListener('click', function(e) {
        if (!e.target.closest('.dropdown')) {
            document.getElementById('exportMenu').classList.remove('active');
        }
    });
}

// Toggle export menu
function toggleExportMenu() {
    const menu = document.getElementById('exportMenu');
    menu.classList.toggle('active');
}

// Render metrics with sparklines
function renderMetrics() {
    // Generate sparkline data
    const sparklineData = {
        reach: generateSparklineData(8, 40000, 50000),
        engagement: generateSparklineData(8, 3.5, 5.5),
        conversions: generateSparklineData(8, 280, 380),
        roi: generateSparklineData(8, 100, 150)
    };
    
    // Render sparklines
    renderSparkline('reachSparkline', sparklineData.reach);
    renderSparkline('engagementSparkline', sparklineData.engagement);
    renderSparkline('conversionsSparkline', sparklineData.conversions);
    
    if (hasRole(['management', 'admin'])) {
        renderSparkline('roiSparkline', sparklineData.roi);
    }
}

// Generate sparkline data
function generateSparklineData(points, min, max) {
    const data = [];
    for (let i = 0; i < points; i++) {
        data.push(Math.random() * (max - min) + min);
    }
    return data;
}

// Render sparkline
function renderSparkline(elementId, data) {
    const container = document.getElementById(elementId);
    if (!container) return;
    
    const width = container.offsetWidth;
    const height = 40;
    const padding = 2;
    
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min;
    
    const points = data.map((value, index) => {
        const x = (index / (data.length - 1)) * (width - 2 * padding) + padding;
        const y = height - ((value - min) / range) * (height - 2 * padding) - padding;
        return `${x},${y}`;
    }).join(' ');
    
    const svg = `
        <svg width="${width}" height="${height}" class="sparkline-container">
            <polyline
                points="${points}"
                class="sparkline-path"
            />
            <polygon
                points="${padding},${height} ${points} ${width - padding},${height}"
                class="sparkline-area"
            />
        </svg>
    `;
    
    container.innerHTML = svg;
}

// Initialize all charts
function initializeCharts() {
    const chartOptions = {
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
    
    // Traffic Sources Chart
    const trafficCtx = document.getElementById('trafficChart').getContext('2d');
    charts.traffic = new Chart(trafficCtx, {
        type: 'doughnut',
        data: {
            labels: ['Organic Search', 'Social Media', 'Direct', 'Email', 'Referral', 'Paid Ads'],
            datasets: [{
                data: [35, 25, 18, 12, 7, 3],
                backgroundColor: [
                    '#3b82f6',
                    '#10b981',
                    '#f59e0b',
                    '#8b5cf6',
                    '#ef4444',
                    '#6b7280'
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
    
    // Conversion Funnel Chart
    const funnelCtx = document.getElementById('funnelChart').getContext('2d');
    charts.funnel = new Chart(funnelCtx, {
        type: 'bar',
        data: {
            labels: ['Visits', 'Leads', 'Qualified', 'Booked', 'Converted'],
            datasets: [{
                label: 'Conversion Funnel',
                data: [10000, 3500, 1200, 450, 342],
                backgroundColor: 'rgba(164, 124, 91, 0.8)',
                borderColor: '#A47C5B',
                borderWidth: 1
            }]
        },
        options: {
            ...chartOptions,
            indexAxis: 'y',
            plugins: {
                ...chartOptions.plugins,
                legend: {
                    display: false
                }
            }
        }
    });
    
    // Campaign Performance Chart
    const performanceCtx = document.getElementById('performanceChart').getContext('2d');
    charts.performance = new Chart(performanceCtx, {
        type: 'line',
        data: {
            labels: generateDateLabels(7),
            datasets: [{
                label: 'Reach',
                data: [42000, 43500, 44200, 45000, 44800, 45200, 46100],
                borderColor: '#3b82f6',
                backgroundColor: 'rgba(59, 130, 246, 0.1)',
                tension: 0.3
            }, {
                label: 'Engagement',
                data: [1850, 1920, 1980, 2050, 2010, 2100, 2150],
                borderColor: '#10b981',
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                tension: 0.3
            }]
        },
        options: chartOptions
    });
    
    // Channel Comparison Chart
    const channelsCtx = document.getElementById('channelsChart').getContext('2d');
    charts.channels = new Chart(channelsCtx, {
        type: 'bar',
        data: {
            labels: ['Facebook', 'Instagram', 'LinkedIn', 'Email', 'Google Ads'],
            datasets: [{
                label: 'Reach',
                data: [15000, 18000, 5000, 8000, 12000],
                backgroundColor: 'rgba(59, 130, 246, 0.8)'
            }, {
                label: 'Conversions',
                data: [85, 120, 35, 65, 95],
                backgroundColor: 'rgba(16, 185, 129, 0.8)'
            }]
        },
        options: chartOptions
    });
}

// Generate date labels
function generateDateLabels(days) {
    const labels = [];
    const date = new Date();
    
    for (let i = days - 1; i >= 0; i--) {
        const d = new Date(date);
        d.setDate(date.getDate() - i);
        labels.push(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
    }
    
    return labels;
}

// Render campaign table
function renderCampaignTable() {
    const tbody = document.getElementById('campaignTableBody');
    const locationFilter = document.getElementById('locationFilter').value;
    
    // Filter campaigns
    let filteredCampaigns = campaignData.filter(campaign => {
        if (locationFilter !== 'all' && campaign.location !== 'all' && campaign.location !== locationFilter) {
            return false;
        }
        return true;
    });
    
    // Add sample performance data
    const sampleCampaigns = filteredCampaigns.map(campaign => ({
        ...campaign,
        reach: Math.floor(Math.random() * 50000) + 10000,
        conversions: Math.floor(Math.random() * 500) + 50,
        roi: Math.floor(Math.random() * 200) + 50
    }));
    
    tbody.innerHTML = sampleCampaigns.map(campaign => {
        const type = MARKETING_CONFIG.EVENT_TYPES.find(t => t.value === campaign.event_type);
        const location = MARKETING_CONFIG.LOCATIONS.find(l => l.value === campaign.location);
        const roiClass = campaign.roi > 100 ? 'performance-high' : 
                        campaign.roi > 50 ? 'performance-medium' : 'performance-low';
        
        return `
            <tr>
                <td class="campaign-name">${campaign.title.replace('SANDBOX TEST - ', '')}</td>
                <td><span class="campaign-type type-${campaign.event_type}">${type?.label || campaign.event_type}</span></td>
                <td>${location?.label || 'All'}</td>
                <td>${new Date(campaign.start_date).toLocaleDateString()}</td>
                <td><span class="status-badge status-${campaign.status}">${campaign.status}</span></td>
                <td>${campaign.reach.toLocaleString()}</td>
                <td>${campaign.conversions}</td>
                <td data-role="management,admin">$${(campaign.budget || 0).toLocaleString()}</td>
                <td data-role="management,admin">
                    <span class="performance-badge ${roiClass}">
                        <i class="fas fa-arrow-${campaign.roi > 100 ? 'up' : 'down'}"></i>
                        ${campaign.roi}%
                    </span>
                </td>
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
function updateDateRange() {
    // In production, this would refetch data
    showNotification('Date range updated');
    
    // Refresh charts with new data
    initializeCharts();
    renderCampaignTable();
}

// Export data
function exportData(format) {
    if (!hasPermission('analytics', 'export')) {
        alert('You do not have permission to export data');
        return;
    }
    
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    
    switch (format) {
        case 'csv':
            exportCSV(startDate, endDate);
            break;
        case 'pdf':
            alert('PDF export available in production');
            break;
        case 'email':
            alert('Email report available in production');
            break;
    }
    
    document.getElementById('exportMenu').classList.remove('active');
}

// Export CSV
function exportCSV(startDate, endDate) {
    // Generate sample CSV data
    const headers = ['Campaign', 'Type', 'Location', 'Start Date', 'Status', 'Reach', 'Conversions', 'Budget', 'ROI'];
    const rows = campaignData.map(campaign => [
        campaign.title.replace('SANDBOX TEST - ', ''),
        campaign.event_type,
        campaign.location,
        new Date(campaign.start_date).toLocaleDateString(),
        campaign.status,
        Math.floor(Math.random() * 50000) + 10000,
        Math.floor(Math.random() * 500) + 50,
        campaign.budget || 0,
        Math.floor(Math.random() * 200) + 50 + '%'
    ]);
    
    const csv = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `marketing-analytics-${startDate}-to-${endDate}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showNotification('CSV exported successfully');
}

// View campaign details
function viewCampaignDetails(campaignId) {
    // In production, this would show detailed analytics
    alert(`Campaign details for ${campaignId} available in production`);
}

// Toggle chart options
function toggleChartOptions(chartName) {
    // In production, this would show chart configuration options
    alert(`Chart options for ${chartName} available in production`);
}

// Show notification
function showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--accent-green);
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

// Add animations
const style = document.createElement('style');
style.textContent = `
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
`;
document.head.appendChild(style);