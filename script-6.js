
// State - Initialize with the hardcoded key as fallback
let apiKey = localStorage.getItem('jarvis_apiKey') || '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';
let isInitialized = !!apiKey;  // Auto-initialize if key exists
let messageHistory = [];
let currentVoice = 'male';
let isRecording = false;
let recognition = null;
let synthesis = window.speechSynthesis;
let voicesLoaded = false;
let availableVoices = [];

// Initialize Speech Recognition
if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    
    recognition.onstart = () => {
        isRecording = true;
        updateVoiceStatus('listening');
        document.getElementById('micBtn').classList.add('recording');
    };
    
    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        document.getElementById('userInput').value = transcript;
        document.getElementById('userInput').style.height = 'auto';
        document.getElementById('userInput').style.height = Math.min(document.getElementById('userInput').scrollHeight, 120) + 'px';
        sendCommand();
    };
    
    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        addMessage('ai', 'I apologize, sir. I did not catch that. Could you please repeat?');
        isRecording = false;
        updateVoiceStatus('idle');
        document.getElementById('micBtn').classList.remove('recording');
    };
    
    recognition.onend = () => {
        isRecording = false;
        updateVoiceStatus('idle');
        document.getElementById('micBtn').classList.remove('recording');
    };
} else {
    document.getElementById('micBtn').style.display = 'none';
    addMessage('ai', 'Voice input is not supported in this browser. Please use Chrome or Edge for full voice capabilities.');
}

// Load voices properly
function loadVoices() {
    availableVoices = synthesis.getVoices();
    voicesLoaded = true;
    console.log('Voices loaded:', availableVoices.length);
}

if (synthesis) {
    // Chrome loads voices asynchronously
    if (synthesis.onvoiceschanged !== undefined) {
        synthesis.onvoiceschanged = loadVoices;
    }
    // Try to load immediately too
    loadVoices();
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Set the input value to the API key we're using
    document.getElementById('openaiKey').value = apiKey;
    
    const textarea = document.getElementById('userInput');
    textarea.addEventListener('input', function() {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 120) + 'px';
    });
    
    textarea.focus();
    
    // Auto-initialize if we have a key
    if (apiKey && apiKey.length > 10) {
        isInitialized = true;
        updateVoiceStatus('idle');
        console.log('JARVIS Auto-initialized with API key');
    }
});

function updateVoiceStatus(status) {
    const indicator = document.getElementById('voiceIndicator');
    const text = document.getElementById('voiceStatus');
    
    indicator.className = 'voice-indicator ' + status;
    
    if (status === 'listening') {
        text.textContent = 'Listening...';
    } else if (status === 'speaking') {
        text.textContent = 'Speaking...';
    } else {
        text.textContent = 'Voice Ready';
    }
}

function toggleVoiceInput() {
    if (!recognition) {
        alert('Voice input not supported in this browser. Please use Chrome or Edge.');
        return;
    }
    
    if (isRecording) {
        recognition.stop();
    } else {
        recognition.start();
    }
}

function speakMessage(button) {
    const messageContent = button.closest('.message').querySelector('.message-content');
    if (messageContent) {
        const text = messageContent.textContent;
        speakText(text);
    }
}

