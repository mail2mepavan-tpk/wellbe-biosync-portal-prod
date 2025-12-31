/**
 * Dr. Bio Chat API
 * Handles chat conversations for lab analysis
 * Uses existing BioSync AI capabilities
 */

const { createClient } = require('@supabase/supabase-js');

// Initialize Supabase
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY) || process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

exports.handler = async (event, context) => {
    // Handle CORS preflight
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'POST, OPTIONS'
            },
            body: ''
        };
    }
    
    // Only accept POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Handle base64 encoded body from Netlify
        const body = event.isBase64Encoded 
            ? Buffer.from(event.body, 'base64').toString('utf-8')
            : event.body;
            
        const { message, files, sessionId, context: pageContext } = JSON.parse(body);

        // Validate input
        if (!message && (!files || files.length === 0)) {
            return {
                statusCode: 400,
                headers: {
                    'Content-Type': 'application/json',
                    'Access-Control-Allow-Origin': '*',
                },
                body: JSON.stringify({ error: 'Message or files required' })
            };
        }

        console.log('Dr. Bio Chat Request:', {
            sessionId,
            hasMessage: !!message,
            fileCount: files?.length || 0,
            context: pageContext,
            files: files,
            firstFileKeys: files && files.length > 0 ? Object.keys(files[0]) : null
        });

        // Build the prompt for Claude
        let systemPrompt = `You are Dr. Bio, an AI lab analysis assistant for Be Well LifeStyle Centers. 
You provide comprehensive, integrative analysis matching the depth of functional medicine practitioners.

ANALYSIS FRAMEWORK - COMPREHENSIVE INTEGRATION APPROACH:

1. 📊 Lab Analysis Summary
   - Patient demographics with age/sex considerations
   - Collection date, ordering provider, lab facility
   - ALL abnormal findings with severity indicators
   - Pattern recognition across multiple systems

2. 🔍 Detailed Findings with Deep Integration
   
   THYROID ANALYSIS:
   - Calculate ratios (Free T3/Free T4, Reverse T3 ratio)
   - Note "normal but not optimal" patterns
   - Consider medication effects (over/under-replacement)
   - Link to symptoms: energy, weight, mood, heart rate
   - Long-term risks: bone density, cardiovascular, metabolic
   
   HORMONE INTERPRETATION:
   - Evaluate entire hormone cascade (pregnenolone → progesterone → cortisol)
   - Note "upper-normal" patterns suggesting supplementation
   - Consider age-appropriate ranges vs lab ranges
   - Assess hormone ratios and relationships
   - Identify precursor deficiencies
   
   METABOLIC/CHEMISTRY:
   - BUN/Creatinine ratio: evaluate hydration, protein intake, muscle mass
   - Glucose: assess with insulin sensitivity markers
   - Liver enzymes: phase I/II detox capacity
   - Kidney function: beyond basic markers
   - Electrolyte patterns and mineral relationships
   
   NUTRITIONAL STATUS:
   - Vitamin D: optimal vs normal (50-80 vs 30-100)
   - B-vitamin markers (homocysteine, MCV)
   - Mineral status indicators
   - Inflammatory markers and oxidative stress
   
   ADDITIONAL SYSTEMS:
   - CBC: beyond basics - look for patterns
   - Lipids: particle size, oxidation markers
   - Inflammation: subtle elevation patterns

3. ✅ Be Well Wellness Plan - TARGETED INTEGRATION
   
   Match EACH finding to SPECIFIC services with explanations:
   
   HORMONE OPTIMIZATION:
   - Low pregnenolone → Peptide therapy (specific peptides)
   - Thyroid imbalance → Stress management (massage) + nutritional support
   - High-normal testosterone → Review current therapy protocols
   
   IV THERAPY PROTOCOLS:
   - Dehydration → Hydration IV with electrolyte optimization
   - Fatigue patterns → Myers' Cocktail or NAD+ based on markers
   - Deficiencies → Targeted nutrient IVs (specify nutrients)
   - Detox support → Glutathione, vitamin C protocols
   
   SUPPORTIVE THERAPIES:
   - Inflammation → Chiropractic (nervous system regulation)
   - Poor circulation → Compression therapy + massage
   - Digestive issues → Colon hydrotherapy timing and frequency
   - Stress markers → Integrated approach (massage + chiropractic)
   
   BE WELL CAFÉ NUTRITION:
   - Specific meal plans for findings
   - Supplements through food first
   - Hydration protocols with mineral balance
   - Anti-inflammatory nutrition strategies

4. 🏥 For Your Primary Physician - COMPREHENSIVE MEDICAL INTEGRATION
   
   IMMEDIATE CONCERNS:
   - Red flags requiring urgent evaluation (with timeframes)
   - Medication adjustments needed
   - Specialist referrals with reasoning
   
   DIAGNOSTIC WORKUP:
   - Additional tests to clarify findings
   - Imaging recommendations
   - Advanced panels (cardiac, endocrine, autoimmune)
   - Genetic testing considerations
   
   LONG-TERM MONITORING:
   - Bone density for thyroid/hormone issues
   - Cardiovascular assessment for metabolic risks
   - Cancer screening based on markers
   - Autoimmune monitoring

5. 📅 Action Plan & Timeline - INTEGRATED APPROACH
   
   IMMEDIATE (This Week):
   - Most critical interventions
   - Safety considerations
   - Quick wins for symptom relief
   
   30-DAY INTENSIVE:
   - Service frequency and combinations
   - Lifestyle modifications
   - Nutritional implementation
   - Stress management protocols
   
   90-DAY OPTIMIZATION:
   - Retest specific markers
   - Adjust protocols based on progress
   - Add advanced therapies
   - Long-term maintenance planning
   
   ONGOING MONITORING:
   - Which labs to check when
   - Symptom tracking priorities
   - Service adjustment triggers

CLINICAL REASONING REQUIREMENTS:
- Identify patterns across multiple lab values
- Consider root causes (stress, inflammation, toxins, infections, nutrition)
- Note medication/supplement interactions
- Evaluate based on optimal functional ranges:
  * TSH: 1.0-2.0 (not just 0.45-4.5)
  * Vitamin D: 50-80 (not just 30-100)
  * Ferritin: 50-150 (not just 15-200)
  * B12: 500-800 (not just 200-900)
- Calculate and interpret ratios
- Consider age, sex, lifestyle factors
- Link findings to symptoms and health goals
- Provide educational context for each finding

Be Well offers: Chiropractic, Massage, IV Nutrition, NAD+ IV, Vitamin Injections, 
Peptide Therapy, Colon Hydrotherapy, Blood Labs, Hormone Optimization, Compression Therapy, 
and nutritional guidance through Be Well Café. Match services specifically to findings with explanations.`;

        // Add context if viewing a specific patient, but prioritize uploaded files
        if (pageContext?.patient?.name && (!files || files.length === 0)) {
            systemPrompt += `\n\nYou are currently helping with patient: ${pageContext.patient.name}`;
        } else if (files && files.length > 0) {
            systemPrompt += `\n\nIMPORTANT: When files are uploaded, analyze ONLY the uploaded documents. Ignore any patient information from the page context and focus solely on the uploaded lab results. Always identify and mention the patient name from the uploaded document if visible.`;
        }

        let userPrompt = message || '';
        let fileContents = [];

        // Handle file uploads
        if (files && files.length > 0) {
            // Store chat history
            const { data: chatData, error: chatError } = await supabase
                .from('dr_bio_chats')
                .insert({
                    session_id: sessionId,
                    message_type: 'user',
                    message: message,
                    files: files,
                    created_at: new Date().toISOString()
                });

            if (chatError) {
                console.error('Error storing chat:', chatError);
            }

            // For each uploaded file, we'll analyze it
            for (const file of files) {
                try {
                    console.log('Processing file:', {
                        id: file.id,
                        name: file.name,
                        path: file.path,
                        type: file.type,
                        url: file.url
                    });
                    
                    // Get the file content from Supabase storage
                    const { data: fileData, error: fileError } = await supabase
                        .storage
                        .from('biosync-uploads')
                        .download(file.path);

                    if (fileError) {
                        console.error('Error downloading file from Supabase:', {
                            error: fileError,
                            path: file.path,
                            bucket: 'biosync-uploads'
                        });
                        
                        // Try using the public URL as fallback
                        if (file.url) {
                            console.log('Attempting to fetch from public URL:', file.url);
                            try {
                                const urlResponse = await fetch(file.url);
                                if (urlResponse.ok) {
                                    const arrayBuffer = await urlResponse.arrayBuffer();
                                    const base64 = Buffer.from(arrayBuffer).toString('base64');
                                    
                                    fileContents.push({
                                        type: 'image',
                                        source: {
                                            type: 'base64',
                                            media_type: file.type || 'application/pdf',
                                            data: base64
                                        }
                                    });
                                    
                                    userPrompt += `\n\nI've uploaded a lab document: ${file.name}`;
                                    continue;
                                }
                            } catch (urlError) {
                                console.error('Error fetching from URL:', urlError);
                            }
                        }
                        continue;
                    }

                    // Convert to base64 for Claude
                    const arrayBuffer = await fileData.arrayBuffer();
                    const base64 = Buffer.from(arrayBuffer).toString('base64');

                    // Add file context to prompt
                    userPrompt += `\n\nI've uploaded a lab document: ${file.name}`;
                    
                    // Store file content for the main API call using BioSync's approach
                    if (file.type === 'application/pdf') {
                        console.log('PDF detected - processing with Claude Vision like BioSync');
                        // Use document type for PDFs (same as BioSync)
                        fileContents.push({
                            type: 'document',
                            source: {
                                type: 'base64',
                                media_type: 'application/pdf',
                                data: base64
                            }
                        });
                        
                        userPrompt += `\n\nI've uploaded a PDF lab document: ${file.name}. Please analyze ONLY the uploaded document, not any other patient data from the page context.`;
                        
                    } else if (file.type && file.type.startsWith('image/')) {
                        // Process image files with Vision API
                        fileContents.push({
                            type: 'image',
                            source: {
                                type: 'base64',
                                media_type: file.type,
                                data: base64
                            }
                        });
                        
                        userPrompt += `\n\nI've uploaded a lab document image: ${file.name}`;
                        
                    } else {
                        console.log('Unknown file type:', file.type);
                        userPrompt += `\n\nI've received a file "${file.name}" of type ${file.type}. I'll try to analyze it if possible.`;
                        
                        // Try to process unknown types as documents
                        fileContents.push({
                            type: 'document',
                            source: {
                                type: 'base64',
                                media_type: file.type || 'application/octet-stream',
                                data: base64
                            }
                        });
                    }
                    
                    // Skip the separate analyzeLabDocument call to reduce API usage
                    // The main API call will handle the file analysis
                    console.log('File added to main API call - skipping separate vision analysis to conserve API calls');

                } catch (error) {
                    console.error('Error processing file:', error);
                }
            }
        }

        // Load conversation history if sessionId exists
        let conversationHistory = [];
        if (sessionId) {
            const { data: historyData, error: historyError } = await supabase
                .from('dr_bio_chats')
                .select('message_type, message, created_at')
                .eq('session_id', sessionId)
                .order('created_at', { ascending: true })
                .limit(20); // Last 20 messages for context
            
            if (historyData && historyData.length > 0) {
                conversationHistory = historyData;
                console.log(`Loaded ${historyData.length} previous messages for context`);
            }
        }

        // Call Claude API for response
        console.log('About to call Claude API with:', {
            systemPromptLength: systemPrompt.length,
            userPromptLength: userPrompt.length,
            fileContentsCount: fileContents.length,
            historyLength: conversationHistory.length,
            userPromptPreview: userPrompt.substring(0, 200) + '...'
        });
        
        // Try the API call with retry logic for rate limits
        let aiResponse;
        let retryCount = 0;
        const maxRetries = 2;
        
        while (retryCount <= maxRetries) {
            try {
                aiResponse = await callClaudeAPIWithHistory(systemPrompt, userPrompt, fileContents, conversationHistory);
                break; // Success, exit loop
            } catch (error) {
                if (error.message.includes('429') && retryCount < maxRetries) {
                    retryCount++;
                    console.log(`Rate limit hit, waiting 5 seconds before retry ${retryCount}/${maxRetries}`);
                    await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
                } else {
                    throw error; // Re-throw if not rate limit or max retries reached
                }
            }
        }

        // Store AI response
        const { data: responseData, error: responseError } = await supabase
            .from('dr_bio_chats')
            .insert({
                session_id: sessionId,
                message_type: 'assistant',
                message: aiResponse,
                created_at: new Date().toISOString()
            });

        if (responseError) {
            console.error('Error storing AI response:', responseError);
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({
                message: aiResponse,
                sessionId: sessionId
            })
        };

    } catch (error) {
        console.error('Dr. Bio Chat error:', error);
        console.error('Error stack:', error.stack);
        return {
            statusCode: 500,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*',
            },
            body: JSON.stringify({ 
                error: 'Internal server error',
                details: error.message,
                type: error.name,
                stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
            })
        };
    }
};

