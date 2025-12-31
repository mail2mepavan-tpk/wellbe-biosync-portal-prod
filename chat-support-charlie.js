// Charlie - Be Well's AI Assistant
// This replaces the existing chat-support.js when ready

function initCharlie() {
    // Create Charlie's chat interface
    const charlieHTML = `
        <div class="charlie-chat-widget">
            <button id="charlie-button" class="charlie-btn">
                <div class="charlie-avatar">
                    <i class="fas fa-comments"></i>
                </div>
                <div class="charlie-text">
                    <span class="charlie-name">Chat with Charlie</span>
                    <span class="charlie-status">AI Assistant</span>
                </div>
            </button>
            
            <!-- Charlie Chat Window -->
            <div id="charlie-window" class="charlie-window" style="display: none;">
                <div class="charlie-header">
                    <div class="charlie-header-info">
                        <span class="charlie-avatar-small"><i class="fas fa-comments"></i></span>
                        <div>
                            <h3>Charlie</h3>
                            <span class="charlie-tagline">Your Be Well Assistant</span>
                        </div>
                    </div>
                    <button class="charlie-close">&times;</button>
                </div>
                
                <div id="charlie-messages" class="charlie-messages">
                    <div class="charlie-message charlie-bot">
                        <p>Hi! I'm Charlie, your Be Well assistant!</p>
                        <p>I can help you with:</p>
                        <ul>
                            <li>Membership information</li>
                            <li>Service details & pricing</li>
                            <li>Hours & locations</li>
                            <li>Booking appointments</li>
                        </ul>
                        <p>What would you like to know?</p>
                    </div>
                </div>
                
                <div class="charlie-quick-actions">
                    <button onclick="charlieQuickMessage('How do I book?')">Book Now</button>
                    <button onclick="charlieQuickMessage('I want to order from the café')">Order from Café</button>
                    <button onclick="charlieQuickMessage('Tell me about memberships')">Memberships</button>
                    <button onclick="charlieQuickMessage('What services do you offer?')">Services</button>
                    <button onclick="charlieQuickMessage('What are your hours?')">Hours</button>
                </div>
                
                <div class="charlie-input-area">
                    <input type="text" id="charlie-input" placeholder="Type your message..." 
                           onkeypress="if(event.key==='Enter') sendToCharlie()">
                    <button onclick="toggleVoice()" class="charlie-voice-btn" title="Voice input">
                        <i class="fas fa-microphone"></i>
                    </button>
                    <button onclick="sendToCharlie()" class="charlie-send-btn">
                        <i class="fas fa-paper-plane"></i>
                    </button>
                </div>
            </div>
        </div>
    `;
    
    // Charlie's styles
    const charlieStyles = `
        <style>
        /* Charlie Chat Widget Styles */
        .charlie-chat-widget {
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 9999;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        
        .charlie-btn {
            background: linear-gradient(135deg, #A47C5B 0%, #8B6349 100%);
            border: none;
            border-radius: 30px;
            padding: 12px 24px;
            color: white;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(164, 124, 91, 0.3);
            display: flex;
            align-items: center;
            gap: 12px;
            transition: all 0.3s ease;
        }
        
        .charlie-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(164, 124, 91, 0.4);
        }
        
        .charlie-avatar {
            font-size: 24px;
            background: white;
            width: 40px;
            height: 40px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        
        .charlie-text {
            display: flex;
            flex-direction: column;
            text-align: left;
        }
        
        .charlie-name {
            font-weight: 600;
            font-size: 16px;
        }
        
        .charlie-status {
            font-size: 12px;
            opacity: 0.9;
        }
        
        /* Charlie Chat Window */
        .charlie-window {
            position: fixed;
            bottom: 80px;
            right: 20px;
            width: 520px;
            height: 750px;
            background: white;
            border-radius: 20px;
            box-shadow: 0 10px 40px rgba(0, 0, 0, 0.15);
            display: flex;
            flex-direction: column;
            overflow: hidden;
            animation: slideUp 0.3s ease;
            max-height: 85vh;
            max-width: 90vw;
        }
        
        @keyframes slideUp {
            from {
                opacity: 0;
                transform: translateY(20px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
        
        .charlie-header {
            background: linear-gradient(135deg, #A47C5B 0%, #8B6349 100%);
            color: white;
            padding: 20px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        
        .charlie-header-info {
            display: flex;
            align-items: center;
            gap: 12px;
        }
        
        .charlie-avatar-small {
            font-size: 20px;
            background: white;
            width: 35px;
            height: 35px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        
        .charlie-header h3 {
            margin: 0;
            font-size: 18px;
        }
        
        .charlie-tagline {
            font-size: 12px;
            opacity: 0.9;
        }
        
        .charlie-close {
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
        
        .charlie-close:hover {
            background: rgba(255, 255, 255, 0.2);
        }
        
        /* Messages Area */
        .charlie-messages {
            flex: 1;
            overflow-y: auto;
            padding: 20px;
            background: #f9f9f9;
        }
        
        .charlie-message {
            margin-bottom: 16px;
            animation: fadeIn 0.3s ease;
        }
        
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        
        .charlie-bot {
            display: flex;
            flex-direction: column;
            align-items: flex-start;
        }
        
        .charlie-bot p, .charlie-bot ul {
            background: white;
            color: #333333;
            padding: 12px 16px;
            border-radius: 18px 18px 18px 4px;
            margin: 4px 0;
            max-width: 85%;
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
        }
        
        .charlie-bot ul {
            padding-left: 32px;
        }
        
        .charlie-bot ul li {
            color: #333333;
        }
        
        .charlie-user {
            display: flex;
            flex-direction: column;
            align-items: flex-end;
        }
        
        .charlie-user p {
            background: linear-gradient(135deg, #A47C5B 0%, #8B6349 100%);
            color: white;
            padding: 12px 16px;
            border-radius: 18px 18px 4px 18px;
            margin: 4px 0;
            max-width: 85%;
        }
        
        /* Quick Actions */
        .charlie-quick-actions {
            padding: 12px;
            background: white;
            border-top: 1px solid #eee;
            display: flex;
            gap: 8px;
            overflow-x: auto;
        }
        
        .charlie-quick-actions button {
            background: #f0f0f0;
            border: 1px solid #ddd;
            border-radius: 20px;
            padding: 8px 16px;
            font-size: 13px;
            cursor: pointer;
            white-space: nowrap;
            transition: all 0.2s;
        }
        
        .charlie-quick-actions button:hover {
            background: #A47C5B;
            color: white;
            border-color: #A47C5B;
        }
        
        /* Input Area */
        .charlie-input-area {
            padding: 16px;
            background: white;
            border-top: 1px solid #eee;
            display: flex;
            gap: 8px;
            align-items: center;
        }
        
        #charlie-input {
            flex: 1;
            padding: 12px 16px;
            border: 1px solid #ddd;
            border-radius: 24px;
            font-size: 14px;
            outline: none;
            transition: border-color 0.2s;
        }
        
        #charlie-input:focus {
            border-color: #A47C5B;
        }
        
        .charlie-voice-btn, .charlie-send-btn {
            background: #A47C5B;
            border: none;
            width: 40px;
            height: 40px;
            border-radius: 50%;
            color: white;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.2s;
        }
        
        .charlie-voice-btn:hover, .charlie-send-btn:hover {
            background: #8B6349;
            transform: scale(1.05);
        }
        
        .charlie-voice-btn.recording {
            background: #ff4444;
            animation: pulse 1.5s infinite;
        }
        
        @keyframes pulse {
            0% { box-shadow: 0 0 0 0 rgba(255, 68, 68, 0.7); }
            70% { box-shadow: 0 0 0 10px rgba(255, 68, 68, 0); }
            100% { box-shadow: 0 0 0 0 rgba(255, 68, 68, 0); }
        }
        
        /* Mobile Responsive */
        @media (max-width: 480px) {
            .charlie-window {
                width: calc(100vw - 20px);
                height: calc(100vh - 100px);
                right: 10px;
                bottom: 70px;
            }
            
            .charlie-btn {
                padding: 10px 20px;
            }
            
            .charlie-text {
                display: none;
            }
        }
        
        /* Loading Animation */
        .charlie-typing {
            display: flex;
            align-items: center;
            gap: 4px;
            padding: 12px 16px;
            background: white;
            border-radius: 18px 18px 18px 4px;
            width: fit-content;
        }
        
        .charlie-typing span {
            width: 8px;
            height: 8px;
            background: #A47C5B;
            border-radius: 50%;
            animation: typing 1.4s infinite;
        }
        
        .charlie-typing span:nth-child(2) { animation-delay: 0.2s; }
        .charlie-typing span:nth-child(3) { animation-delay: 0.4s; }
        
        @keyframes typing {
            0%, 60%, 100% { transform: translateY(0); opacity: 0.7; }
            30% { transform: translateY(-10px); opacity: 1; }
        }
        
        /* Mobile responsiveness */
        @media (max-width: 600px) {
            .charlie-window {
                width: calc(100vw - 20px);
                height: calc(100vh - 100px);
                right: 10px;
                bottom: 10px;
                border-radius: 15px;
            }
        }
        </style>
    `;
    
    // Add styles and HTML to page
    document.head.insertAdjacentHTML('beforeend', charlieStyles);
    document.body.insertAdjacentHTML('beforeend', charlieHTML);
    
    // Initialize Charlie's functionality
    initializeCharlieChat();
}

