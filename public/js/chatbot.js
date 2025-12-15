// ==================== CHATBOT JAVASCRIPT ====================

class Chatbot {
    constructor() {
        this.sessionId = this.getOrCreateSessionId();
        this.isOpen = false;
        this.isTyping = false;
        this.init();
    }

    // Initialize chatbot
    init() {
        this.createChatbotHTML();
        this.attachEventListeners();
        this.showWelcomeMessage();
    }

    // Get or create session ID
    getOrCreateSessionId() {
        let sessionId = localStorage.getItem('chatbot_session_id');
        if (!sessionId) {
            sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
            localStorage.setItem('chatbot_session_id', sessionId);
        }
        return sessionId;
    }

    // Create chatbot HTML structure
    createChatbotHTML() {
        const chatbotHTML = `
            <div class="chatbot-container">
                <!-- Toggle Button -->
                <button class="chatbot-toggle" id="chatbotToggle">
                    <i class="fa fa-comments"></i>
                    <span class="chatbot-badge" id="chatbotBadge" style="display: none;">1</span>
                </button>

                <!-- Chatbot Window -->
                <div class="chatbot-window" id="chatbotWindow">
                    <!-- Header -->
                    <div class="chatbot-header">
                        <div class="chatbot-header-info">
                            <div class="chatbot-avatar">
                                <i class="fa fa-robot"></i>
                            </div>
                            <div class="chatbot-title">
                                <h3>Trợ lý ảo</h3>
                                <p>Luôn sẵn sàng hỗ trợ</p>
                            </div>
                        </div>
                        <button class="chatbot-close" id="chatbotClose">
                            <i class="fa fa-times"></i>
                        </button>
                    </div>

                    <!-- Messages Area -->
                    <div class="chatbot-messages" id="chatbotMessages">
                        <!-- Messages will be inserted here -->
                    </div>

                    <!-- Input Area -->
                    <div class="chatbot-input-area">
                        <input 
                            type="text" 
                            class="chatbot-input" 
                            id="chatbotInput" 
                            placeholder="Nhập tin nhắn..."
                            maxlength="500"
                        />
                        <button class="chatbot-send" id="chatbotSend">
                            <i class="fa fa-paper-plane"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', chatbotHTML);
    }

    // Attach event listeners
    attachEventListeners() {
        const toggle = document.getElementById('chatbotToggle');
        const close = document.getElementById('chatbotClose');
        const send = document.getElementById('chatbotSend');
        const input = document.getElementById('chatbotInput');

        toggle.addEventListener('click', () => this.toggleChat());
        close.addEventListener('click', () => this.closeChat());
        send.addEventListener('click', () => this.sendMessage());
        input.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.sendMessage();
        });
    }

    // Toggle chat window
    toggleChat() {
        this.isOpen = !this.isOpen;
        const window = document.getElementById('chatbotWindow');
        const badge = document.getElementById('chatbotBadge');

        if (this.isOpen) {
            window.classList.add('active');
            badge.style.display = 'none';
            document.getElementById('chatbotInput').focus();
        } else {
            window.classList.remove('active');
        }
    }

    // Close chat
    closeChat() {
        this.isOpen = false;
        document.getElementById('chatbotWindow').classList.remove('active');
    }

    // Show welcome message
    showWelcomeMessage() {
        setTimeout(() => {
            this.addBotMessage(
                'Xin chào! 👋 Tôi là trợ lý ảo của Meeting Room. Tôi có thể giúp bạn:\n\n• Tìm phòng họp phù hợp\n• Kiểm tra giá và tình trạng phòng\n• Hướng dẫn đặt phòng\n• Trả lời câu hỏi thường gặp\n• Gửi phản ánh nhanh (Tác phong, Vệ sinh, Thiết bị, Dịch vụ)\n\nBạn cần hỗ trợ gì?',
                [
                    { text: '🏢 Xem phòng họp', action: 'view_rooms' },
                    { text: '💰 Bảng giá', action: 'pricing' },
                    { text: '📝 Hướng dẫn đặt phòng', action: 'booking_guide' },
                    { text: '📞 Liên hệ', action: 'contact' },
                    { text: '⚠️ Gửi phản ánh', action: 'contact_form' }
                ]
            );
        }, 500);
    }

    // Send message - xử lý hoàn toàn ở frontend, không dùng API
    sendMessage() {
        const input = document.getElementById('chatbotInput');
        const message = input.value.trim();

        if (!message) return;

        // Add user message to UI
        this.addUserMessage(message);
        input.value = '';

        // Show typing indicator
        this.showTyping();

        // Xử lý message ở frontend (không gọi API)
        setTimeout(() => {
            const result = this.analyzeMessageAndRespond(message);
            this.hideTyping();
            this.addBotMessage(result.response, result.quickReplies || []);
        }, 800); // Simulate typing delay
    }

    // Phân tích message và tạo response (xử lý ở frontend)
    analyzeMessageAndRespond(message) {
        if (!window.chatbotConfig) {
            return {
                response: 'Xin lỗi, chatbot chưa được cấu hình.',
                quickReplies: []
            };
        }

        const config = window.chatbotConfig;
        const lowerMessage = message.toLowerCase().trim();

        // Check greeting
        for (const keyword of config.intents.greeting.keywords) {
            if (lowerMessage.includes(keyword)) {
                const responses = config.intents.greeting.responses;
                return {
                    response: responses[Math.floor(Math.random() * responses.length)],
                    quickReplies: config.quickReplies.initial
                };
            }
        }

        // Check thanks
        for (const keyword of config.intents.thanks.keywords) {
            if (lowerMessage.includes(keyword)) {
                const responses = config.intents.thanks.responses;
                return {
                    response: responses[Math.floor(Math.random() * responses.length)],
                    quickReplies: []
                };
            }
        }

        // Check goodbye
        for (const keyword of config.intents.goodbye.keywords) {
            if (lowerMessage.includes(keyword)) {
                const responses = config.intents.goodbye.responses;
                return {
                    response: responses[Math.floor(Math.random() * responses.length)],
                    quickReplies: []
                };
            }
        }

        // Check complaint
        for (const keyword of config.intents.complaint.keywords) {
            if (lowerMessage.includes(keyword)) {
                const responses = config.intents.complaint.responses;
                return {
                    response: responses[Math.floor(Math.random() * responses.length)],
                    quickReplies: [
                        { text: '⚠️ Gửi phản ánh ngay', action: 'contact_form' }
                    ]
                };
            }
        }

        // Check FAQs
        for (const [key, faq] of Object.entries(config.faqs)) {
            for (const keyword of faq.keywords) {
                if (lowerMessage.includes(keyword)) {
                    return {
                        response: faq.response,
                        quickReplies: config.quickReplies.afterResponse
                    };
                }
            }
        }

        // Fallback
        return {
            response: config.settings.fallbackMessage,
            quickReplies: config.quickReplies.initial
        };
    }

    // Add user message to UI
    addUserMessage(text) {
        const messagesContainer = document.getElementById('chatbotMessages');
        const time = this.getCurrentTime();

        const messageHTML = `
            <div class="message user">
                <div class="message-content">
                    <div class="message-bubble">${this.escapeHtml(text)}</div>
                    <div class="message-time">${time}</div>
                </div>
                <div class="message-avatar">
                    <i class="fa fa-user"></i>
                </div>
            </div>
        `;

        messagesContainer.insertAdjacentHTML('beforeend', messageHTML);
        this.scrollToBottom();
    }

    // Add bot message to UI
    addBotMessage(text, quickReplies = []) {
        const messagesContainer = document.getElementById('chatbotMessages');
        const time = this.getCurrentTime();

        // Convert markdown-style bold to HTML
        const formattedText = text
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n/g, '<br>');

        let quickRepliesHTML = '';
        if (quickReplies && quickReplies.length > 0) {
            quickRepliesHTML = '<div class="quick-replies">';
            quickReplies.forEach(reply => {
                quickRepliesHTML += `
                    <button class="quick-reply-btn" data-action="${reply.action}">
                        ${reply.text}
                    </button>
                `;
            });
            quickRepliesHTML += '</div>';
        }

        const messageHTML = `
            <div class="message bot">
                <div class="message-avatar">
                    <i class="fa fa-robot"></i>
                </div>
                <div class="message-content">
                    <div class="message-bubble">${formattedText}</div>
                    ${quickRepliesHTML}
                    <div class="message-time">${time}</div>
                </div>
            </div>
        `;

        messagesContainer.insertAdjacentHTML('beforeend', messageHTML);

        // Attach click handlers to quick reply buttons
        if (quickReplies.length > 0) {
            const buttons = messagesContainer.querySelectorAll('.quick-reply-btn');
            buttons.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const action = e.target.dataset.action;
                    this.handleQuickReply(action, e.target.textContent);
                });
            });
        }

        this.scrollToBottom();
    }

    // Handle quick reply button click
    handleQuickReply(action, text) {
        const input = document.getElementById('chatbotInput');

        switch (action) {
            case 'view_rooms':
                input.value = 'Cho tôi xem các phòng họp';
                break;
            case 'pricing':
                input.value = 'Bảng giá phòng họp';
                break;
            case 'booking_guide':
                input.value = 'Hướng dẫn đặt phòng';
                break;
            case 'contact':
                input.value = 'Thông tin liên hệ';
                break;
            case 'contact_form':
                window.location.href = '/contact';
                return;
            case 'search_small':
                input.value = 'Tìm phòng cho 5-10 người';
                break;
            case 'search_medium':
                input.value = 'Tìm phòng cho 10-20 người';
                break;
            case 'search_large':
                input.value = 'Tìm phòng cho 20-50 người';
                break;
            case 'book_now':
                window.location.href = '/booking';
                return;
            case 'talk_to_admin':
                input.value = 'Tôi muốn nói chuyện với nhân viên';
                break;
            default:
                input.value = text;
        }

        this.sendMessage();
    }

    // Show typing indicator
    showTyping() {
        if (this.isTyping) return;
        this.isTyping = true;

        const messagesContainer = document.getElementById('chatbotMessages');
        const typingHTML = `
            <div class="message bot typing-indicator active" id="typingIndicator">
                <div class="message-avatar">
                    <i class="fa fa-robot"></i>
                </div>
                <div class="typing-dots">
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                    <div class="typing-dot"></div>
                </div>
            </div>
        `;

        messagesContainer.insertAdjacentHTML('beforeend', typingHTML);
        this.scrollToBottom();
    }

    // Hide typing indicator
    hideTyping() {
        this.isTyping = false;
        const indicator = document.getElementById('typingIndicator');
        if (indicator) {
            indicator.remove();
        }
    }

    // Scroll to bottom of messages
    scrollToBottom() {
        const messagesContainer = document.getElementById('chatbotMessages');
        setTimeout(() => {
            messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }, 100);
    }

    // Get current time
    getCurrentTime() {
        const now = new Date();
        return now.toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    // Escape HTML to prevent XSS
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize chatbot when DOM is ready
document.addEventListener('DOMContentLoaded', function () {
    // Check if chatbot should be loaded (only on home pages, not admin)
    if (!window.location.pathname.startsWith('/admin')) {
        const chatbot = new Chatbot();

        // Show notification badge after 5 seconds if not opened
        setTimeout(() => {
            if (!chatbot.isOpen) {
                const badge = document.getElementById('chatbotBadge');
                if (badge) {
                    badge.style.display = 'flex';
                }
            }
        }, 5000);
    }
});
