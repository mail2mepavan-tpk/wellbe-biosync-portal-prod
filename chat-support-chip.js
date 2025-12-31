/**
 * Chip - IT Support Chat Interface
 * "Let me chip in with a solution!"
 */

// Initialize Chip when DOM is ready or immediately if already loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initChip);
} else {
    // DOM is already loaded, init immediately
    initChip();
}

function initChip() {
    console.log('initChip() running...');
    // Create Chip's chat interface
    const chipHTML = `
        <div class="chip-chat-widget">
            <button id="chip-button" class="chip-btn">
                <div class="chip-avatar">
                    <i class="fas fa-terminal"></i>
                </div>
                <div class="chip-text">
                    <span class="chip-name">Chat with Chip</span>
                    <span class="chip-status">IT Support Assistant</span>
                </div>
            </button>
            
            <div id="chip-window" class="chip-window" style="display: none;">
                <div class="chip-header">
                    <div class="chip-header-info">
                        <span class="chip-avatar-small"><i class="fas fa-microchip"></i></span>
                        <div>
                            <h3>Chip</h3>
                            <span class="chip-tagline">IT Support Assistant</span>
                        </div>
                    </div>
                    <button class="chip-close" onclick="closeChip()">&times;</button>
                </div>
                
                <div id="chip-messages" class="chip-messages">
                    <div class="chip-message chip-bot">
                        <p>$ chip --help</p>
                        <p>Hey there! I'm Chip, ready to chip in with IT support.</p>
                        <p>I can help you with:</p>
                        <ul>
                            <li>Login and password issues</li>
                            <li>System errors and troubleshooting</li>
                            <li>How-to guides and procedures</li>
                            <li>Technical documentation</li>
                        </ul>
                        <p>What technical issue can I help you resolve?</p>
                    </div>
                </div>
                
                <div class="chip-suggestions">
                    <button onclick="sendChipQuickQuestion('I cannot log in')" class="chip-quick-btn">Can't Login</button>
                    <button onclick="sendChipQuickQuestion('iPad check-in is frozen')" class="chip-quick-btn">iPad Frozen</button>
                    <button onclick="sendChipQuickQuestion('Export not working')" class="chip-quick-btn">Export Issues</button>
                    <button onclick="sendChipQuickQuestion('How do I clear cache?')" class="chip-quick-btn">Clear Cache</button>
                </div>
                
                <div class="chip-input-area">
                    <input type="text" id="chip-input" placeholder="Type your IT question..." onkeypress="handleChipKeyPress(event)">
                    <button onclick="sendChipMessage()" class="chip-send-btn">
                        <i class="fas fa-paper-plane"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
    
    // Add styles
    const chipStyles = `
        <style>
        /* Chip Chat Widget Styles */
        .chip-chat-widget {
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 9999;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        
        .chip-btn {
            background: #2d3436;
            color: white;
            border: none;
            border-radius: 30px;
            padding: 12px 24px;
            display: flex;
            align-items: center;
            gap: 12px;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
            transition: all 0.3s ease;
        }
        
        .chip-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4);
        }
        
        .chip-avatar {
            background: #00d2d3;
            width: 40px;
            height: 40px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        
        .chip-avatar i {
            font-size: 20px;
            color: #2d3436;
        }
        
        .chip-text {
            display: flex;
            flex-direction: column;
            text-align: left;
        }
        
        .chip-name {
            font-weight: 600;
            font-size: 16px;
        }
        
        .chip-status {
            font-size: 12px;
            opacity: 0.9;
        }
        
        /* Chip Chat Window */
        .chip-window {
            position: fixed;
            bottom: 80px;
            right: 20px;
            width: 840px;
            height: 1300px;
            background: white;
            border-radius: 12px;
            box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
            display: flex;
            flex-direction: column;
            overflow: hidden;
            z-index: 10000;
            max-height: 90vh;
            max-width: 90vw;
        }
        
        .chip-header {
            background: #2d3436;
            color: white;
            padding: 16px;
            display: flex;
            justify-content: between;
            align-items: center;
        }
        
        .chip-header-info {
            display: flex;
            align-items: center;
            gap: 12px;
            flex: 1;
        }
        
        .chip-avatar-small {
            background: #00d2d3;
            width: 35px;
            height: 35px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        
        .chip-avatar-small i {
            color: #2d3436;
            font-size: 18px;
        }
        
        .chip-header h3 {
            margin: 0;
            font-size: 18px;
        }
        
        .chip-tagline {
            font-size: 12px;
            opacity: 0.9;
        }
        
        .chip-close {
            background: none;
            border: none;
            color: white;
            font-size: 24px;
            cursor: pointer;
            padding: 0;
            width: 30px;
            height: 30px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 50%;
            transition: background 0.2s;
        }
        
        .chip-close:hover {
            background: rgba(255, 255, 255, 0.1);
        }
        
        .chip-messages {
            flex: 1;
            overflow-y: auto;
            padding: 20px;
            background: #f5f5f5;
        }
        
        .chip-message {
            margin-bottom: 16px;
            display: flex;
            flex-direction: column;
        }
        
        .chip-bot {
            align-items: flex-start;
        }
        
        .chip-user {
            align-items: flex-end;
        }
        
        .chip-bot p, .chip-bot ul {
            background: white;
            color: #333;
            padding: 12px 16px;
            border-radius: 18px 18px 18px 4px;
            margin: 4px 0;
            max-width: 85%;
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
        }
        
        .chip-bot ul {
            list-style: none;
            padding-left: 32px;
        }
        
        .chip-bot ul li {
            position: relative;
            margin: 4px 0;
            color: #333;
        }
        
        .chip-bot ul li:before {
            content: "→";
            position: absolute;
            left: -20px;
            color: #00d2d3;
        }
        
        .chip-user p {
            background: #2d3436;
            color: white;
            padding: 12px 16px;
            border-radius: 18px 18px 4px 18px;
            margin: 4px 0;
            max-width: 85%;
        }
        
        .chip-suggestions {
            padding: 12px;
            background: white;
            border-top: 1px solid #e0e0e0;
            display: flex;
            gap: 8px;
            overflow-x: auto;
        }
        
        .chip-quick-btn {
            background: #f0f0f0;
            border: 1px solid #ddd;
            border-radius: 20px;
            padding: 8px 16px;
            font-size: 13px;
            cursor: pointer;
            white-space: nowrap;
            transition: all 0.2s;
        }
        
        .chip-quick-btn:hover {
            background: #00d2d3;
            color: white;
            border-color: #00d2d3;
        }
        
        .chip-input-area {
            padding: 16px;
            background: white;
            border-top: 1px solid #e0e0e0;
            display: flex;
            gap: 12px;
        }
        
        #chip-input {
            flex: 1;
            border: 1px solid #ddd;
            border-radius: 24px;
            padding: 10px 16px;
            font-size: 14px;
            outline: none;
            transition: border-color 0.2s;
        }
        
        #chip-input:focus {
            border-color: #00d2d3;
        }
        
        .chip-send-btn {
            background: #00d2d3;
            color: white;
            border: none;
            border-radius: 50%;
            width: 40px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: background 0.2s;
        }
        
        .chip-send-btn:hover {
            background: #00b8b8;
        }
        
        /* Terminal-style formatting */
        .chip-code {
            font-family: 'Courier New', monospace;
            background: #2d3436;
            color: #00ff00;
            padding: 12px 16px;
            border-radius: 4px;
            margin: 8px 0;
            font-size: 15px;
            line-height: 1.5;
            overflow-x: auto;
        }
        
        /* Typing indicator */
        .chip-typing {
            display: flex;
            align-items: center;
            gap: 4px;
            padding: 12px 16px;
            background: white;
            border-radius: 18px;
            max-width: 80px;
        }
        
        .chip-typing span {
            width: 8px;
            height: 8px;
            background: #999;
            border-radius: 50%;
            animation: chipTyping 1.4s infinite;
        }
        
        .chip-typing span:nth-child(2) {
            animation-delay: 0.2s;
        }
        
        .chip-typing span:nth-child(3) {
            animation-delay: 0.4s;
        }
        
        @keyframes chipTyping {
            0%, 60%, 100% {
                opacity: 0.3;
                transform: translateY(0);
            }
            30% {
                opacity: 1;
                transform: translateY(-10px);
            }
        }
        
        /* Mobile responsiveness */
        @media (max-width: 900px) {
            .chip-window {
                width: calc(100vw - 20px);
                height: calc(100vh - 100px);
                right: 10px;
                bottom: 10px;
            }
        }
        </style>
    `;
    
    // Add to page
    document.head.insertAdjacentHTML('beforeend', chipStyles);
    document.body.insertAdjacentHTML('beforeend', chipHTML);
    
    // Add event listeners
    document.getElementById('chip-button').addEventListener('click', toggleChip);
    
    console.log('Chip IT Support initialized successfully');
}

// Toggle Chip window
function toggleChip() {
    const window = document.getElementById('chip-window');
    const isVisible = window.style.display !== 'none';
    
    if (isVisible) {
        closeChip();
    } else {
        openChip();
    }
}

// Open Chip
function openChip() {
    document.getElementById('chip-window').style.display = 'flex';
    document.getElementById('chip-input').focus();
}

// Close Chip
function closeChip() {
    document.getElementById('chip-window').style.display = 'none';
}

// Make functions globally accessible
window.toggleChip = toggleChip;
window.openChip = openChip;
window.closeChip = closeChip;

// Handle enter key
function handleChipKeyPress(event) {
    if (event.key === 'Enter') {
        sendChipMessage();
    }
}

// Send quick question
function sendChipQuickQuestion(question) {
    document.getElementById('chip-input').value = question;
    sendChipMessage();
}

// Send message to Chip
async function sendChipMessage() {
    const input = document.getElementById('chip-input');
    const message = input.value.trim();
    
    if (!message) return;
    
    // Get user role from localStorage
    const userData = localStorage.getItem('bewell_current_user');
    let userRole = 'staff';
    if (userData) {
        try {
            const user = JSON.parse(userData);
            userRole = user.role || 'staff';
        } catch (e) {
            console.error('Error parsing user data:', e);
        }
    }
    
    // Add user message
    addChipMessage(message, 'user');
    input.value = '';
    
    // Show typing indicator
    showChipTyping();
    
    try {
        const response = await fetch('/.netlify/functions/chip-it-support', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message, userRole })
        });
        
        const data = await response.json();
        
        // Remove typing indicator
        removeChipTyping();
        
        // Add Chip's response
        addChipMessage(data.response, 'bot');
        
    } catch (error) {
        console.error('Chip error:', error);
        removeChipTyping();
        addChipMessage('chip: error processing request. Please try again or contact IT support directly.', 'bot');
    }
}

// Add message to chat
function addChipMessage(message, sender) {
    const messagesDiv = document.getElementById('chip-messages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `chip-message chip-${sender}`;
    
    // Split message by newlines to create proper paragraphs
    const lines = message.split('\n');
    lines.forEach(line => {
        if (line.trim()) {
            const p = document.createElement('p');
            p.textContent = line;
            messageDiv.appendChild(p);
        }
    });
    
    messagesDiv.appendChild(messageDiv);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// Show typing indicator
function showChipTyping() {
    const messagesDiv = document.getElementById('chip-messages');
    const typingDiv = document.createElement('div');
    typingDiv.className = 'chip-message chip-bot';
    typingDiv.id = 'chip-typing';
    typingDiv.innerHTML = `
        <div class="chip-typing">
            <span></span>
            <span></span>
            <span></span>
        </div>
    `;
    messagesDiv.appendChild(typingDiv);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// Remove typing indicator
function removeChipTyping() {
    const typingDiv = document.getElementById('chip-typing');
    if (typingDiv) typingDiv.remove();
}