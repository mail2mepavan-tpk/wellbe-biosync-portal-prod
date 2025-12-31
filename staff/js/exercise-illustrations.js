// Exercise illustration SVG components
const exerciseIllustrations = {
    // Cervical exercises
    'Neck Rotation': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="30" r="15" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 45 L50 70 L40 80 L50 70 L60 80" fill="none" stroke="#333" stroke-width="2"/>
        <path d="M35 30 Q50 25 65 30" fill="none" stroke="#333" stroke-width="2" stroke-dasharray="2,2">
            <animateTransform attributeName="transform" type="rotate" from="0 50 30" to="45 50 30" dur="2s" repeatCount="indefinite"/>
        </path>
        <circle cx="45" cy="30" r="2" fill="#333"/>
        <circle cx="55" cy="30" r="2" fill="#333"/>
    </svg>`,
    
    'Cervical Rotation': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="30" r="15" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 45 L50 70" stroke="#333" stroke-width="3"/>
        <path d="M35 30 A15 15 0 0 1 65 30" fill="none" stroke="#4CAF50" stroke-width="3" stroke-dasharray="5,5">
            <animateTransform attributeName="transform" type="rotate" from="-30 50 30" to="30 50 30" dur="3s" repeatCount="indefinite"/>
        </path>
    </svg>`,
    
    'Cervical Side Bend': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="30" r="15" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 45 L50 70" stroke="#333" stroke-width="3"/>
        <path d="M50 30 Q65 30 65 45" fill="none" stroke="#4CAF50" stroke-width="3" stroke-dasharray="5,5">
            <animate attributeName="d" values="M50 30 Q50 30 50 45;M50 30 Q65 30 65 45;M50 30 Q50 30 50 45" dur="3s" repeatCount="indefinite"/>
        </path>
    </svg>`,
    
    'Cervical Extension': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="30" r="15" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 45 L50 70" stroke="#333" stroke-width="3"/>
        <path d="M50 30 Q50 15 35 15" fill="none" stroke="#4CAF50" stroke-width="3" stroke-dasharray="5,5">
            <animate attributeName="d" values="M50 30 Q50 30 50 30;M50 30 Q50 15 35 15;M50 30 Q50 30 50 30" dur="3s" repeatCount="indefinite"/>
        </path>
    </svg>`,
    
    'Cervical Flexion': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="30" r="15" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 45 L50 70" stroke="#333" stroke-width="3"/>
        <path d="M50 30 Q50 45 65 45" fill="none" stroke="#4CAF50" stroke-width="3" stroke-dasharray="5,5">
            <animate attributeName="d" values="M50 30 Q50 30 50 30;M50 30 Q50 45 65 45;M50 30 Q50 30 50 30" dur="3s" repeatCount="indefinite"/>
        </path>
    </svg>`,
    
    'Upper Trap Stretch': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="25" r="12" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 37 L50 60 L35 75 L50 60 L65 75" fill="none" stroke="#333" stroke-width="2"/>
        <path d="M65 40 Q70 45 70 55" stroke="#4CAF50" stroke-width="3" fill="none"/>
        <circle cx="70" cy="55" r="3" fill="#4CAF50"/>
        <path d="M50 25 Q60 25 60 35" fill="none" stroke="#e74c3c" stroke-width="2" stroke-dasharray="3,3"/>
    </svg>`,
    
    'Neck Isometric - Seated': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="30" y="70" width="40" height="5" fill="#8B4513" rx="2"/>
        <circle cx="50" cy="30" r="15" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 45 L50 70" stroke="#333" stroke-width="3"/>
        <path d="M35 45 L35 70 M65 45 L65 70" stroke="#333" stroke-width="2"/>
        <path d="M25 30 L30 30" stroke="#e74c3c" stroke-width="4"/>
        <text x="15" y="35" font-size="8" fill="#e74c3c">Push</text>
    </svg>`,
    
    'Chin Tuck': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="30" r="15" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 45 L50 70" stroke="#333" stroke-width="3"/>
        <path d="M50 45 Q45 42 45 37" fill="none" stroke="#4CAF50" stroke-width="2" stroke-dasharray="3,3">
            <animate attributeName="d" values="M50 45 Q50 45 50 45;M50 45 Q45 42 45 37;M50 45 Q50 45 50 45" dur="2s" repeatCount="indefinite"/>
        </path>
        <circle cx="45" cy="30" r="2" fill="#333"/>
        <circle cx="55" cy="30" r="2" fill="#333"/>
    </svg>`,
    
    // Thoracic exercises
    'Thoracic Extension': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 70 Q50 60 80 70" fill="none" stroke="#333" stroke-width="3"/>
        <path d="M35 70 L35 40 Q50 35 65 40 L65 70" fill="none" stroke="#333" stroke-width="2"/>
        <circle cx="50" cy="25" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M35 50 Q50 40 65 50" fill="none" stroke="#2196F3" stroke-width="3" stroke-dasharray="5,5">
            <animate attributeName="d" values="M35 50 Q50 50 65 50;M35 50 Q50 40 65 50;M35 50 Q50 50 65 50" dur="3s" repeatCount="indefinite"/>
        </path>
    </svg>`,
    
    'Cat-Cow Stretch': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 60 Q30 50 40 60 Q50 70 60 60 Q70 50 80 60" fill="none" stroke="#333" stroke-width="3">
            <animate attributeName="d" values="M20 60 Q30 50 40 60 Q50 70 60 60 Q70 50 80 60;M20 60 Q30 70 40 60 Q50 50 60 60 Q70 70 80 60;M20 60 Q30 50 40 60 Q50 70 60 60 Q70 50 80 60" dur="4s" repeatCount="indefinite"/>
        </path>
        <circle cx="25" cy="50" r="8" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M15 65 L20 60 M25 65 L25 60 M35 65 L30 60 M80 65 L75 60" stroke="#333" stroke-width="2"/>
    </svg>`,
    
    'Chest Stretch - Doorway': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="20" y="10" width="5" height="80" fill="#8B4513"/>
        <rect x="75" y="10" width="5" height="80" fill="#8B4513"/>
        <circle cx="50" cy="30" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 40 L50 70" stroke="#333" stroke-width="3"/>
        <path d="M50 50 L25 45" stroke="#333" stroke-width="2"/>
        <path d="M50 50 L75 45" stroke="#333" stroke-width="2"/>
        <path d="M30 45 Q50 40 70 45" fill="none" stroke="#2196F3" stroke-width="2" stroke-dasharray="3,3"/>
    </svg>`,
    
    'Scapular Wall Slides': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="85" y="10" width="10" height="80" fill="#ddd"/>
        <circle cx="60" cy="30" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M60 40 L60 70" stroke="#333" stroke-width="3"/>
        <path d="M45 45 L75 45" stroke="#333" stroke-width="2"/>
        <rect x="40" y="40" width="10" height="15" fill="#2196F3" stroke="#333" stroke-width="1">
            <animate attributeName="y" values="40;30;40" dur="2s" repeatCount="indefinite"/>
        </rect>
        <rect x="70" y="40" width="10" height="15" fill="#2196F3" stroke="#333" stroke-width="1">
            <animate attributeName="y" values="40;30;40" dur="2s" repeatCount="indefinite"/>
        </rect>
    </svg>`,
    
    'Shoulder Blade Squeeze': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="25" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 35 L50 60" stroke="#333" stroke-width="3"/>
        <path d="M35 40 L65 40" stroke="#333" stroke-width="2"/>
        <ellipse cx="35" cy="45" rx="8" ry="12" fill="#2196F3" stroke="#333" stroke-width="2">
            <animate attributeName="cx" values="35;40;35" dur="2s" repeatCount="indefinite"/>
        </ellipse>
        <ellipse cx="65" cy="45" rx="8" ry="12" fill="#2196F3" stroke="#333" stroke-width="2">
            <animate attributeName="cx" values="65;60;65" dur="2s" repeatCount="indefinite"/>
        </ellipse>
    </svg>`,
    
    'Child\'s Pose': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="50" cy="60" rx="30" ry="20" fill="#e8f5e9" stroke="#333" stroke-width="2"/>
        <circle cx="30" cy="55" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M20 65 Q50 50 80 65" fill="none" stroke="#333" stroke-width="2"/>
        <path d="M20 70 L25 75 M75 70 L80 75" stroke="#333" stroke-width="2"/>
    </svg>`,
    
    // Lumbar exercises
    'Pelvic Tilts': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 70 L80 70" stroke="#333" stroke-width="2"/>
        <ellipse cx="50" cy="50" rx="25" ry="15" fill="#ffd4a3" stroke="#333" stroke-width="2">
            <animateTransform attributeName="transform" type="rotate" from="0 50 50" to="10 50 50" dur="2s" repeatCount="indefinite"/>
        </ellipse>
        <path d="M30 50 L40 45 M60 45 L70 50" stroke="#333" stroke-width="2"/>
        <path d="M50 35 Q50 50 50 65" fill="none" stroke="#FF9800" stroke-width="3" stroke-dasharray="5,5"/>
    </svg>`,
    
    'Dead Bug': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M10 80 L90 80" stroke="#333" stroke-width="2"/>
        <ellipse cx="50" cy="60" rx="20" ry="15" fill="#ffd4a3" stroke="#333" stroke-width="2"/>
        <circle cx="50" cy="40" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M35 55 L20 40" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M35 55 L20 40;M35 55 L25 60;M35 55 L20 40" dur="3s" repeatCount="indefinite"/>
        </path>
        <path d="M65 55 L80 40" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M65 55 L80 40;M65 55 L75 60;M65 55 L80 40" dur="3s" repeatCount="indefinite"/>
        </path>
        <path d="M40 70 L30 85" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M40 70 L30 85;M40 70 L35 75;M40 70 L30 85" dur="3s" repeatCount="indefinite"/>
        </path>
        <path d="M60 70 L70 85" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M60 70 L70 85;M60 70 L65 75;M60 70 L70 85" dur="3s" repeatCount="indefinite"/>
        </path>
    </svg>`,
    
    'Bird Dog': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 70 L80 70" stroke="#333" stroke-width="2"/>
        <ellipse cx="50" cy="55" rx="20" ry="12" fill="#ffd4a3" stroke="#333" stroke-width="2"/>
        <circle cx="35" cy="45" r="8" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M30 65 L25 75 M40 65 L35 75" stroke="#333" stroke-width="2"/>
        <path d="M60 55 L75 50" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M60 55 L60 55;M60 55 L75 50;M60 55 L60 55" dur="3s" repeatCount="indefinite"/>
        </path>
        <path d="M40 55 L25 60" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M40 55 L40 55;M40 55 L25 60;M40 55 L40 55" dur="3s" repeatCount="indefinite"/>
        </path>
    </svg>`,
    
    'Lower Back Stretch': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 70 L80 70" stroke="#333" stroke-width="2"/>
        <circle cx="50" cy="35" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 45 Q40 55 40 65 L60 65 Q60 55 50 45" fill="#ffd4a3" stroke="#333" stroke-width="2"/>
        <path d="M40 65 L35 50 L30 45" stroke="#333" stroke-width="2"/>
        <path d="M60 65 L65 50 L70 45" stroke="#333" stroke-width="2"/>
        <path d="M45 55 Q50 60 55 55" fill="none" stroke="#FF9800" stroke-width="2" stroke-dasharray="3,3"/>
    </svg>`,
    
    'Plank Hold': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M10 75 L90 75" stroke="#333" stroke-width="2"/>
        <path d="M25 60 L75 60" stroke="#333" stroke-width="8" fill="none"/>
        <circle cx="25" cy="50" r="8" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M20 65 L15 75 M30 65 L25 75" stroke="#333" stroke-width="2"/>
        <path d="M70 65 L65 75 M75 65 L80 75" stroke="#333" stroke-width="2"/>
        <text x="45" y="55" font-size="8" fill="#FF9800">HOLD</text>
    </svg>`,
    
    'Side Plank': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 80 L80 80" stroke="#333" stroke-width="2"/>
        <path d="M40 70 L40 40" stroke="#333" stroke-width="6"/>
        <circle cx="40" cy="30" r="8" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M40 45 L50 35" stroke="#333" stroke-width="2"/>
        <path d="M35 75 L30 80 M45 75 L50 80" stroke="#333" stroke-width="2"/>
        <path d="M40 50 Q45 45 50 50" fill="none" stroke="#FF9800" stroke-width="2" stroke-dasharray="3,3"/>
    </svg>`,
    
    // Shoulder exercises
    'Shoulder External Rotation with Band': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="30" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 40 L50 60" stroke="#333" stroke-width="3"/>
        <path d="M50 50 L35 50" stroke="#333" stroke-width="2"/>
        <rect x="20" y="48" width="15" height="4" fill="#9C27B0" rx="2"/>
        <path d="M35 50 Q35 45 40 45" fill="none" stroke="#9C27B0" stroke-width="3" stroke-dasharray="3,3">
            <animate attributeName="d" values="M35 50 Q35 50 35 50;M35 50 Q35 45 40 45;M35 50 Q35 50 35 50" dur="2s" repeatCount="indefinite"/>
        </path>
    </svg>`,
    
    'Wall Push-Up': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="80" y="10" width="15" height="80" fill="#ddd"/>
        <circle cx="50" cy="30" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 40 L50 70" stroke="#333" stroke-width="3"/>
        <path d="M50 50 L70 40 M50 50 L70 60" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M50 50 L70 40 M50 50 L70 60;M50 50 L75 42 M50 50 L75 58;M50 50 L70 40 M50 50 L70 60" dur="2s" repeatCount="indefinite"/>
        </path>
        <circle cx="70" cy="40" r="3" fill="#9C27B0"/>
        <circle cx="70" cy="60" r="3" fill="#9C27B0"/>
    </svg>`,
    
    'Shoulder Rolls': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="30" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 40 L50 60" stroke="#333" stroke-width="3"/>
        <circle cx="35" cy="45" r="8" fill="#9C27B0" stroke="#333" stroke-width="2">
            <animateTransform attributeName="transform" type="rotate" from="0 35 45" to="360 35 45" dur="3s" repeatCount="indefinite"/>
        </circle>
        <circle cx="65" cy="45" r="8" fill="#9C27B0" stroke="#333" stroke-width="2">
            <animateTransform attributeName="transform" type="rotate" from="0 65 45" to="360 65 45" dur="3s" repeatCount="indefinite"/>
        </circle>
    </svg>`,
    
    // Hip exercises
    'Piriformis Stretch - Modified': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 75 L80 75" stroke="#333" stroke-width="2"/>
        <ellipse cx="50" cy="55" rx="20" ry="15" fill="#ffd4a3" stroke="#333" stroke-width="2"/>
        <circle cx="50" cy="35" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M40 65 L35 80" stroke="#333" stroke-width="2"/>
        <path d="M60 65 L55 75 Q45 70 40 75" stroke="#333" stroke-width="2"/>
        <circle cx="40" cy="75" r="3" fill="#F44336"/>
        <path d="M45 60 Q50 55 55 60" fill="none" stroke="#F44336" stroke-width="2" stroke-dasharray="3,3"/>
    </svg>`,
    
    'Glute Bridge': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M10 75 L90 75" stroke="#333" stroke-width="2"/>
        <path d="M30 75 Q50 50 70 75" fill="none" stroke="#333" stroke-width="3">
            <animate attributeName="d" values="M30 75 Q50 75 70 75;M30 75 Q50 50 70 75;M30 75 Q50 75 70 75" dur="3s" repeatCount="indefinite"/>
        </path>
        <circle cx="50" cy="62" r="8" fill="#fdbcb4" stroke="#333" stroke-width="2">
            <animate attributeName="cy" values="75;62;75" dur="3s" repeatCount="indefinite"/>
        </circle>
        <path d="M35 75 L30 70 M65 75 L70 70" stroke="#333" stroke-width="2"/>
    </svg>`,
    
    'Clamshells': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M30 50 Q50 40 60 50 Q50 60 30 50" fill="#F44336" stroke="#333" stroke-width="2"/>
        <path d="M30 60 Q50 50 60 60" fill="none" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M30 60 Q50 60 60 60;M30 60 Q50 50 60 60;M30 60 Q50 60 60 60" dur="2s" repeatCount="indefinite"/>
        </path>
        <circle cx="25" cy="55" r="8" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
    </svg>`,
    
    'Lunges': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M10 80 L90 80" stroke="#333" stroke-width="2"/>
        <circle cx="50" cy="25" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 35 L50 50" stroke="#333" stroke-width="3"/>
        <path d="M50 50 L40 60 L35 80" stroke="#333" stroke-width="2"/>
        <path d="M50 50 L60 60 L65 80" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M50 50 L60 60 L65 80;M50 50 L70 55 L80 80;M50 50 L60 60 L65 80" dur="3s" repeatCount="indefinite"/>
        </path>
        <circle cx="35" cy="80" r="3" fill="#F44336"/>
        <circle cx="65" cy="80" r="3" fill="#F44336">
            <animate attributeName="cx" values="65;80;65" dur="3s" repeatCount="indefinite"/>
        </circle>
    </svg>`,
    
    'Squat - Supported with Chair/TRX/Walker': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="70" y="30" width="20" height="40" fill="#8B4513" stroke="#333" stroke-width="2"/>
        <path d="M10 80 L90 80" stroke="#333" stroke-width="2"/>
        <circle cx="45" cy="25" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M45 35 L45 50" stroke="#333" stroke-width="3"/>
        <path d="M45 50 L35 60 L30 80" stroke="#333" stroke-width="2"/>
        <path d="M45 50 L55 60 L50 80" stroke="#333" stroke-width="2"/>
        <path d="M45 45 L70 40" stroke="#333" stroke-width="2"/>
        <circle cx="70" cy="40" r="3" fill="#F44336"/>
        <animateTransform attributeName="transform" type="translate" values="0,0;0,10;0,0" dur="2s" repeatCount="indefinite"/>
    </svg>`,
    
    // Balance exercises
    'Single Leg Stand': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 80 L80 80" stroke="#333" stroke-width="2"/>
        <circle cx="50" cy="25" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 35 L50 60" stroke="#333" stroke-width="3"/>
        <path d="M50 60 L45 80" stroke="#333" stroke-width="2"/>
        <path d="M50 50 L60 55" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M50 50 L60 55;M50 50 L55 45;M50 50 L60 55" dur="2s" repeatCount="indefinite"/>
        </path>
        <circle cx="45" cy="80" r="3" fill="#607D8B"/>
        <text x="65" y="55" font-size="8" fill="#607D8B">Balance</text>
    </svg>`,
    
    // Additional exercises
    'Hamstring Stretch - Supine': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M10 70 L90 70" stroke="#333" stroke-width="2"/>
        <ellipse cx="50" cy="60" rx="20" ry="10" fill="#ffd4a3" stroke="#333" stroke-width="2"/>
        <circle cx="50" cy="45" r="8" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M45 65 L40 70 M55 65 L60 70" stroke="#333" stroke-width="2"/>
        <path d="M50 60 L50 30" stroke="#333" stroke-width="2"/>
        <circle cx="50" cy="25" r="3" fill="#F44336"/>
        <path d="M45 30 L55 30" stroke="#F44336" stroke-width="2"/>
    </svg>`,
    
    'Hip Flexor Stretch with Band and Pelvic Tilt': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 80 L80 80" stroke="#333" stroke-width="2"/>
        <circle cx="50" cy="30" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 40 L50 60" stroke="#333" stroke-width="3"/>
        <path d="M50 60 L40 80" stroke="#333" stroke-width="2"/>
        <path d="M50 60 L65 75 L70 80" stroke="#333" stroke-width="2"/>
        <rect x="70" y="50" width="20" height="3" fill="#F44336" rx="1"/>
        <path d="M70 51.5 L50 55" stroke="#F44336" stroke-width="2"/>
    </svg>`,
    
    'Standing Pelvic Tilts': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M30 80 L70 80" stroke="#333" stroke-width="2"/>
        <circle cx="50" cy="25" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 35 L50 55" stroke="#333" stroke-width="3"/>
        <ellipse cx="50" cy="55" rx="15" ry="10" fill="#ffd4a3" stroke="#333" stroke-width="2">
            <animateTransform attributeName="transform" type="rotate" from="-5 50 55" to="5 50 55" dur="2s" repeatCount="indefinite"/>
        </ellipse>
        <path d="M45 65 L40 80 M55 65 L60 80" stroke="#333" stroke-width="2"/>
    </svg>`,
    
    'Wall Stretch': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="75" y="10" width="20" height="80" fill="#ddd"/>
        <circle cx="45" cy="30" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M45 40 L45 60" stroke="#333" stroke-width="3"/>
        <path d="M45 45 L70 35" stroke="#333" stroke-width="2"/>
        <circle cx="70" cy="35" r="3" fill="#e1bee7"/>
        <path d="M45 60 L35 80 M45 60 L55 80" stroke="#333" stroke-width="2"/>
    </svg>`,
    
    'Foam Roll IT Band': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="50" cy="70" rx="40" ry="8" fill="#666" stroke="#333" stroke-width="2"/>
        <path d="M35 50 L65 50 L70 65 L30 65 Z" fill="#ffd4a3" stroke="#333" stroke-width="2"/>
        <circle cx="50" cy="35" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M30 65 Q50 60 70 65" stroke="#607D8B" stroke-width="3" stroke-dasharray="5,5"/>
    </svg>`,
    
    'Supermans': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M10 70 L90 70" stroke="#333" stroke-width="2"/>
        <ellipse cx="50" cy="65" rx="20" ry="8" fill="#ffd4a3" stroke="#333" stroke-width="2"/>
        <circle cx="40" cy="60" r="8" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M30 65 L15 55" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M30 65 L30 65;M30 65 L15 55;M30 65 L30 65" dur="3s" repeatCount="indefinite"/>
        </path>
        <path d="M60 65 L75 55" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M60 65 L60 65;M60 65 L75 55;M60 65 L60 65" dur="3s" repeatCount="indefinite"/>
        </path>
    </svg>`,
    
    'Bridges with March': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M10 75 L90 75" stroke="#333" stroke-width="2"/>
        <path d="M30 75 Q50 50 70 75" fill="none" stroke="#333" stroke-width="3"/>
        <circle cx="50" cy="55" r="8" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M40 65 L35 75" stroke="#333" stroke-width="2"/>
        <path d="M60 65 L65 75" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M60 65 L65 75;M60 65 L65 55;M60 65 L65 75" dur="2s" repeatCount="indefinite"/>
        </path>
    </svg>`,
    
    'IT Band Stretch': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M30 80 L70 80" stroke="#333" stroke-width="2"/>
        <circle cx="50" cy="25" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 35 L50 55" stroke="#333" stroke-width="3"/>
        <path d="M50 55 L40 70 L35 80" stroke="#333" stroke-width="2"/>
        <path d="M50 55 L55 70 L65 80" stroke="#333" stroke-width="2"/>
        <path d="M40 60 Q35 65 30 65" stroke="#F44336" stroke-width="3" stroke-dasharray="4,4"/>
    </svg>`,
    
    'Hip Abduction with Band': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M30 80 L70 80" stroke="#333" stroke-width="2"/>
        <circle cx="50" cy="25" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 35 L50 55" stroke="#333" stroke-width="3"/>
        <path d="M50 55 L45 75 L40 80" stroke="#333" stroke-width="2"/>
        <path d="M50 55 L55 75 L60 80" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M50 55 L55 75 L60 80;M50 55 L65 70 L70 80;M50 55 L55 75 L60 80" dur="2s" repeatCount="indefinite"/>
        </path>
        <ellipse cx="55" cy="70" rx="15" ry="3" fill="#F44336" opacity="0.5"/>
    </svg>`,
    
    'Heel Raises': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <path d="M30 80 L70 80" stroke="#333" stroke-width="2"/>
        <circle cx="50" cy="25" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 35 L50 60" stroke="#333" stroke-width="3"/>
        <path d="M45 60 L40 80 M55 60 L60 80" stroke="#333" stroke-width="2"/>
        <circle cx="40" cy="80" r="4" fill="#F44336">
            <animate attributeName="cy" values="80;75;80" dur="1.5s" repeatCount="indefinite"/>
        </circle>
        <circle cx="60" cy="80" r="4" fill="#F44336">
            <animate attributeName="cy" values="80;75;80" dur="1.5s" repeatCount="indefinite"/>
        </circle>
    </svg>`,
    
    'Wall Sit': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="75" y="10" width="20" height="80" fill="#ddd"/>
        <circle cx="50" cy="35" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 45 L50 55 L45 55 L45 75 L40 75" stroke="#333" stroke-width="3" fill="none"/>
        <path d="M50 55 L55 55 L55 75 L60 75" stroke="#333" stroke-width="3" fill="none"/>
        <path d="M45 55 L55 55" stroke="#333" stroke-width="3"/>
        <text x="25" y="65" font-size="8" fill="#F44336">90°</text>
    </svg>`,
    
    'Quad Stretch Standing': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="15" y="20" width="5" height="60" fill="#8B4513"/>
        <circle cx="45" cy="25" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M45 35 L45 55" stroke="#333" stroke-width="3"/>
        <path d="M45 55 L40 75" stroke="#333" stroke-width="2"/>
        <path d="M45 55 L50 70 Q45 75 40 70" stroke="#333" stroke-width="2"/>
        <path d="M45 40 L20 35" stroke="#333" stroke-width="2"/>
        <circle cx="20" cy="35" r="3" fill="#F44336"/>
    </svg>`,
    
    'Hip Circles': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="25" r="10" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 35 L50 55" stroke="#333" stroke-width="3"/>
        <ellipse cx="50" cy="55" rx="15" ry="10" fill="#ffd4a3" stroke="#333" stroke-width="2">
            <animateTransform attributeName="transform" type="rotate" from="0 50 55" to="360 50 55" dur="3s" repeatCount="indefinite"/>
        </ellipse>
        <path d="M45 65 L40 80 M55 65 L60 80" stroke="#333" stroke-width="2"/>
    </svg>`,
    
    // Default fallback
    'default': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <circle cx="50" cy="30" r="15" fill="#fdbcb4" stroke="#333" stroke-width="2"/>
        <path d="M50 45 L50 70 L40 85 L50 70 L60 85" fill="none" stroke="#333" stroke-width="2"/>
        <path d="M50 55 L30 45 M50 55 L70 45" stroke="#333" stroke-width="2"/>
        <text x="50" y="95" text-anchor="middle" font-size="10" fill="#666">Exercise</text>
    </svg>`
};

// Function to get exercise illustration
function getExerciseIllustration(exerciseName) {
    return exerciseIllustrations[exerciseName] || exerciseIllustrations['default'];
}