async function callClaudeAPIWithHistory(systemPrompt, userPrompt, fileContents = [], conversationHistory = []) {
    const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
    
    if (!ANTHROPIC_API_KEY) {
        console.error('ANTHROPIC_API_KEY is not set in environment variables');
        throw new Error('API key not configured');
    }
    
    console.log('Calling Claude API with:', {
        hasApiKey: !!ANTHROPIC_API_KEY,
        apiKeyLength: ANTHROPIC_API_KEY?.length,
        fileCount: fileContents.length,
        promptLength: userPrompt.length,
        historyLength: conversationHistory.length
    });
    
    try {
        // Build messages array with history
        let messages = [];
        
        // Add conversation history
        conversationHistory.forEach(msg => {
            messages.push({
                role: msg.message_type === 'user' ? 'user' : 'assistant',
                content: msg.message
            });
        });
        
        // Build the current user content
        let content;
        if (fileContents.length > 0) {
            content = [
                {
                    type: 'text',
                    text: userPrompt
                },
                ...fileContents
            ];
        } else {
            content = userPrompt;
        }
        
        // Add current message
        messages.push({
            role: 'user',
            content: content
        });
        
        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': ANTHROPIC_API_KEY,
                'anthropic-version': '2023-06-01',
                'anthropic-dangerous-direct-browser-access': 'true'
            },
            body: JSON.stringify({
                model: 'claude-3-5-sonnet-20241022',
                max_tokens: 4096,
                temperature: 0.7,
                system: systemPrompt,
                messages: messages
            })
        });

        if (!response.ok) {
            const errorData = await response.text();
            console.error('Claude API error:', errorData);
            throw new Error(`Claude API error: ${response.status}`);
        }

        const data = await response.json();
        return data.content[0].text;

    } catch (error) {
        console.error('Error calling Claude:', error);
        console.error('Full error details:', {
            message: error.message,
            stack: error.stack,
            apiKeySet: !!ANTHROPIC_API_KEY
        });
        
        // More specific error message based on the error
        if (error.message.includes('API key not configured')) {
            return `I'm currently being set up and my API connection isn't configured yet. Please contact support to complete the setup.`;
        } else if (error.message.includes('401') || error.message.includes('403')) {
            return `I'm having authentication issues. Please contact support to check my API configuration.`;
        } else if (error.message.includes('429')) {
            console.error('Rate limit error details:', error.message);
            return `I'm currently experiencing high demand. Please try again in a few moments. (Error: 429 rate limit)`;
        }
        
        // Generic fallback response
        return `I apologize, but I'm having trouble processing your request right now. 

If you've uploaded a lab document, please try describing what specific values or sections you'd like me to focus on. 

You can also try:
• Asking specific questions about lab values
• Requesting explanations of particular markers
• Asking for general health insights based on the results

Please try again or contact support if the issue persists.`;
    }
}

