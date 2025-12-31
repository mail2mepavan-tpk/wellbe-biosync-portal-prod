// Data Validation Helper
// Ensures consistent data formats across all systems

const DataValidation = {
    // Format phone number to 10 digits only
    formatPhone(phone) {
        if (!phone) return '';
        return phone.replace(/\D/g, '').slice(0, 10);
    },
    
    // Validate phone number
    isValidPhone(phone) {
        const cleaned = this.formatPhone(phone);
        return cleaned.length === 10;
    },
    
    // Format date to YYYY-MM-DD
    formatDate(date) {
        if (!date) return new Date().toLocaleDateString('en-CA');
        if (typeof date === 'string') {
            return new Date(date).toLocaleDateString('en-CA');
        }
        return date.toLocaleDateString('en-CA');
    },
    
    // Format time to HH:MM AM/PM
    formatTime(time) {
        if (!time) return new Date().toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit', 
            hour12: true 
        });
        
        // If already formatted, return as is
        if (time.includes('AM') || time.includes('PM')) {
            return time;
        }
        
        // Convert 24hr to 12hr format
        const [hours, minutes] = time.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const hour12 = hour % 12 || 12;
        return `${hour12}:${minutes} ${ampm}`;
    },
    
    // Validate location
    isValidLocation(location) {
        const validLocations = ['Birmingham', 'Berkley', 'UWM'];
        return validLocations.includes(location);
    },
    
    // Standardize location
    standardizeLocation(location) {
        if (!location) return 'Birmingham';
        
        const normalized = location.trim();
        
        // Handle common variations
        if (normalized.toLowerCase().includes('birm')) return 'Birmingham';
        if (normalized.toLowerCase().includes('berk')) return 'Berkley';
        if (normalized.toUpperCase() === 'UWM') return 'UWM';
        
        // Default to Birmingham if unknown
        return this.isValidLocation(normalized) ? normalized : 'Birmingham';
    },
    
    // Validate email
    isValidEmail(email) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    },
    
    // Clean and validate money amount
    formatMoney(amount) {
        if (!amount) return '0.00';
        
        // Remove $ and commas
        const cleaned = amount.toString().replace(/[$,]/g, '');
        const number = parseFloat(cleaned);
        
        if (isNaN(number)) return '0.00';
        
        return number.toFixed(2);
    },
    
    // Validate required fields for check-in
    validateCheckin(checkin) {
        const errors = [];
        
        if (!checkin.name || checkin.name.trim() === '') {
            errors.push('Patient name is required');
        }
        
        if (!this.isValidPhone(checkin.phone)) {
            errors.push('Valid phone number is required (10 digits)');
        }
        
        if (!this.isValidLocation(checkin.location)) {
            errors.push('Valid location is required');
        }
        
        if (!checkin.reason && (!checkin.services || checkin.services.length === 0)) {
            errors.push('At least one service is required');
        }
        
        return {
            isValid: errors.length === 0,
            errors: errors
        };
    },
    
    // Standardize check-in data
    standardizeCheckin(checkin) {
        return {
            ...checkin,
            phone: this.formatPhone(checkin.phone),
            date_in: this.formatDate(checkin.date_in || checkin.dateIn),
            time_in: this.formatTime(checkin.time_in || checkin.timeIn),
            location: this.standardizeLocation(checkin.location),
            services: checkin.services || [checkin.reason, checkin.sub_reason].filter(Boolean),
            master_patient_id: checkin.master_patient_id || null
        };
    }
};

// Make available globally
window.DataValidation = DataValidation;