// Charlie's brain - handles all interactions
let isRecording = false;
let recognition = null;

function initializeCharlieChat() {
    const charlieBtn = document.getElementById('charlie-button');
    const charlieWindow = document.getElementById('charlie-window');
    const closeBtn = document.querySelector('.charlie-close');
    
    // Toggle chat window
    charlieBtn.onclick = () => {
        charlieWindow.style.display = charlieWindow.style.display === 'none' ? 'flex' : 'none';
        if (charlieWindow.style.display === 'flex') {
            document.getElementById('charlie-input').focus();
        }
    };
    
    // Close chat
    closeBtn.onclick = () => {
        charlieWindow.style.display = 'none';
    };
    
    // Initialize voice recognition if available
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = 'en-US';
        
        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            document.getElementById('charlie-input').value = transcript;
            sendToCharlie();
        };
        
        recognition.onerror = () => {
            isRecording = false;
            document.querySelector('.charlie-voice-btn').classList.remove('recording');
        };
        
        recognition.onend = () => {
            isRecording = false;
            document.querySelector('.charlie-voice-btn').classList.remove('recording');
        };
    }
}

// Send message to Charlie
async function sendToCharlie() {
    const input = document.getElementById('charlie-input');
    const message = input.value.trim();
    
    if (!message) return;
    
    // Add user message
    addCharlieMessage(message, 'user');
    input.value = '';
    
    // Show typing indicator
    showCharlieTyping();
    
    try {
        const response = await fetch('/.netlify/functions/charlie-chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message })
        });
        
        const data = await response.json();
        
        // Remove typing indicator
        removeCharlieTyping();
        
        // Add Charlie's response
        addCharlieMessage(data.response, 'bot');
        
        // Speak response if voice is enabled
        if (window.charlieVoiceEnabled) {
            charlieSpeak(data.response);
        }
        
        // Handle any special actions (like booking redirects)
        if (data.action) {
            handleCharlieAction(data.action, data.data);
        }
        
    } catch (error) {
        removeCharlieTyping();
        addCharlieMessage("I'm sorry, I'm having trouble connecting right now. Please try again or call us at (248) 792-6570.", 'bot');
    }
}

