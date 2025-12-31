// Standardized Service Catalog for Be Well
// This ensures consistent service names across all systems

const BeWellServiceCatalog = {
    // Primary Services
    services: {
        'chiropractic': {
            name: 'Chiropractic',
            key: 'chiropractic',
            practitioners: ['Dr. Jeff', 'Dr. Mark', 'Dr. Cam', 'Dr. Michael', 'Dr. Kat', 'Dr. Katie', 'Dr. Andrea', 'Dr. Vinny', 'Dr. Jon', 'Dr. Cait', 'Dr. Melanie'],
            locations: ['Birmingham', 'Berkley', 'UWM']
        },
        'massage': {
            name: 'Massage',
            key: 'massage',
            practitioners: ['Rebecca C', 'Sara', 'Randi', 'Alyssa', 'Emily', 'Destinee', 'Rachel B', 'Katie', 'Ali', 'Jessica', 'Brittani', 'Sarah', 'Erin'],
            locations: ['Birmingham', 'Berkley', 'UWM']
        },
        'stretch': {
            name: 'Stretch',
            key: 'stretch',
            practitioners: ['Rebecca C', 'Sara', 'Randi', 'Alyssa', 'Emily', 'Destinee', 'Rachel B', 'Katie', 'Ali', 'Jessica', 'Brittani', 'Sarah', 'Erin'],
            locations: ['Birmingham', 'Berkley', 'UWM']
        },
        'infrared-sauna': {
            name: 'Infrared Sauna',
            key: 'infrared_sauna',
            practitioners: ['Front Desk'],
            locations: ['Birmingham', 'Berkley', 'UWM']
        },
        'normatec': {
            name: 'Normatec',
            key: 'normatec',
            practitioners: ['Front Desk'],
            locations: ['Birmingham', 'Berkley', 'UWM']
        },
        'ionic-foot-bath': {
            name: 'Ionic Foot Bath',
            key: 'ionic_foot_bath',
            practitioners: ['Front Desk'],
            locations: ['Birmingham', 'Berkley', 'UWM']
        },
        'zerona': {
            name: 'Zerona',
            key: 'zerona',
            practitioners: ['Kelly', 'Alexis'],
            locations: ['Birmingham']
        },
        'dry-needling': {
            name: 'Dry Needling',
            key: 'dry_needling',
            practitioners: ['Dr. Jeff', 'Dr. Mark', 'Dr. Cam', 'Dr. Michael'],
            locations: ['Birmingham', 'Berkley', 'UWM']
        },
        'cupping': {
            name: 'Cupping',
            key: 'cupping',
            practitioners: ['Rebecca C', 'Sara', 'Randi', 'Alyssa'],
            locations: ['Birmingham', 'Berkley', 'UWM']
        },
        'nutrition': {
            name: 'Nutrition',
            key: 'nutrition',
            practitioners: ['Yvette'],
            locations: ['Birmingham', 'Berkley', 'UWM']
        },
        'reiki': {
            name: 'Reiki',
            key: 'reiki',
            practitioners: ['Rebecca C', 'Sarah'],
            locations: ['Birmingham', 'Berkley']
        },
        'colon-hydrotherapy': {
            name: 'Colon Hydrotherapy',
            key: 'colon_hydrotherapy',
            practitioners: ['Kelly', 'Alexis'],
            locations: ['Birmingham']
        },
        'blood-labs': {
            name: 'Blood Labs',
            key: 'blood_labs',
            practitioners: ['Marisa'],
            locations: ['Birmingham', 'Berkley', 'UWM']
        },
        'biosync': {
            name: 'BioSync Consultation',
            key: 'biosync',
            practitioners: ['Dr. Jeff', 'Dr. Mark'],
            locations: ['Birmingham', 'Berkley', 'UWM']
        },
        'total-transformation': {
            name: 'Total Transformation',
            key: 'total_transformation',
            practitioners: ['Dr. Jeff', 'Dr. Mark', 'Yvette'],
            locations: ['Birmingham', 'Berkley', 'UWM']
        }
    },
    
    // Standardize any service name
    standardizeServiceName(inputName) {
        if (!inputName) return '';
        
        const normalized = inputName.toLowerCase().trim();
        
        // Check exact matches first
        for (const [key, service] of Object.entries(this.services)) {
            if (normalized === key || normalized === service.key) {
                return service.name;
            }
        }
        
        // Check partial matches
        for (const [key, service] of Object.entries(this.services)) {
            if (normalized.includes(key) || service.name.toLowerCase().includes(normalized)) {
                return service.name;
            }
        }
        
        // Return original if no match found
        return inputName;
    },
    
    // Get practitioners for a service at a location
    getPractitioners(serviceName, location) {
        const normalized = this.standardizeServiceName(serviceName);
        const service = Object.values(this.services).find(s => s.name === normalized);
        
        if (!service) return [];
        
        // Filter by location if needed
        if (!service.locations.includes(location)) return [];
        
        return service.practitioners;
    },
    
    // Validate if a service is available at a location
    isServiceAvailable(serviceName, location) {
        const normalized = this.standardizeServiceName(serviceName);
        const service = Object.values(this.services).find(s => s.name === normalized);
        
        return service && service.locations.includes(location);
    }
};

// Make available globally
window.BeWellServiceCatalog = BeWellServiceCatalog;