function speakText(text) {
    if (!synthesis) {
        console.error('Speech synthesis not supported');
        return;
    }
    
    // Cancel any ongoing speech
    synthesis.cancel();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = currentVoice === 'male' ? 0.8 : 1.2;
    utterance.volume = 1;
    
    // Better voice selection with fallback
    let selectedVoice = null;
    
    if (availableVoices.length === 0) {
        // Try loading voices again
        availableVoices = synthesis.getVoices();
    }
    
    if (currentVoice === 'male') {
        // Priority list for male voices
        const malePrefs = ['Google UK English Male', 'Microsoft David', 'Microsoft James', 'David', 'James', 'Male', 'en-US'];
        for (const pref of malePrefs) {
            selectedVoice = availableVoices.find(v => v.name.includes(pref) || v.lang === 'en-US');
            if (selectedVoice) break;
        }
    } else {
        // Priority list for female voices
        const femalePrefs = ['Google UK English Female', 'Microsoft Zira', 'Microsoft Samantha', 'Zira', 'Samantha', 'Female', 'en-US'];
        for (const pref of femalePrefs) {
            selectedVoice = availableVoices.find(v => v.name.includes(pref) || v.lang === 'en-US');
            if (selectedVoice) break;
        }
    }
    
    // Fallback to any English voice
    if (!selectedVoice) {
        selectedVoice = availableVoices.find(v => v.lang && v.lang.startsWith('en'));
    }
    
    // Fallback to first available voice
    if (!selectedVoice && availableVoices.length > 0) {
        selectedVoice = availableVoices[0];
    }
    
    if (selectedVoice) {
        utterance.voice = selectedVoice;
        console.log('Using voice:', selectedVoice.name);
    } else {
        console.warn('No voices available, using default');
    }
    
    utterance.onstart = () => {
        updateVoiceStatus('speaking');
        console.log('Started speaking');
    };
    
    utterance.onend = () => {
        updateVoiceStatus('idle');
        console.log('Finished speaking');
    };
    
    utterance.onerror = (e) => {
        console.error('Speech error:', e);
        updateVoiceStatus('idle');
    };
    
    synthesis.speak(utterance);
}

function setVoice(gender) {
    currentVoice = gender;
    document.getElementById('maleVoice').classList.toggle('active', gender === 'male');
    document.getElementById('femaleVoice').classList.toggle('active', gender === 'female');
}

function initializeJARVIS() {
    apiKey = document.getElementById('openaiKey').value.trim();
    
    if (apiKey && apiKey.length > 10) {
        localStorage.setItem('jarvis_apiKey', apiKey);
        isInitialized = true;
        addMessage('ai', 'System fully operational. Groq integration active. Voice interface ready. How may I assist you, sir?');
    } else {
        isInitialized = false;
        addMessage('ai', 'Standby Mode active. Limited functionality. Please provide API credentials for full system access, or use the recommended free Groq API.');
    }
}

async function sendCommand() {
    const input = document.getElementById('userInput');
    const text = input.value.trim();
    const sendBtn = document.getElementById('sendBtn');
    
    if (!text) return;
    
    input.disabled = true;
    sendBtn.disabled = true;
    
    addMessage('user', text);
    
    input.value = '';
    input.style.height = 'auto';
    
    document.getElementById('jarvisVisualizer').classList.add('active');
    scrollToBottom();
    
    try {
        const response = await processCommand(text);
        document.getElementById('jarvisVisualizer').classList.remove('active');
        addMessageWithVoice(response);
    } catch (error) {
        console.error('Command error:', error);
        document.getElementById('jarvisVisualizer').classList.remove('active');
        addMessageWithVoice(`System error: ${error.message}`);
    }
    
    input.disabled = false;
    sendBtn.disabled = false;
    input.focus();
    scrollToBottom();
}

function addMessageWithVoice(text) {
    addMessage('ai', text);
    // Auto-speak the response after a short delay
    setTimeout(() => {
        const lastMessage = document.querySelectorAll('.message.ai');
        if (lastMessage.length > 0) {
            const content = lastMessage[lastMessage.length - 1].querySelector('.message-content');
            if (content) {
                speakText(content.textContent);
            }
        }
    }, 500);
}