// Quick message buttons
function charlieQuickMessage(message) {
    document.getElementById('charlie-input').value = message;
    sendToCharlie();
}

// Add message to chat
function addCharlieMessage(message, sender) {
    const messagesDiv = document.getElementById('charlie-messages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `charlie-message charlie-${sender}`;
    
    const messageContent = document.createElement('p');
    
    // For bot messages, convert URLs and phone numbers to clickable links
    if (sender === 'bot') {
        // First set the text content for safety
        messageContent.textContent = message;
        // Then convert URLs and phone numbers to links
        let text = messageContent.textContent;
        
        // Convert URLs to links with appropriate text
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        text = text.replace(urlRegex, (match) => {
            if (match.includes('book.squareup.com')) {
                return `<a href="${match}" target="_blank" rel="noopener noreferrer">Click here to book now</a>`;
            } else if (match.includes('square.site')) {
                return `<a href="${match}" target="_blank" rel="noopener noreferrer">Click here to view menu and order</a>`;
            } else {
                return `<a href="${match}" target="_blank" rel="noopener noreferrer">Click here</a>`;
            }
        });
        
        // Convert phone numbers to clickable tel: links
        const phoneRegex = /\((\d{3})\)\s*(\d{3})-(\d{4})/g;
        text = text.replace(phoneRegex, '<a href="tel:+1$1$2$3">($1) $2-$3</a>');
        
        messageContent.innerHTML = text;
    } else {
        messageContent.textContent = message;
    }
    messageDiv.appendChild(messageContent);
    
    messagesDiv.appendChild(messageDiv);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// Show typing indicator
function showCharlieTyping() {
    const messagesDiv = document.getElementById('charlie-messages');
    const typingDiv = document.createElement('div');
    typingDiv.className = 'charlie-message charlie-bot';
    typingDiv.id = 'charlie-typing';
    typingDiv.innerHTML = `
        <div class="charlie-typing">
            <span></span>
            <span></span>
            <span></span>
        </div>
    `;
    messagesDiv.appendChild(typingDiv);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// Remove typing indicator
function removeCharlieTyping() {
    const typingDiv = document.getElementById('charlie-typing');
    if (typingDiv) typingDiv.remove();
}

// Handle special actions
function handleCharlieAction(action, data) {
    switch(action) {
        case 'redirect':
            setTimeout(() => {
                window.location.href = data.url;
            }, 2000);
            break;
        case 'showServices':
            // Could expand to show service cards inline
            break;
        case 'showHours':
            // Could show hours in a special format
            break;
    }
}

// Voice functions
function toggleVoice() {
    if (!recognition) {
        addCharlieMessage("Voice input is not supported in your browser. Please type your message instead.", 'bot');
        return;
    }
    
    const voiceBtn = document.querySelector('.charlie-voice-btn');
    
    if (isRecording) {
        recognition.stop();
        isRecording = false;
        voiceBtn.classList.remove('recording');
    } else {
        recognition.start();
        isRecording = true;
        voiceBtn.classList.add('recording');
    }
}

// Charlie speaks (text-to-speech)
function charlieSpeak(text) {
    if ('speechSynthesis' in window) {
        // Cancel any ongoing speech
        window.speechSynthesis.cancel();
        
        const utterance = new SpeechSynthesisUtterance(text);
        
        // Try to find a female voice
        const voices = window.speechSynthesis.getVoices();
        const femaleVoice = voices.find(voice => 
            voice.name.includes('Female') || 
            voice.name.includes('Samantha') || 
            voice.name.includes('Victoria') ||
            voice.name.includes('Karen')
        );
        
        if (femaleVoice) {
            utterance.voice = femaleVoice;
        }
        
        utterance.rate = 1.0;
        utterance.pitch = 1.1;
        window.speechSynthesis.speak(utterance);
    }
}

// Voice toggle setting
window.charlieVoiceEnabled = false;

// Initialize Charlie when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCharlie);
} else {
    initCharlie();
}