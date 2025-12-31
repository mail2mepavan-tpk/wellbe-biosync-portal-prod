#!/usr/bin/env node

/**
 * Website Health Check Script for Be Well LifeStyle Centers
 * Monitors critical website functions and generates reports
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

class WebsiteHealthChecker {
    constructor() {
        this.baseUrl = 'https://bewelllifestylecenters.com';
        this.criticalPages = [
            '/',
            '/member-portal.html',
            '/patient-checkin.html', 
            '/staff-portal-clean.html',
            '/task-management-v2.html',
            '/inventory-management.html',
            '/front-desk-dashboard.html'
        ];
        this.results = {
            timestamp: new Date().toISOString(),
            overallStatus: 'UNKNOWN',
            checks: []
        };
    }

    async checkPage(path) {
        return new Promise((resolve) => {
            const startTime = Date.now();
            const url = `${this.baseUrl}${path}`;
            
            const req = https.get(url, (res) => {
                const endTime = Date.now();
                const responseTime = endTime - startTime;
                
                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => {
                    resolve({
                        path,
                        url,
                        status: res.statusCode,
                        responseTime,
                        size: Buffer.byteLength(data, 'utf8'),
                        success: res.statusCode >= 200 && res.statusCode < 400,
                        headers: res.headers
                    });
                });
            });
            
            req.on('error', (error) => {
                resolve({
                    path,
                    url,
                    status: 0,
                    responseTime: Date.now() - startTime,
                    success: false,
                    error: error.message
                });
            });
            
            req.setTimeout(10000, () => {
                req.destroy();
                resolve({
                    path,
                    url,
                    status: 0,
                    responseTime: 10000,
                    success: false,
                    error: 'Timeout'
                });
            });
        });
    }

    async checkSSL() {
        return new Promise((resolve) => {
            const options = {
                hostname: 'bewelllifestylecenters.com',
                port: 443,
                method: 'GET'
            };

            const req = https.request(options, (res) => {
                const cert = res.socket.getPeerCertificate();
                const validTo = new Date(cert.valid_to);
                const now = new Date();
                const daysUntilExpiry = Math.ceil((validTo - now) / (1000 * 60 * 60 * 24));

                resolve({
                    valid: cert.valid_to ? true : false,
                    issuer: cert.issuer?.CN || 'Unknown',
                    validFrom: cert.valid_from,
                    validTo: cert.valid_to,
                    daysUntilExpiry,
                    subject: cert.subject?.CN || 'Unknown'
                });
            });

            req.on('error', (error) => {
                resolve({
                    valid: false,
                    error: error.message
                });
            });

            req.end();
        });
    }

    async runHealthCheck() {
        console.log('🏥 Starting Be Well Website Health Check...\n');

        // Check all critical pages
        for (const page of this.criticalPages) {
            console.log(`Checking ${page}...`);
            const result = await this.checkPage(page);
            this.results.checks.push(result);
            
            const status = result.success ? '✅' : '❌';
            const time = result.responseTime || 0;
            console.log(`${status} ${page} - ${result.status} (${time}ms)`);
        }

        // Check SSL certificate
        console.log('\nChecking SSL certificate...');
        const sslResult = await this.checkSSL();
        this.results.ssl = sslResult;
        
        if (sslResult.valid) {
            console.log(`✅ SSL valid until ${sslResult.validTo} (${sslResult.daysUntilExpiry} days)`);
        } else {
            console.log(`❌ SSL check failed: ${sslResult.error}`);
        }

        // Calculate overall status
        const failedChecks = this.results.checks.filter(check => !check.success);
        const slowChecks = this.results.checks.filter(check => check.responseTime > 3000);
        
        if (failedChecks.length === 0) {
            this.results.overallStatus = slowChecks.length > 0 ? 'WARNING' : 'HEALTHY';
        } else {
            this.results.overallStatus = 'CRITICAL';
        }

        // Generate report
        this.generateReport();
        
        return this.results;
    }

    generateReport() {
        const report = `
# Website Health Report - ${new Date().toLocaleString()}

## 📊 Overall Status: ${this.results.overallStatus}

### 🌐 Page Status
${this.results.checks.map(check => 
    `- ${check.success ? '✅' : '❌'} ${check.path} - ${check.status} (${check.responseTime}ms)`
).join('\n')}

### 🔒 SSL Certificate
- Status: ${this.results.ssl.valid ? '✅ Valid' : '❌ Invalid'}
- Expires: ${this.results.ssl.validTo || 'Unknown'}
- Days until expiry: ${this.results.ssl.daysUntilExpiry || 'Unknown'}

### ⚡ Performance Summary
- Average response time: ${Math.round(this.results.checks.reduce((sum, check) => sum + (check.responseTime || 0), 0) / this.results.checks.length)}ms
- Slowest page: ${this.results.checks.reduce((slowest, check) => (check.responseTime || 0) > (slowest.responseTime || 0) ? check : slowest).path}
- Failed checks: ${this.results.checks.filter(check => !check.success).length}

### 🚨 Issues Found
${this.results.checks.filter(check => !check.success).map(check => 
    `- ❌ ${check.path}: ${check.error || `HTTP ${check.status}`}`
).join('\n') || 'None - All systems operational!'}

### 📈 Recommendations
${this.generateRecommendations()}

---
Generated by Be Well Health Check System
        `;

        // Save report
        const reportsDir = path.join(__dirname, '../reports');
        if (!fs.existsSync(reportsDir)) {
            fs.mkdirSync(reportsDir, { recursive: true });
        }
        
        const filename = `health-report-${new Date().toISOString().split('T')[0]}.md`;
        fs.writeFileSync(path.join(reportsDir, filename), report);
        
        console.log(`\n📋 Report saved to: reports/${filename}`);
    }

    generateRecommendations() {
        const recommendations = [];
        
        // Check response times
        const slowPages = this.results.checks.filter(check => (check.responseTime || 0) > 3000);
        if (slowPages.length > 0) {
            recommendations.push('⚡ Optimize slow loading pages: ' + slowPages.map(p => p.path).join(', '));
        }
        
        // Check SSL expiry
        if (this.results.ssl.daysUntilExpiry < 30) {
            recommendations.push('🔒 SSL certificate expires soon - plan renewal');
        }
        
        // Check failed requests
        const failedPages = this.results.checks.filter(check => !check.success);
        if (failedPages.length > 0) {
            recommendations.push('🚨 Fix critical page errors immediately');
        }
        
        if (recommendations.length === 0) {
            recommendations.push('🎉 All systems running optimally!');
        }
        
        return recommendations.join('\n');
    }
}

// Run the health check if called directly
if (require.main === module) {
    const checker = new WebsiteHealthChecker();
    checker.runHealthCheck().then(results => {
        console.log(`\n🏥 Health check complete! Overall status: ${results.overallStatus}`);
        process.exit(results.overallStatus === 'CRITICAL' ? 1 : 0);
    }).catch(error => {
        console.error('❌ Health check failed:', error);
        process.exit(1);
    });
}

module.exports = WebsiteHealthChecker;