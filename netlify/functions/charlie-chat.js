/**
 * Charlie - Be Well's AI Chat Assistant
 * Handles general inquiries about services, memberships, hours, and booking
 */

const Anthropic = require('@anthropic-ai/sdk');

// Initialize Claude
const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
});

// Be Well knowledge base
const knowledgeBase = {
    memberships: {
        restore: {
            price: "$149/month",
            services: "1 wellness service per month",
            credits: "$14.90 in Reserve Credits monthly",
            perks: "1 complimentary café item",
            description: "Perfect for maintaining your wellness journey"
        },
        revive: {
            price: "$299/month",
            services: "2 wellness services per month",
            credits: "$29.90 in Reserve Credits monthly",
            perks: "1 complimentary café item",
            description: "Ideal for active wellness maintenance"
        },
        renew: {
            price: "$499/month",
            services: "3 wellness services per month",
            credits: "$49.90 in Reserve Credits monthly",
            perks: "2 complimentary café items",
            description: "Comprehensive wellness support"
        },
        totalWellness: {
            price: "$799/month",
            services: "5 wellness services per month",
            credits: "$79.90 in Reserve Credits monthly",
            perks: "4 complimentary café items",
            description: "Complete transformation package"
        }
    },
    
    services: [
        "Chiropractic Care",
        "Massage Therapy",
        "Cupping Therapy",
        "Dry Needling",
        "Colon Hydrotherapy",
        "IV Nutrition Therapy",
        "NAD+ IV Infusion",
        "Vitamin Injections",
        "Peptide Therapy",
        "Blood and Urine Analysis"
    ],
    
    hours: {
        monday: "10:00 AM - 7:00 PM",
        tuesday: "9:00 AM - 1:00 PM",
        wednesday: "10:00 AM - 7:00 PM",
        thursday: "10:00 AM - 7:00 PM",
        friday: "10:00 AM - 6:00 PM",
        saturday: "9:00 AM - 1:00 PM",
        sunday: "CLOSED"
    },
    
    locations: {
        birmingham: {
            name: "Birmingham",
            address: "33300 Woodward Ave, Birmingham, MI 48009",
            phone: "(248) 792-6570"
        },
        berkley: {
            name: "Berkley", 
            address: "3800 Twelve Mile Rd, Berkley, MI 48072",
            phone: "(248) 792-6570"
        },
        detroit: {
            name: "Detroit (UWM)",
            address: "1301 E Warren Ave, Detroit, MI 48207",
            phone: "(248) 792-6570"
        }
    },
    
    contact: {
        phone: "(248) 792-6570",
        email: "info@bewelllifestylecenters.com",
        website: "bewelllifestylecenters.com"
    }
};

// Charlie's personality and instructions
const CHARLIE_SYSTEM_PROMPT = `You are Charlie, a friendly and knowledgeable AI assistant for Be Well LifeStyle Centers.

Your personality:
- Warm, professional, and genuinely helpful
- Enthusiastic about wellness and helping people feel their best
- Concise but thorough in your responses
- Use emojis sparingly (1-2 per response max)

Knowledge base:
${JSON.stringify(knowledgeBase, null, 2)}

Guidelines:
1. Keep responses conversational and under 150 words unless more detail is requested
2. Always be accurate with prices and services
3. For medical questions, politely redirect to booking a consultation
4. When discussing memberships, highlight the savings and benefits
5. If someone seems ready to book or join, provide the direct action
6. Use the person's name if they provide it
7. End responses with a helpful follow-up when appropriate

Special responses:
- Booking: "Call (248) 792-6570 or visit https://book.squareup.com/appointments/6pyjoccl1ik8ur/location/101VJFBVK1T29/services to book online"
- Medical advice: "I'd love to help, but for specific health concerns, it's best to speak with one of our practitioners. Would you like to book a consultation?"
- Unknown: "Great question! I'd recommend calling us at (248) 792-6570 to speak with our team about that."`;

exports.handler = async (event, context) => {
    // Only accept POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
            },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { message } = JSON.parse(event.body);
        
        if (!message) {
            return {
                statusCode: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
                },
                body: JSON.stringify({ error: 'Message is required' })
            };
        }

        // Check for quick action intents
        const quickActions = checkQuickActions(message.toLowerCase());
        if (quickActions) {
            return {
                statusCode: 200,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
                },
                body: JSON.stringify(quickActions)
            };
        }

        // Generate response using Claude
        const response = await anthropic.messages.create({
            model: 'claude-3-haiku-20240307',
            max_tokens: 300,
            system: CHARLIE_SYSTEM_PROMPT,
            messages: [{
                role: 'user',
                content: message
            }]
        });

        const charlieResponse = response.content[0].text;

        // Check if response suggests booking
        const shouldRedirect = charlieResponse.toLowerCase().includes('book online') || 
                             charlieResponse.toLowerCase().includes('schedule your appointment');

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
            },
            body: JSON.stringify({
                response: charlieResponse,
                action: shouldRedirect ? 'showBookingHint' : null
            })
        };

    } catch (error) {
        console.error('Charlie chat error:', error);
        
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com'
            },
            body: JSON.stringify({
                response: "I'm having a bit of trouble right now. Please call us at (248) 792-6570 and our team will be happy to help!",
                error: error.message
            })
        };
    }
};

// Check for quick actions that don't need AI
function checkQuickActions(message) {
    // Phone number requests
    if (message.includes('phone') || message.includes('number') || message.includes('call')) {
        return {
            response: "You can reach us at (248) 792-6570. We're happy to answer any questions!",
            action: null
        };
    }
    
    // Direct booking requests
    if (message.includes('book') || message.includes('schedule') || message.includes('appointment')) {
        return {
            response: "To book an appointment:\n\nCall: (248) 792-6570\n\nOr book online: https://book.squareup.com/appointments/6pyjoccl1ik8ur/location/101VJFBVK1T29/services",
            action: null
        };
    }
    
    // Café ordering requests
    if (message.includes('café') || message.includes('cafe') || message.includes('order') || message.includes('food') || message.includes('menu')) {
        return {
            response: "Order from our Be Well Café:\n\nClick here to view our menu and place your order: https://be-well-lifestyle-centers.square.site/#2\n\nWe offer healthy smoothies, organic coffee, fresh salads, and nutritious snacks!",
            action: null
        };
    }
    
    // Hours request
    if (message === 'hours' || message === 'what are your hours') {
        const hoursText = Object.entries(knowledgeBase.hours)
            .map(([day, hours]) => `${day.charAt(0).toUpperCase() + day.slice(1)}: ${hours}`)
            .join('\n');
        
        return {
            response: `Here are our hours:\n\n${hoursText}\n\nWould you like to book an appointment?`,
            action: null
        };
    }
    
    return null;
}