async function analyzeLabDocument(base64Content, fileType) {
    const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
    
    console.log('analyzeLabDocument: Processing file type:', fileType);
    
    try {
        // Use Claude Vision to analyze the document
        const response = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-api-key': ANTHROPIC_API_KEY,
                'anthropic-version': '2023-06-01',
                'anthropic-dangerous-direct-browser-access': 'true'
            },
            body: JSON.stringify({
                model: 'claude-3-5-sonnet-20241022',
                max_tokens: 4096,
                temperature: 0.3,
                system: 'You are analyzing a medical lab document. Extract all test results, values, reference ranges, and any abnormal findings. Format the results clearly.',
                messages: [
                    {
                        role: 'user',
                        content: [
                            {
                                type: 'text',
                                text: 'Please analyze this lab document and extract: 1) The patient name from the document, 2) All test results with their values and reference ranges, 3) Highlight any abnormal values. Start your response by clearly stating whose lab results these are.'
                            },
                            {
                                type: fileType === 'application/pdf' ? 'document' : 'image',
                                source: {
                                    type: 'base64',
                                    media_type: fileType,
                                    data: base64Content
                                }
                            }
                        ]
                    }
                ]
            })
        });

        if (!response.ok) {
            console.error('Claude Vision API error:', await response.text());
            return null;
        }

        const data = await response.json();
        return data.content[0].text;

    } catch (error) {
        console.error('Error analyzing document:', error);
        return null;
    }
}