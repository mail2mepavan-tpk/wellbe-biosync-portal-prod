/**
 * Alfie Chat Support - Signature Circle AI Assistant
 * Specialized assistant for Signature Circle members
 */

(function() {
    // Only initialize on Signature Circle pages
    const currentPage = window.location.pathname;
    if (!currentPage.includes('signature-circle')) {
        return;
    }

    // Create chat HTML
    const chatHTML = `
        <div id="alfie-chat-widget" class="alfie-chat-widget">
            <button id="alfie-chat-button" class="alfie-chat-button">
                <i class="fas fa-robot"></i>
                <span class="alfie-badge">Alfie</span>
            </button>
            
            <div id="alfie-chat-window" class="alfie-chat-window">
                <div class="alfie-chat-header">
                    <div class="alfie-header-content">
                        <i class="fas fa-robot"></i>
                        <div>
                            <div class="alfie-title">Alfie - SC Assistant</div>
                            <div class="alfie-subtitle">Your Signature Circle Guide</div>
                        </div>
                    </div>
                    <button class="alfie-close-btn" onclick="toggleAlfieChat()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                
                <div class="alfie-chat-messages" id="alfie-messages">
                    <div class="alfie-message alfie-bot">
                        <div class="alfie-message-content">
                            Hi! I'm Alfie, your Signature Circle assistant. I can help you understand your benefits, track referrals, and maximize your earnings. What would you like to know?
                        </div>
                    </div>
                </div>
                
                <div class="alfie-quick-actions">
                    <button onclick="sendAlfieMessage('How do I earn commissions?')">💰 Commissions</button>
                    <button onclick="sendAlfieMessage('How do referrals work?')">🤝 Referrals</button>
                    <button onclick="sendAlfieMessage('How do I use my QR code?')">📱 QR Code</button>
                    <button onclick="sendAlfieMessage('What are my benefits?')">🎁 Benefits</button>
                </div>
                
                <div class="alfie-chat-input">
                    <input type="text" id="alfie-input" placeholder="Ask about Signature Circle..." 
                           onkeypress="if(event.key==='Enter')sendAlfieMessage()">
                    <button onclick="sendAlfieMessage()">
                        <i class="fas fa-paper-plane"></i>
                    </button>
                </div>
            </div>
        </div>
    `;

    // Add CSS
    const style = document.createElement('style');
    style.textContent = `
        .alfie-chat-widget {
            position: fixed;
            bottom: 20px;
            right: 20px;
            z-index: 9999;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .alfie-chat-button {
            width: 60px;
            height: 60px;
            border-radius: 30px;
            background: linear-gradient(135deg, #3e5b3d 0%, #2d4a2c 100%);
            border: none;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.3s ease;
            position: relative;
        }

        .alfie-chat-button:hover {
            transform: scale(1.05);
            box-shadow: 0 6px 16px rgba(0,0,0,0.2);
        }

        .alfie-chat-button i {
            font-size: 24px;
            color: white;
        }

        .alfie-badge {
            position: absolute;
            top: -5px;
            right: -5px;
            background: #667eea;
            color: white;
            font-size: 10px;
            font-weight: bold;
            padding: 2px 6px;
            border-radius: 10px;
        }

        .alfie-chat-window {
            position: absolute;
            bottom: 80px;
            right: 0;
            width: 380px;
            height: 600px;
            background: white;
            border-radius: 12px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.2);
            display: none;
            flex-direction: column;
            overflow: hidden;
        }

        .alfie-chat-window.active {
            display: flex;
        }

        .alfie-chat-header {
            background: linear-gradient(135deg, #3e5b3d 0%, #2d4a2c 100%);
            color: white;
            padding: 16px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .alfie-header-content {
            display: flex;
            align-items: center;
            gap: 12px;
        }

        .alfie-header-content i {
            font-size: 24px;
        }

        .alfie-title {
            font-weight: 600;
            font-size: 16px;
        }

        .alfie-subtitle {
            font-size: 12px;
            opacity: 0.9;
        }

        .alfie-close-btn {
            background: none;
            border: none;
            color: white;
            font-size: 20px;
            cursor: pointer;
            padding: 4px;
            opacity: 0.8;
            transition: opacity 0.2s;
        }

        .alfie-close-btn:hover {
            opacity: 1;
        }

        .alfie-chat-messages {
            flex: 1;
            overflow-y: auto;
            padding: 16px;
            background: #f8f9fa;
        }

        .alfie-message {
            margin-bottom: 12px;
            display: flex;
            gap: 8px;
        }

        .alfie-message.alfie-user {
            justify-content: flex-end;
        }

        .alfie-message-content {
            max-width: 80%;
            padding: 12px 16px;
            border-radius: 12px;
            font-size: 14px;
            line-height: 1.4;
        }

        .alfie-bot .alfie-message-content {
            background: white;
            color: #333;
            border: 1px solid #e0e0e0;
        }

        .alfie-user .alfie-message-content {
            background: #3e5b3d;
            color: white;
        }

        .alfie-quick-actions {
            display: flex;
            gap: 8px;
            padding: 8px 16px;
            background: #f8f9fa;
            border-top: 1px solid #e0e0e0;
            flex-wrap: wrap;
        }

        .alfie-quick-actions button {
            padding: 6px 12px;
            border: 1px solid #3e5b3d;
            background: white;
            color: #3e5b3d;
            border-radius: 20px;
            font-size: 12px;
            cursor: pointer;
            transition: all 0.2s;
        }

        .alfie-quick-actions button:hover {
            background: #3e5b3d;
            color: white;
        }

        .alfie-chat-input {
            display: flex;
            padding: 16px;
            background: white;
            border-top: 1px solid #e0e0e0;
            gap: 8px;
        }

        .alfie-chat-input input {
            flex: 1;
            padding: 10px 16px;
            border: 1px solid #ddd;
            border-radius: 24px;
            font-size: 14px;
            outline: none;
        }

        .alfie-chat-input input:focus {
            border-color: #3e5b3d;
        }

        .alfie-chat-input button {
            width: 40px;
            height: 40px;
            border-radius: 20px;
            background: #3e5b3d;
            border: none;
            color: white;
            cursor: pointer;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .alfie-chat-input button:hover {
            background: #2d4a2c;
        }

        @media (max-width: 480px) {
            .alfie-chat-window {
                width: calc(100vw - 40px);
                height: calc(100vh - 100px);
                right: 20px;
                bottom: 80px;
            }
        }

        .alfie-typing {
            display: inline-block;
            padding: 12px 16px;
            background: white;
            border: 1px solid #e0e0e0;
            border-radius: 12px;
        }

        .alfie-typing span {
            display: inline-block;
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: #999;
            animation: alfie-typing 1.4s infinite;
            margin: 0 2px;
        }

        .alfie-typing span:nth-child(2) {
            animation-delay: 0.2s;
        }

        .alfie-typing span:nth-child(3) {
            animation-delay: 0.4s;
        }

        @keyframes alfie-typing {
            0%, 60%, 100% {
                opacity: 0.3;
            }
            30% {
                opacity: 1;
            }
        }
    `;
    document.head.appendChild(style);

    // Add chat widget to page
    document.body.insertAdjacentHTML('beforeend', chatHTML);

    // Get member data if available
    window.getMemberData = function() {
        // This would be populated from the dashboard
        return {
            id: localStorage.getItem('signatureCircleId'),
            balance: localStorage.getItem('signatureCircleBalance'),
            referralCount: localStorage.getItem('referralCount'),
            totalEarned: localStorage.getItem('totalCommission'),
            autoReload: localStorage.getItem('autoReloadEnabled') === 'true'
        };
    };

    // Toggle chat window
    window.toggleAlfieChat = function() {
        const chatWindow = document.getElementById('alfie-chat-window');
        const isActive = chatWindow.classList.contains('active');
        
        if (isActive) {
            chatWindow.classList.remove('active');
        } else {
            chatWindow.classList.add('active');
            document.getElementById('alfie-input').focus();
        }
    };

    // Send message
    window.sendAlfieMessage = async function(predefinedMessage) {
        const input = document.getElementById('alfie-input');
        const message = predefinedMessage || input.value.trim();
        
        if (!message) return;
        
        const messagesContainer = document.getElementById('alfie-messages');
        
        // Add user message
        messagesContainer.insertAdjacentHTML('beforeend', `
            <div class="alfie-message alfie-user">
                <div class="alfie-message-content">${message}</div>
            </div>
        `);
        
        // Clear input
        if (!predefinedMessage) {
            input.value = '';
        }
        
        // Add typing indicator
        messagesContainer.insertAdjacentHTML('beforeend', `
            <div class="alfie-message alfie-bot" id="alfie-typing">
                <div class="alfie-typing">
                    <span></span>
                    <span></span>
                    <span></span>
                </div>
            </div>
        `);
        
        // Scroll to bottom
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
        
        try {
            // Send to Alfie API
            const response = await fetch('/.netlify/functions/alfie-chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    message: message,
                    memberId: localStorage.getItem('signatureCircleId'),
                    memberData: getMemberData()
                })
            });
            
            const data = await response.json();
            
            // Remove typing indicator
            document.getElementById('alfie-typing').remove();
            
            // Add bot response
            messagesContainer.insertAdjacentHTML('beforeend', `
                <div class="alfie-message alfie-bot">
                    <div class="alfie-message-content">${data.response}</div>
                </div>
            `);
            
        } catch (error) {
            console.error('Alfie error:', error);
            
            // Remove typing indicator
            const typing = document.getElementById('alfie-typing');
            if (typing) typing.remove();
            
            // Add error message
            messagesContainer.insertAdjacentHTML('beforeend', `
                <div class="alfie-message alfie-bot">
                    <div class="alfie-message-content">
                        I'm having a bit of trouble connecting right now. Please try again or call us at (248) 792-6570 for immediate assistance.
                    </div>
                </div>
            `);
        }
        
        // Scroll to bottom
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    };

    // Add click handler to button
    document.getElementById('alfie-chat-button').addEventListener('click', toggleAlfieChat);
})();