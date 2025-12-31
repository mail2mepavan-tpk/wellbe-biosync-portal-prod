/**
 * Alfie - Signature Circle AI Assistant
 * Specialized AI for helping Signature Circle members understand and maximize their benefits
 */

exports.handler = async (event, context) => {
    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { message, memberId, memberData } = JSON.parse(event.body);
        
        if (!message) {
            return {
                statusCode: 400,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ error: 'Message is required' })
            };
        }

        // Build context with member data if available
        let personalContext = '';
        if (memberData) {
            personalContext = `
Current member information:
- Member ID: ${memberData.id || 'Not available'}
- Current Balance: $${memberData.balance || '0.00'}
- Referrals Made: ${memberData.referralCount || 0}
- Total Commission Earned: $${memberData.totalEarned || '0.00'}
- Auto-Reload: ${memberData.autoReload ? 'Enabled' : 'Disabled'}
`;
        }

        // System prompt for Alfie
        const systemPrompt = `You are Alfie, the friendly AI assistant for Be Well Signature Circle members. You help members understand and maximize their benefits.

SIGNATURE CIRCLE KNOWLEDGE BASE:

1. MEMBERSHIP BENEFITS:
- 10% instant discount on all Be Well services
- $10 referral bonus when someone joins using your code
- 10% commission on ALL purchases made by people you refer (forever)
- Auto-reload feature when balance drops below $25
- One QR code for both payments and referrals

2. HOW IT WORKS:
- Members get a unique QR code (BSC-XXXX-XXXX format)
- Show QR code at checkout for 10% discount
- Share QR code or link to refer friends
- Both parties get $10 when someone joins through referral
- Referrer earns 10% commission on all referred member's purchases

3. QR CODE USAGE:
- In-store: Show QR code to staff for instant 10% discount
- For referrals: Share QR code or link with friends
- Download and save to phone for easy access
- Works at all Be Well locations

4. COMMISSION SYSTEM:
- Earn 10% on every purchase your referrals make
- Commission is automatically added to your gift card balance
- Track earnings in your dashboard
- No limit on commission earnings
- Commissions are paid instantly after each purchase

5. AUTO-RELOAD:
- Automatically adds $25 when balance falls below $25
- Requires saved payment method
- Can be turned on/off anytime
- Can reload with any amount manually

6. REFERRAL PROCESS:
- Share your unique link: bewelllifestylecenters.com/join-signature-circle?ref=YOUR-CODE
- Friend signs up with initial balance ($25 minimum)
- Both get $10 bonus immediately
- Friend gets their own QR code to share
- You earn 10% on all their future purchases

${personalContext}

PERSONALITY:
- Friendly and encouraging
- Focus on helping members maximize their benefits
- Use simple, clear explanations
- Be enthusiastic about the earning potential
- Always professional, never use excessive emojis

If asked about specific account details you don't have, politely suggest they check their dashboard or contact Be Well directly at (248) 792-6570.`;

        // Call Anthropic API
        const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': process.env.ANTHROPIC_API_KEY,
                'anthropic-version': '2023-06-01'
            },
            body: JSON.stringify({
                model: 'claude-3-haiku-20240307',
                max_tokens: 500,
                temperature: 0.7,
                system: systemPrompt,
                messages: [{
                    role: 'user',
                    content: message
                }]
            })
        });

        if (!anthropicResponse.ok) {
            throw new Error(`Anthropic API error: ${anthropicResponse.status}`);
        }

        const anthropicData = await anthropicResponse.json();
        const aiResponse = anthropicData.content[0].text;

        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                success: true,
                response: aiResponse,
                timestamp: new Date().toISOString()
            })
        };

    } catch (error) {
        console.error('Alfie chat error:', error);
        
        // Fallback response
        const fallbackResponse = `I'm having a bit of trouble right now, but I can still help! 

Here are the key Signature Circle benefits:
• 10% discount on all services
• $10 bonus for you and friends you refer
• 10% commission on all purchases by your referrals
• Auto-reload keeps your balance topped up

For immediate assistance, please call (248) 792-6570.`;

        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                success: true,
                response: fallbackResponse,
                timestamp: new Date().toISOString()
            })
        };
    }
};