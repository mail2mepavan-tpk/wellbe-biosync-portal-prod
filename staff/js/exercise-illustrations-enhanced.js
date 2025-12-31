// Enhanced exercise illustration SVG components with more detail
const exerciseIllustrations = {
    // Cervical exercises
    'Neck Rotation': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Head and neck -->
        <ellipse cx="50" cy="30" rx="12" ry="15" fill="#fdbcb4" stroke="#333" stroke-width="1.5"/>
        <path d="M50 45 L50 55 Q48 58 45 60 L40 65 L38 75" stroke="#333" stroke-width="2" fill="none"/>
        <path d="M50 55 Q52 58 55 60 L60 65 L62 75" stroke="#333" stroke-width="2" fill="none"/>
        <!-- Neck muscles -->
        <path d="M44 40 Q42 45 42 50" stroke="#e74c3c" stroke-width="1.5" opacity="0.6"/>
        <path d="M56 40 Q58 45 58 50" stroke="#e74c3c" stroke-width="1.5" opacity="0.6"/>
        <!-- Face features -->
        <circle cx="45" cy="28" r="1.5" fill="#333"/>
        <circle cx="55" cy="28" r="1.5" fill="#333"/>
        <path d="M45 35 Q50 37 55 35" stroke="#333" stroke-width="1" fill="none"/>
        <!-- Rotation arrow -->
        <path d="M25 30 A20 20 0 0 1 75 30" fill="none" stroke="#4CAF50" stroke-width="2" stroke-dasharray="3,2" opacity="0.8">
            <animateTransform attributeName="transform" type="rotate" from="0 50 30" to="45 50 30" dur="2s" repeatCount="indefinite" begin="0s"/>
            <animateTransform attributeName="transform" type="rotate" from="45 50 30" to="-45 50 30" dur="2s" repeatCount="indefinite" begin="2s"/>
            <animateTransform attributeName="transform" type="rotate" from="-45 50 30" to="0 50 30" dur="2s" repeatCount="indefinite" begin="4s"/>
        </path>
        <text x="50" y="90" text-anchor="middle" font-size="8" fill="#666">Look left and right slowly</text>
    </svg>`,
    
    'Cervical Side Bend': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Torso -->
        <path d="M35 70 Q50 65 65 70 L65 85 L35 85 Z" fill="#e8f5e9" stroke="#333" stroke-width="1.5"/>
        <!-- Neck and head in neutral -->
        <g opacity="0.3">
            <path d="M50 55 L50 40" stroke="#333" stroke-width="2"/>
            <ellipse cx="50" cy="30" rx="12" ry="15" fill="#fdbcb4" stroke="#333" stroke-width="1.5"/>
        </g>
        <!-- Neck and head bent to side -->
        <g>
            <path d="M50 55 Q45 48 42 40" stroke="#333" stroke-width="2" fill="none">
                <animate attributeName="d" values="M50 55 L50 40;M50 55 Q45 48 42 40;M50 55 L50 40" dur="3s" repeatCount="indefinite"/>
            </path>
            <ellipse cx="50" cy="30" rx="12" ry="15" fill="#fdbcb4" stroke="#333" stroke-width="1.5">
                <animateTransform attributeName="transform" type="rotate" from="0 50 40" to="-20 50 40" dur="3s" repeatCount="indefinite"/>
            </ellipse>
            <!-- Face -->
            <circle cx="45" cy="28" r="1.5" fill="#333"/>
            <circle cx="55" cy="28" r="1.5" fill="#333"/>
            <path d="M45 35 Q50 36 55 35" stroke="#333" stroke-width="1" fill="none"/>
        </g>
        <!-- Stretch indicator -->
        <path d="M62 35 Q65 40 65 45" stroke="#4CAF50" stroke-width="2" stroke-dasharray="2,2" opacity="0.8">
            <animate attributeName="opacity" values="0;0.8;0" dur="3s" repeatCount="indefinite"/>
        </path>
        <text x="50" y="95" text-anchor="middle" font-size="8" fill="#666">Ear toward shoulder</text>
    </svg>`,
    
    'Upper Trap Stretch': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Chair -->
        <rect x="25" y="65" width="50" height="3" fill="#8B4513"/>
        <path d="M30 65 L30 80 M70 65 L70 80" stroke="#8B4513" stroke-width="2"/>
        <!-- Body -->
        <path d="M40 60 Q50 58 60 60 L60 70 L40 70 Z" fill="#e8f5e9" stroke="#333" stroke-width="1.5"/>
        <!-- Arm pulling head -->
        <path d="M40 55 Q30 45 35 35" stroke="#333" stroke-width="2" fill="none"/>
        <circle cx="35" cy="33" r="3" fill="#fdbcb4" stroke="#333" stroke-width="1"/>
        <!-- Head tilted -->
        <ellipse cx="50" cy="35" rx="12" ry="15" fill="#fdbcb4" stroke="#333" stroke-width="1.5" transform="rotate(-25 50 35)"/>
        <!-- Neck stretch line -->
        <path d="M55 45 Q58 50 60 55" stroke="#e74c3c" stroke-width="2" stroke-dasharray="2,2" opacity="0.7"/>
        <!-- Face -->
        <circle cx="47" cy="33" r="1.5" fill="#333"/>
        <circle cx="55" cy="35" r="1.5" fill="#333"/>
        <!-- Arrow showing stretch -->
        <path d="M65 25 L70 20" stroke="#4CAF50" stroke-width="2" marker-end="url(#arrowhead)"/>
        <defs>
            <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                <polygon points="0 0, 10 3.5, 0 7" fill="#4CAF50"/>
            </marker>
        </defs>
        <text x="50" y="90" text-anchor="middle" font-size="8" fill="#666">Gently pull head to side</text>
    </svg>`,
    
    // Thoracic exercises
    'Cat-Cow Stretch': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Floor line -->
        <line x1="10" y1="75" x2="90" y2="75" stroke="#333" stroke-width="1"/>
        <!-- Cat position (arched back) -->
        <g opacity="0.5">
            <path d="M25 65 Q30 60 35 65 L35 75 M65 65 Q70 60 75 65 L75 75" stroke="#333" stroke-width="2" fill="none"/>
            <path d="M35 65 Q50 45 65 65" stroke="#333" stroke-width="3" fill="none"/>
            <circle cx="25" cy="55" r="8" fill="#fdbcb4" stroke="#333" stroke-width="1.5"/>
        </g>
        <!-- Cow position (sagged back) -->
        <g>
            <path d="M25 55 L25 75 M75 55 L75 75" stroke="#333" stroke-width="2" fill="none">
                <animate attributeName="d" values="M25 65 L25 75 M75 65 L75 75;M25 55 L25 75 M75 55 L75 75;M25 65 L25 75 M75 65 L75 75" dur="3s" repeatCount="indefinite"/>
            </path>
            <path d="M25 55 Q50 70 75 55" stroke="#333" stroke-width="3" fill="none">
                <animate attributeName="d" values="M25 65 Q50 45 75 65;M25 55 Q50 70 75 55;M25 65 Q50 45 75 65" dur="3s" repeatCount="indefinite"/>
            </path>
            <circle cx="25" cy="45" r="8" fill="#fdbcb4" stroke="#333" stroke-width="1.5">
                <animate attributeName="cy" values="55;45;55" dur="3s" repeatCount="indefinite"/>
            </circle>
        </g>
        <!-- Movement arrows -->
        <path d="M50 40 L50 30" stroke="#2196F3" stroke-width="2" opacity="0.6" marker-end="url(#arrow-up)">
            <animate attributeName="opacity" values="0;0.6;0" dur="3s" repeatCount="indefinite"/>
        </path>
        <path d="M50 70 L50 80" stroke="#2196F3" stroke-width="2" opacity="0.6" marker-end="url(#arrow-down)">
            <animate attributeName="opacity" values="0;0.6;0" dur="3s" repeatCount="indefinite" begin="1.5s"/>
        </path>
        <text x="50" y="90" text-anchor="middle" font-size="8" fill="#666">Arch and round spine</text>
    </svg>`,
    
    'Thoracic Extension': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Foam roller -->
        <ellipse cx="50" cy="65" rx="35" ry="8" fill="#666" stroke="#333" stroke-width="1.5"/>
        <!-- Body -->
        <path d="M25 60 Q50 55 75 60" stroke="#333" stroke-width="3" fill="none"/>
        <path d="M25 60 L20 50 M75 60 L80 50" stroke="#333" stroke-width="2"/>
        <!-- Head and neck -->
        <circle cx="50" cy="40" r="10" fill="#fdbcb4" stroke="#333" stroke-width="1.5"/>
        <path d="M50 50 Q50 55 50 60" stroke="#333" stroke-width="2"/>
        <!-- Arms behind head -->
        <path d="M40 40 Q35 35 40 30 Q50 25 60 30 Q65 35 60 40" stroke="#333" stroke-width="2" fill="none"/>
        <circle cx="40" cy="30" r="3" fill="#fdbcb4"/>
        <circle cx="60" cy="30" r="3" fill="#fdbcb4"/>
        <!-- Extension arrow -->
        <path d="M50 55 Q45 50 40 50" stroke="#2196F3" stroke-width="2" stroke-dasharray="3,2" opacity="0.7">
            <animate attributeName="d" values="M50 55 Q50 55 50 55;M50 55 Q45 50 40 50;M50 55 Q50 55 50 55" dur="3s" repeatCount="indefinite"/>
        </path>
        <text x="50" y="85" text-anchor="middle" font-size="8" fill="#666">Extend back over roller</text>
    </svg>`,
    
    // Lumbar exercises
    'Dead Bug': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Floor -->
        <line x1="10" y1="75" x2="90" y2="75" stroke="#333" stroke-width="1"/>
        <!-- Body -->
        <ellipse cx="50" cy="65" rx="18" ry="12" fill="#e8f5e9" stroke="#333" stroke-width="1.5"/>
        <!-- Head -->
        <circle cx="30" cy="60" r="8" fill="#fdbcb4" stroke="#333" stroke-width="1.5"/>
        <!-- Static arm and leg -->
        <path d="M35 55 L25 45" stroke="#333" stroke-width="2"/>
        <circle cx="25" cy="45" r="2.5" fill="#fdbcb4"/>
        <path d="M45 70 L40 80" stroke="#333" stroke-width="2"/>
        <!-- Moving arm -->
        <path d="M65 60 L75 50" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M65 60 L75 50;M65 60 L75 70;M65 60 L75 50" dur="3s" repeatCount="indefinite"/>
        </path>
        <circle cx="75" cy="50" r="2.5" fill="#fdbcb4">
            <animate attributeName="cy" values="50;70;50" dur="3s" repeatCount="indefinite"/>
        </circle>
        <!-- Moving leg -->
        <path d="M55 70 L60 85" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M55 70 L60 85;M55 70 L60 55;M55 70 L60 85" dur="3s" repeatCount="indefinite"/>
        </path>
        <!-- Core engagement indicator -->
        <ellipse cx="50" cy="65" rx="10" ry="6" fill="none" stroke="#FF9800" stroke-width="1.5" stroke-dasharray="2,2" opacity="0.6"/>
        <text x="50" y="90" text-anchor="middle" font-size="8" fill="#666">Opposite arm and leg</text>
    </svg>`,
    
    'Bird Dog': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Floor -->
        <line x1="10" y1="75" x2="90" y2="75" stroke="#333" stroke-width="1"/>
        <!-- Body in table top -->
        <path d="M30 55 L60 55 L60 65 L30 65 Z" fill="#e8f5e9" stroke="#333" stroke-width="1.5"/>
        <!-- Head -->
        <circle cx="25" cy="50" r="8" fill="#fdbcb4" stroke="#333" stroke-width="1.5"/>
        <!-- Static arm and leg -->
        <path d="M30 65 L25 75" stroke="#333" stroke-width="2"/>
        <path d="M50 65 L45 75" stroke="#333" stroke-width="2"/>
        <!-- Extended arm -->
        <path d="M25 50 L10 45" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M25 50 L25 50;M25 50 L10 45;M25 50 L25 50" dur="3s" repeatCount="indefinite"/>
        </path>
        <circle cx="10" cy="45" r="2.5" fill="#fdbcb4">
            <animate attributeName="cx" values="25;10;25" dur="3s" repeatCount="indefinite"/>
            <animate attributeName="cy" values="50;45;50" dur="3s" repeatCount="indefinite"/>
        </circle>
        <!-- Extended leg -->
        <path d="M60 60 L75 65" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M60 60 L60 60;M60 60 L75 65;M60 60 L60 60" dur="3s" repeatCount="indefinite"/>
        </path>
        <!-- Balance line -->
        <path d="M10 45 L75 65" stroke="#FF9800" stroke-width="1" stroke-dasharray="3,2" opacity="0.5">
            <animate attributeName="opacity" values="0;0.5;0" dur="3s" repeatCount="indefinite"/>
        </path>
        <text x="50" y="90" text-anchor="middle" font-size="8" fill="#666">Extend opposite arm & leg</text>
    </svg>`,
    
    'Pelvic Tilts': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Floor -->
        <line x1="10" y1="70" x2="90" y2="70" stroke="#333" stroke-width="1"/>
        <!-- Legs bent -->
        <path d="M35 70 L40 55 L50 60" stroke="#333" stroke-width="2.5" fill="none"/>
        <path d="M65 70 L60 55 L50 60" stroke="#333" stroke-width="2.5" fill="none"/>
        <!-- Feet -->
        <ellipse cx="35" cy="70" rx="5" ry="3" fill="#333"/>
        <ellipse cx="65" cy="70" rx="5" ry="3" fill="#333"/>
        <!-- Pelvis neutral -->
        <g opacity="0.3">
            <ellipse cx="50" cy="55" rx="20" ry="10" fill="#ffd4a3" stroke="#333" stroke-width="1.5"/>
            <path d="M30 55 Q50 60 70 55" stroke="#333" stroke-width="1" stroke-dasharray="2,2"/>
        </g>
        <!-- Pelvis tilted -->
        <ellipse cx="50" cy="55" rx="20" ry="10" fill="#ffd4a3" stroke="#333" stroke-width="1.5">
            <animateTransform attributeName="transform" type="rotate" from="0 50 55" to="10 50 55" dur="2s" repeatCount="indefinite"/>
        </ellipse>
        <!-- Lower back indicator -->
        <path d="M30 55 Q50 50 70 55" stroke="#FF9800" stroke-width="2" fill="none">
            <animate attributeName="d" values="M30 55 Q50 60 70 55;M30 55 Q50 50 70 55;M30 55 Q50 60 70 55" dur="2s" repeatCount="indefinite"/>
        </path>
        <!-- Head -->
        <circle cx="50" cy="35" r="8" fill="#fdbcb4" stroke="#333" stroke-width="1.5"/>
        <text x="50" y="85" text-anchor="middle" font-size="8" fill="#666">Flatten back to floor</text>
    </svg>`,
    
    'Plank Hold': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Floor -->
        <line x1="10" y1="70" x2="90" y2="70" stroke="#333" stroke-width="1"/>
        <!-- Body straight line -->
        <path d="M20 50 L70 50" stroke="#333" stroke-width="6" stroke-linecap="round"/>
        <!-- Head -->
        <circle cx="20" cy="45" r="8" fill="#fdbcb4" stroke="#333" stroke-width="1.5"/>
        <!-- Forearms -->
        <path d="M25 55 L20 65 L15 70" stroke="#333" stroke-width="2.5" fill="none"/>
        <path d="M35 55 L30 65 L25 70" stroke="#333" stroke-width="2.5" fill="none"/>
        <!-- Feet -->
        <path d="M65 55 L70 70 M70 55 L75 70" stroke="#333" stroke-width="2.5"/>
        <!-- Core engagement -->
        <ellipse cx="45" cy="50" rx="15" ry="8" fill="none" stroke="#FF9800" stroke-width="1.5" stroke-dasharray="3,2" opacity="0.6">
            <animate attributeName="opacity" values="0.3;0.8;0.3" dur="2s" repeatCount="indefinite"/>
        </ellipse>
        <!-- Timer -->
        <circle cx="80" cy="30" r="12" fill="none" stroke="#4CAF50" stroke-width="2"/>
        <path d="M80 18 L80 30 L88 35" stroke="#4CAF50" stroke-width="1.5" fill="none"/>
        <text x="80" y="50" text-anchor="middle" font-size="7" fill="#4CAF50">HOLD</text>
        <text x="50" y="85" text-anchor="middle" font-size="8" fill="#666">Keep body straight</text>
    </svg>`,
    
    // Hip exercises
    'Glute Bridge': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Floor -->
        <line x1="10" y1="70" x2="90" y2="70" stroke="#333" stroke-width="1"/>
        <!-- Starting position (faded) -->
        <g opacity="0.3">
            <path d="M25 70 L40 70 L50 65 L60 70 L75 70" stroke="#333" stroke-width="2" fill="none"/>
            <path d="M30 70 L35 55 L45 60" stroke="#333" stroke-width="2" fill="none"/>
            <path d="M70 70 L65 55 L55 60" stroke="#333" stroke-width="2" fill="none"/>
        </g>
        <!-- Raised position -->
        <path d="M25 70 L35 45 L65 45 L75 70" stroke="#333" stroke-width="3" fill="none">
            <animate attributeName="d" values="M25 70 L40 65 L60 65 L75 70;M25 70 L35 45 L65 45 L75 70;M25 70 L40 65 L60 65 L75 70" dur="3s" repeatCount="indefinite"/>
        </path>
        <!-- Head -->
        <circle cx="50" cy="55" r="8" fill="#fdbcb4" stroke="#333" stroke-width="1.5">
            <animate attributeName="cy" values="65;55;65" dur="3s" repeatCount="indefinite"/>
        </circle>
        <!-- Feet -->
        <ellipse cx="30" cy="70" rx="5" ry="3" fill="#333"/>
        <ellipse cx="70" cy="70" rx="5" ry="3" fill="#333"/>
        <!-- Glute activation -->
        <ellipse cx="50" cy="50" rx="20" ry="10" fill="none" stroke="#F44336" stroke-width="2" stroke-dasharray="3,2" opacity="0">
            <animate attributeName="opacity" values="0;0.7;0" dur="3s" repeatCount="indefinite"/>
        </ellipse>
        <text x="50" y="85" text-anchor="middle" font-size="8" fill="#666">Lift hips up</text>
    </svg>`,
    
    'Clamshells': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Floor/mat -->
        <rect x="20" y="65" width="60" height="3" fill="#ddd" rx="1"/>
        <!-- Body lying on side -->
        <ellipse cx="50" cy="55" rx="20" ry="12" fill="#e8f5e9" stroke="#333" stroke-width="1.5"/>
        <!-- Head -->
        <circle cx="30" cy="50" r="8" fill="#fdbcb4" stroke="#333" stroke-width="1.5"/>
        <!-- Bottom leg (static) -->
        <path d="M65 60 Q70 65 75 70 L80 75" stroke="#333" stroke-width="2.5" fill="none"/>
        <!-- Top leg (moving) -->
        <path d="M65 55 Q70 60 75 65 L80 70" stroke="#333" stroke-width="2.5" fill="none">
            <animate attributeName="d" values="M65 55 Q70 60 75 65 L80 70;M65 50 Q70 45 75 50 L80 55;M65 55 Q70 60 75 65 L80 70" dur="2s" repeatCount="indefinite"/>
        </path>
        <!-- Hip abductor highlight -->
        <circle cx="65" cy="55" r="5" fill="none" stroke="#F44336" stroke-width="1.5" stroke-dasharray="2,2">
            <animate attributeName="opacity" values="0.3;0.8;0.3" dur="2s" repeatCount="indefinite"/>
        </circle>
        <text x="50" y="90" text-anchor="middle" font-size="8" fill="#666">Open top knee</text>
    </svg>`,
    
    'Lunges': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Floor -->
        <line x1="10" y1="75" x2="90" y2="75" stroke="#333" stroke-width="1"/>
        <!-- Back leg -->
        <path d="M30 45 L35 60 L25 75" stroke="#333" stroke-width="3" fill="none"/>
        <ellipse cx="25" cy="75" rx="5" ry="3" fill="#333"/>
        <!-- Front leg -->
        <path d="M30 45 L45 55 L50 75" stroke="#333" stroke-width="3" fill="none">
            <animate attributeName="d" values="M30 45 L40 60 L40 75;M30 45 L45 55 L50 75;M30 45 L40 60 L40 75" dur="3s" repeatCount="indefinite"/>
        </path>
        <ellipse cx="50" cy="75" rx="5" ry="3" fill="#333">
            <animate attributeName="cx" values="40;50;40" dur="3s" repeatCount="indefinite"/>
        </ellipse>
        <!-- Torso -->
        <rect x="25" y="25" width="10" height="20" rx="3" fill="#e8f5e9" stroke="#333" stroke-width="1.5"/>
        <!-- Head -->
        <circle cx="30" cy="15" r="8" fill="#fdbcb4" stroke="#333" stroke-width="1.5"/>
        <!-- Arms for balance -->
        <path d="M25 30 L20 35 M35 30 L40 35" stroke="#333" stroke-width="2"/>
        <!-- 90-degree angle indicator -->
        <path d="M45 60 L45 65 L50 65" stroke="#4CAF50" stroke-width="1.5" fill="none" opacity="0.7"/>
        <text x="50" y="90" text-anchor="middle" font-size="8" fill="#666">90° front knee</text>
    </svg>`,
    
    'Hamstring Stretch - Supine': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Floor -->
        <line x1="10" y1="65" x2="90" y2="65" stroke="#333" stroke-width="1"/>
        <!-- Body -->
        <ellipse cx="50" cy="60" rx="22" ry="10" fill="#e8f5e9" stroke="#333" stroke-width="1.5"/>
        <!-- Head -->
        <circle cx="30" cy="55" r="8" fill="#fdbcb4" stroke="#333" stroke-width="1.5"/>
        <!-- Down leg -->
        <path d="M65 60 L75 65 L85 65" stroke="#333" stroke-width="2.5" fill="none"/>
        <!-- Raised leg -->
        <path d="M65 60 L70 40 L75 20" stroke="#333" stroke-width="2.5" fill="none">
            <animate attributeName="d" values="M65 60 L70 50 L75 40;M65 60 L70 40 L75 20;M65 60 L70 50 L75 40" dur="4s" repeatCount="indefinite"/>
        </path>
        <!-- Hands pulling leg -->
        <circle cx="70" cy="35" r="3" fill="#fdbcb4" stroke="#333" stroke-width="1"/>
        <circle cx="65" cy="40" r="3" fill="#fdbcb4" stroke="#333" stroke-width="1"/>
        <path d="M35 50 Q50 40 65 40" stroke="#333" stroke-width="2" fill="none"/>
        <path d="M35 50 Q50 35 70 35" stroke="#333" stroke-width="2" fill="none"/>
        <!-- Stretch indicator -->
        <path d="M72 50 Q75 45 78 40" stroke="#F44336" stroke-width="2" stroke-dasharray="3,2" opacity="0.7"/>
        <text x="50" y="85" text-anchor="middle" font-size="8" fill="#666">Pull leg toward chest</text>
    </svg>`,
    
    'Hip Flexor Stretch with Band and Pelvic Tilt': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Floor -->
        <line x1="10" y1="75" x2="90" y2="75" stroke="#333" stroke-width="1"/>
        <!-- Kneeling leg -->
        <path d="M35 50 L35 65 L30 75" stroke="#333" stroke-width="3" fill="none"/>
        <circle cx="30" cy="75" r="4" fill="#333"/>
        <!-- Standing leg -->
        <path d="M35 50 L45 65 L50 75" stroke="#333" stroke-width="3" fill="none"/>
        <ellipse cx="50" cy="75" rx="6" ry="3" fill="#333"/>
        <!-- Torso -->
        <rect x="30" y="30" width="10" height="20" rx="3" fill="#e8f5e9" stroke="#333" stroke-width="1.5"/>
        <!-- Head -->
        <circle cx="35" cy="20" r="8" fill="#fdbcb4" stroke="#333" stroke-width="1.5"/>
        <!-- Band around foot -->
        <ellipse cx="30" cy="75" rx="8" ry="5" fill="none" stroke="#F44336" stroke-width="2"/>
        <path d="M22 75 Q15 60 20 45 Q30 35 35 35" stroke="#F44336" stroke-width="2" fill="none"/>
        <!-- Hands holding band -->
        <circle cx="35" cy="35" r="3" fill="#fdbcb4" stroke="#333" stroke-width="1"/>
        <!-- Hip flexor stretch line -->
        <path d="M32 50 Q30 55 28 60" stroke="#4CAF50" stroke-width="2" stroke-dasharray="3,2" opacity="0.7">
            <animate attributeName="opacity" values="0.3;0.8;0.3" dur="2s" repeatCount="indefinite"/>
        </path>
        <text x="50" y="90" text-anchor="middle" font-size="8" fill="#666">Pull foot, tilt pelvis</text>
    </svg>`,
    
    // Shoulder exercises
    'Shoulder External Rotation with Band': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Body -->
        <rect x="40" y="40" width="20" height="30" rx="5" fill="#e8f5e9" stroke="#333" stroke-width="1.5"/>
        <!-- Head -->
        <circle cx="50" cy="25" r="10" fill="#fdbcb4" stroke="#333" stroke-width="1.5"/>
        <!-- Upper arms tucked to sides -->
        <path d="M40 45 L35 55" stroke="#333" stroke-width="2.5"/>
        <path d="M60 45 L65 55" stroke="#333" stroke-width="2.5"/>
        <!-- Forearm neutral position -->
        <g opacity="0.3">
            <path d="M35 55 L35 65" stroke="#333" stroke-width="2"/>
            <circle cx="35" cy="65" r="3" fill="#fdbcb4"/>
        </g>
        <!-- Forearm rotating out -->
        <path d="M35 55 L25 60" stroke="#333" stroke-width="2.5">
            <animate attributeName="d" values="M35 55 L35 65;M35 55 L25 60;M35 55 L35 65" dur="2s" repeatCount="indefinite"/>
        </path>
        <circle cx="25" cy="60" r="3" fill="#fdbcb4" stroke="#333" stroke-width="1">
            <animate attributeName="cx" values="35;25;35" dur="2s" repeatCount="indefinite"/>
            <animate attributeName="cy" values="65;60;65" dur="2s" repeatCount="indefinite"/>
        </circle>
        <!-- Resistance band -->
        <path d="M25 60 Q50 58 75 60" stroke="#9C27B0" stroke-width="3" fill="none" stroke-dasharray="5,3">
            <animate attributeName="d" values="M35 65 Q50 63 65 65;M25 60 Q50 58 75 60;M35 65 Q50 63 65 65" dur="2s" repeatCount="indefinite"/>
        </path>
        <!-- Other arm -->
        <path d="M65 55 L75 60" stroke="#333" stroke-width="2.5"/>
        <circle cx="75" cy="60" r="3" fill="#fdbcb4" stroke="#333" stroke-width="1"/>
        <!-- Rotation arrows -->
        <path d="M30 50 A5 5 0 0 0 20 50" stroke="#4CAF50" stroke-width="1.5" fill="none" marker-end="url(#arrowhead)" opacity="0.6"/>
        <path d="M70 50 A5 5 0 0 1 80 50" stroke="#4CAF50" stroke-width="1.5" fill="none" marker-end="url(#arrowhead)" opacity="0.6"/>
        <text x="50" y="85" text-anchor="middle" font-size="8" fill="#666">Rotate out, elbows in</text>
    </svg>`,
    
    'Wall Push-Up': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Wall -->
        <rect x="75" y="10" width="20" height="80" fill="#e0e0e0" stroke="#333" stroke-width="1.5"/>
        <!-- Starting position (faded) -->
        <g opacity="0.3">
            <circle cx="45" cy="30" r="10" fill="#fdbcb4" stroke="#333" stroke-width="1.5"/>
            <rect x="35" y="40" width="20" height="25" rx="5" fill="#e8f5e9" stroke="#333" stroke-width="1.5"/>
            <path d="M45 50 L65 35" stroke="#333" stroke-width="2.5"/>
            <path d="M45 55 L65 45" stroke="#333" stroke-width="2.5"/>
        </g>
        <!-- Pushed out position -->
        <circle cx="35" cy="30" r="10" fill="#fdbcb4" stroke="#333" stroke-width="1.5">
            <animate attributeName="cx" values="45;35;45" dur="2s" repeatCount="indefinite"/>
        </circle>
        <rect x="25" y="40" width="20" height="25" rx="5" fill="#e8f5e9" stroke="#333" stroke-width="1.5">
            <animate attributeName="x" values="35;25;35" dur="2s" repeatCount="indefinite"/>
        </rect>
        <!-- Arms -->
        <path d="M35 50 L70 35" stroke="#333" stroke-width="2.5">
            <animate attributeName="d" values="M45 50 L65 35;M35 50 L70 35;M45 50 L65 35" dur="2s" repeatCount="indefinite"/>
        </path>
        <path d="M35 55 L70 45" stroke="#333" stroke-width="2.5">
            <animate attributeName="d" values="M45 55 L65 45;M35 55 L70 45;M45 55 L65 45" dur="2s" repeatCount="indefinite"/>
        </path>
        <!-- Hands on wall -->
        <circle cx="70" cy="35" r="4" fill="#fdbcb4" stroke="#333" stroke-width="1"/>
        <circle cx="70" cy="45" r="4" fill="#fdbcb4" stroke="#333" stroke-width="1"/>
        <!-- Legs -->
        <path d="M35 65 L30 80 M45 65 L50 80" stroke="#333" stroke-width="2.5"/>
        <text x="50" y="90" text-anchor="middle" font-size="8" fill="#666">Push away from wall</text>
    </svg>`,
    
    // Balance exercises
    'Single Leg Stand': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Floor -->
        <line x1="20" y1="75" x2="80" y2="75" stroke="#333" stroke-width="1"/>
        <!-- Standing leg -->
        <path d="M50 50 L50 75" stroke="#333" stroke-width="3"/>
        <ellipse cx="50" cy="75" rx="6" ry="3" fill="#333"/>
        <!-- Raised leg -->
        <path d="M50 50 L55 60 Q60 65 65 60" stroke="#333" stroke-width="2.5">
            <animate attributeName="d" values="M50 50 L55 60 Q60 65 65 60;M50 50 L55 60 Q60 65 62 62;M50 50 L55 60 Q60 65 65 60" dur="2s" repeatCount="indefinite"/>
        </path>
        <!-- Torso -->
        <rect x="42" y="30" width="16" height="20" rx="4" fill="#e8f5e9" stroke="#333" stroke-width="1.5"/>
        <!-- Head -->
        <circle cx="50" cy="20" r="10" fill="#fdbcb4" stroke="#333" stroke-width="1.5"/>
        <!-- Arms for balance -->
        <path d="M42 35 L30 40" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M42 35 L30 40;M42 35 L32 38;M42 35 L30 40" dur="2s" repeatCount="indefinite"/>
        </path>
        <path d="M58 35 L70 40" stroke="#333" stroke-width="2">
            <animate attributeName="d" values="M58 35 L70 40;M58 35 L68 38;M58 35 L70 40" dur="2s" repeatCount="indefinite"/>
        </path>
        <circle cx="30" cy="40" r="3" fill="#fdbcb4"/>
        <circle cx="70" cy="40" r="3" fill="#fdbcb4"/>
        <!-- Balance indicator -->
        <circle cx="50" cy="50" r="15" fill="none" stroke="#607D8B" stroke-width="1" stroke-dasharray="3,2" opacity="0.5">
            <animate attributeName="r" values="15;18;15" dur="2s" repeatCount="indefinite"/>
        </circle>
        <text x="50" y="88" text-anchor="middle" font-size="8" fill="#666">Hold balance 30 sec</text>
    </svg>`,
    
    // Default fallback with better design
    'default': `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <!-- Generic figure -->
        <circle cx="50" cy="25" r="10" fill="#fdbcb4" stroke="#333" stroke-width="1.5"/>
        <rect x="40" y="35" width="20" height="25" rx="5" fill="#e8f5e9" stroke="#333" stroke-width="1.5"/>
        <path d="M40 45 L30 55 M60 45 L70 55" stroke="#333" stroke-width="2.5"/>
        <path d="M45 60 L40 75 M55 60 L60 75" stroke="#333" stroke-width="2.5"/>
        <circle cx="30" cy="55" r="3" fill="#fdbcb4"/>
        <circle cx="70" cy="55" r="3" fill="#fdbcb4"/>
        <!-- Question mark -->
        <text x="50" y="50" text-anchor="middle" font-size="16" fill="#999" opacity="0.5">?</text>
        <text x="50" y="90" text-anchor="middle" font-size="8" fill="#666">Exercise Guide</text>
    </svg>`
};

// Function to get exercise illustration
function getExerciseIllustration(exerciseName) {
    return exerciseIllustrations[exerciseName] || exerciseIllustrations['default'];
}