async function processCommand(command) {
    console.log('Processing command, initialized:', isInitialized, 'Key exists:', !!apiKey);
    
    // Check if using Groq
    if (apiKey && isInitialized) {
        try {
            console.log('Calling Groq API...');
            // Groq API endpoint
            const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    model: 'openai/gpt-oss-20b',
                    messages: [
                        { role: 'system', content: 'You are JARVIS, an advanced AI assistant. Provide sophisticated, helpful responses. Address the user as "sir". Be concise but thorough.' },
                        ...messageHistory.slice(-6),
                        { role: 'user', content: command }
                    ],
                    temperature: 0.7,
                    max_tokens: 1024
                })
            });
            
            console.log('API Response status:', response.status);
            
            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                console.error('API Error:', errorData);
                throw new Error(`API Error ${response.status}: ${errorData.error?.message || 'Unknown error'}`);
            }
            
            const data = await response.json();
            console.log('API Response:', data);
            
            if (data.choices && data.choices[0] && data.choices[0].message) {
                return data.choices[0].message.content;
            } else {
                throw new Error('Invalid response format from API');
            }
        } catch (error) {
            console.error('Groq API error:', error);
            return `API connection failed: ${error.message}. Please check your API key or try again later.`;
        }
    }
    
    // Fallback to local processing
    return processLocalCommand(command);
}

function processLocalCommand(command) {
    const cmd = command.toLowerCase();
    
    // Math processing
    const mathMatch = command.match(/([\d\s\+\-\*\/\(\)\.\^x]+)/);
    if (mathMatch && /[\+\-\*\/\^]/.test(mathMatch[0])) {
        try {
            let expr = mathMatch[0].replace(/\^/g, '**').replace(/x/g, '*');
            const result = Function('"use strict"; return (' + expr + ')')();
            return `**Calculation Complete**\n\nExpression: ${mathMatch[0]}\nResult: **${result}**\n\n*For advanced analysis, please initialize Groq integration.*`;
        } catch (e) {
            // Math parsing failed, continue to fallback
        }
    }
    
    return "**Standby Mode Active**\n\nI am operating with restricted capabilities. For universal knowledge access, problem-solving, and voice-enabled intelligence, please initialize the system with a Groq API key (free tier available at console.groq.com).\n\n**Current capabilities:** Basic arithmetic, voice input/output, local processing.\n\n**Full capabilities with API:** Advanced reasoning, code generation, real-time information, complex problem-solving.";
}

function addMessage(role, content) {
    const messages = document.getElementById('messages');
    const div = document.createElement('div');
    div.className = `message ${role}`;
    
    let formatted = content
        .replace(/\*\*(.*?)\*\*/g, '<strong style="color: var(--jarvis-blue);">$1</strong>')
        .replace(/\n/g, '<br>');
    
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const sender = role === 'user' ? 'YOU' : 'JARVIS';
    const color = role === 'user' ? 'var(--jarvis-red)' : 'var(--jarvis-blue)';
    
    div.innerHTML = `
        <div class="message-header" style="color: ${color};">
            <span>◆</span> ${sender} <span>◆</span>
        </div>
        <div class="message-content">${formatted}</div>
        <div class="message-time">${time}</div>
        ${role === 'ai' ? `
        <div class="voice-controls">
            <button class="voice-control-btn" onclick="speakMessage(this)">
                <span>🔊</span> SPEAK
            </button>
        </div>
        ` : ''}
    `;
    
    messages.appendChild(div);
    
    messageHistory.push({ role: role === 'user' ? 'user' : 'assistant', content });
    if (messageHistory.length > 10) messageHistory = messageHistory.slice(-10);
}

function scrollToBottom() {
    const messages = document.getElementById('messages');
    messages.scrollTop = messages.scrollHeight;
}

function askFAQ(question) {
    document.getElementById('userInput').value = question;
    const input = document.getElementById('userInput');
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 120) + 'px';
    sendCommand();
}

function handleKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendCommand();
    }
}

function toggleFAQs() {
    const chips = document.getElementById('faqChips');
    const btn = document.querySelector('.faq-toggle');
    
    if (chips.classList.contains('hidden')) {
        chips.classList.remove('hidden');
        btn.textContent = 'HIDE';
    } else {
        chips.classList.add('hidden');
        btn.textContent = 'SHOW';
    }
}

function showAPIGuide() {
    document.getElementById('apiModal').classList.add('active');
}

function closeModal() {
    document.getElementById('apiModal').classList.remove('active');
}

document.getElementById('apiModal').addEventListener('click', (e) => {
    if (e.target.id === 'apiModal') closeModal();
});

