let GROQ_API_KEY = '';

let gameState = {
    hunger: 80,
    happiness: 80,
    energy: 80,
    isAlive: true,
    isSleeping: false,
    isWatchingTV: false,
    day: 1,
    conversationHistory: [],
    learnedFacts: [],
    lastFed: Date.now(),
    lastPlayed: Date.now(),
    lastRested: Date.now(),
    totalConversations: 0,
    mood: 'neutral'
};

const bunny = document.getElementById('bunny');
const chatBubble = document.getElementById('chat-bubble');
const chatText = document.getElementById('chat-text');
const chatInput = document.getElementById('chat-input');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const hungerBar = document.getElementById('hunger-bar');
const happinessBar = document.getElementById('happiness-bar');
const energyBar = document.getElementById('energy-bar');
const dayCount = document.getElementById('day-count');
const deathOverlay = document.getElementById('death-overlay');
const restartBtn = document.getElementById('restart-btn');
const actionOverlay = document.getElementById('action-overlay');
const actionText = document.getElementById('action-text');
const tvScreen = document.querySelector('.tv-screen');
const sky = document.getElementById('sky');
const settingsModal = document.getElementById('settings-modal');
const apiKeyInput = document.getElementById('api-key-input');

function init() {
    loadState();
    updateTime();
    setInterval(updateTime, 60000);
    updateUI();
    startStatDecay();
    startRandomDance();
    applyExpressions();
    
    if (!gameState.isAlive) {
        showDeathScreen();
    } else if (gameState.conversationHistory.length === 0) {
        showChatBubble("Hi! I'm Buddy! What's your name?");
    } else {
        showChatBubble(getGreetingMessage());
    }
    
    checkApiKey();
}

function checkApiKey() {
    const savedKey = localStorage.getItem('groq_api_key');
    if (savedKey) {
        GROQ_API_KEY = savedKey;
    }
}

function openSettings() {
    settingsModal.classList.remove('hidden');
    if (GROQ_API_KEY) {
        apiKeyInput.value = GROQ_API_KEY;
    }
}

function closeSettings() {
    settingsModal.classList.add('hidden');
}

function saveApiKey() {
    const key = apiKeyInput.value.trim();
    if (key) {
        GROQ_API_KEY = key;
        localStorage.setItem('groq_api_key', GROQ_API_KEY);
        closeSettings();
        showChatBubble("Great! Now we can chat! I'm so excited!");
    } else {
        alert('Please enter a valid API key');
    }
}

function updateTime() {
    const now = new Date();
    const hours = now.getHours();
    const isNight = hours >= 20 || hours < 6;
    sky.classList.toggle('night', isNight);
}

function loadState() {
    const saved = localStorage.getItem('buddy_state');
    if (saved) {
        const parsed = JSON.parse(saved);
        gameState = { ...gameState, ...parsed };
    }
}

function saveState() {
    localStorage.setItem('buddy_state', JSON.stringify(gameState));
}

function updateUI() {
    hungerBar.style.width = `${gameState.hunger}%`;
    happinessBar.style.width = `${gameState.happiness}%`;
    energyBar.style.width = `${gameState.energy}%`;
    dayCount.textContent = gameState.day;
    
    hungerBar.style.background = getBarColor(gameState.hunger, ['#ff6b6b', '#ffa502', '#2ed573']);
    happinessBar.style.background = getBarColor(gameState.happiness, ['#a55eea', '#ff6b81', '#ffa502']);
    energyBar.style.background = getBarColor(gameState.energy, ['#3867d6', '#20bf6b', '#fed330']);
}

function getBarColor(value, colors) {
    if (value <= 30) return colors[0];
    if (value <= 60) return colors[1];
    return colors[2];
}

function startStatDecay() {
    setInterval(() => {
        if (!gameState.isAlive) return;
        
        if (!gameState.isSleeping) {
            gameState.hunger = Math.max(0, gameState.hunger - 2);
            gameState.energy = Math.max(0, gameState.energy - 1);
        } else {
            gameState.energy = Math.min(100, gameState.energy + 5);
            gameState.hunger = Math.max(0, gameState.hunger - 1);
            if (gameState.energy >= 100) {
                wakeUp();
            }
        }
        
        if (gameState.isWatchingTV) {
            gameState.happiness = Math.min(100, gameState.happiness + 2);
            gameState.energy = Math.max(0, gameState.energy - 1);
            if (gameState.energy <= 10) {
                stopWatchingTV();
            }
        }
        
        if (gameState.hunger <= 0) {
            gameState.happiness = Math.max(0, gameState.happiness - 5);
            if (gameState.happiness <= 0) {
                killPet();
            }
        }
        
        updateMood();
        applyExpressions();
        updateUI();
        saveState();
    }, 10000);
}

function updateMood() {
    const avg = (gameState.hunger + gameState.happiness + gameState.energy) / 3;
    if (avg >= 70) {
        gameState.mood = 'happy';
    } else if (avg >= 40) {
        gameState.mood = 'neutral';
    } else if (avg >= 20) {
        gameState.mood = 'sad';
    } else {
        gameState.mood = 'dying';
    }
}

function applyExpressions() {
    const mouth = document.getElementById('mouth');
    const eyes = document.querySelectorAll('.eye');
    
    mouth.className = '';
    eyes.forEach(eye => eye.className = 'eye');
    
    if (!gameState.isAlive) {
        mouth.classList.add('dead');
        eyes.forEach(eye => eye.classList.add('dead'));
        return;
    }
    
    if (gameState.isSleeping) {
        bunny.classList.add('sleeping');
        return;
    } else {
        bunny.classList.remove('sleeping');
    }
    
    switch (gameState.mood) {
        case 'happy':
            mouth.classList.add('happy');
            eyes.forEach(eye => eye.classList.add('happy'));
            break;
        case 'sad':
            mouth.classList.add('sad');
            break;
        case 'dying':
            mouth.classList.add('sad');
            break;
    }
}

function showChatBubble(text) {
    chatText.textContent = text;
    chatBubble.classList.remove('hidden');
}

function hideChatBubble() {
    chatBubble.classList.add('hidden');
}

function showTyping() {
    chatText.innerHTML = '<div class="typing-indicator"><span></span><span></span><span></span></div>';
    chatBubble.classList.remove('hidden');
}

function getGreetingMessage() {
    const hour = new Date().getHours();
    const timeOfDay = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
    
    const userName = extractUserName();
    if (userName) {
        return `Good ${timeOfDay}, ${userName}! I missed you! What should we talk about today?`;
    }
    return `Good ${timeOfDay}! Want to talk about something fun?`;
}

function extractUserName() {
    for (const conv of gameState.conversationHistory) {
        if (conv.role === 'user') {
            const match = conv.content.match(/(?:my name is|i'm|i am) (\w+)/i);
            if (match) return match[1];
        }
    }
    return null;
}

function interact(type) {
    if (!gameState.isAlive) return;
    
    switch (type) {
        case 'bed':
            if (gameState.isSleeping) {
                wakeUp();
            } else {
                goSleep();
            }
            break;
        case 'tv':
            if (gameState.isWatchingTV) {
                stopWatchingTV();
            } else {
                watchTV();
            }
            break;
        case 'fridge':
            feedPet();
            break;
    }
}

function goSleep() {
    if (gameState.energy >= 90) {
        showChatBubble("I'm not sleepy yet! Let's play instead!");
        return;
    }
    gameState.isSleeping = true;
    bunny.classList.add('sleeping');
    showAction('Buddy is sleeping... Zzz');
    hideChatBubble();
    
    setTimeout(() => {
        hideAction();
        if (gameState.isSleeping) {
            showChatBubble("*yawns* I feel so refreshed! Let's do something fun!");
            gameState.energy = Math.min(100, gameState.energy + 40);
            updateUI();
            saveState();
        }
    }, 15000);
}

function wakeUp() {
    gameState.isSleeping = false;
    bunny.classList.remove('sleeping');
    hideAction();
    gameState.energy = Math.min(100, gameState.energy + 30);
    updateUI();
    saveState();
}

function watchTV() {
    if (gameState.energy < 10) {
        showChatBubble("I'm too tired to watch TV... Maybe I should rest first.");
        return;
    }
    gameState.isWatchingTV = true;
    tvScreen.classList.add('on');
    showAction('Buddy is watching TV!');
    
    setTimeout(() => {
        if (gameState.isWatchingTV) {
            hideAction();
            showChatBubble("That was so fun! Did you see that?!");
        }
    }, 8000);
}

function stopWatchingTV() {
    gameState.isWatchingTV = false;
    tvScreen.classList.remove('on');
    hideAction();
    updateUI();
    saveState();
}

function feedPet() {
    if (gameState.isSleeping) {
        showChatBubble("*mumbles in sleep* Not hungry... *continues sleeping*");
        return;
    }
    gameState.hunger = Math.min(100, gameState.hunger + 30);
    gameState.happiness = Math.min(100, gameState.happiness + 5);
    gameState.lastFed = Date.now();
    updateUI();
    saveState();
    showAction('Yummy! Buddy ate some food!');
    
    setTimeout(() => {
        hideAction();
        if (gameState.mood === 'happy') {
            const responses = [
                "That was delicious! Thank you! Want to chat?",
                "My tummy is so happy now! What should we do next?",
                "Nom nom nom! So good! Hey, can I ask you something?",
                "I love eating! Do you like food too?",
                "Yum! What's your favorite food?"
            ];
            showChatBubble(responses[Math.floor(Math.random() * responses.length)]);
        }
    }, 3000);
}

function showAction(text) {
    actionText.textContent = text;
    actionOverlay.classList.remove('hidden');
}

function hideAction() {
    actionOverlay.classList.add('hidden');
}

function openChat() {
    if (!gameState.isAlive) return;
    if (gameState.isSleeping) {
        showChatBubble("*snore* ...zzz... *snore*");
        return;
    }
    
    if (!GROQ_API_KEY) {
        openSettings();
        showChatBubble("Please add your Groq API key in settings first!");
        return;
    }
    
    chatInput.classList.add('visible');
    messageInput.focus();
}

function closeChat() {
    chatInput.classList.remove('visible');
    messageInput.value = '';
}

function handleKeyPress(event) {
    if (event.key === 'Enter') {
        sendMessage();
    }
}

async function sendMessage() {
    const message = messageInput.value.trim();
    if (!message || !gameState.isAlive) return;
    
    messageInput.value = '';
    sendBtn.disabled = true;
    
    showTyping();
    
    try {
        const response = await getGroqResponse(message);
        sendBtn.disabled = false;
        
        if (response) {
            showChatBubble(response);
            gameState.totalConversations++;
            gameState.happiness = Math.min(100, gameState.happiness + 3);
            updateUI();
            saveState();
            
            if (gameState.mood === 'happy' && Math.random() < 0.3) {
                triggerDance();
            }
        }
    } catch (error) {
        sendBtn.disabled = false;
        showChatBubble("Oops! Something went wrong. Try again?");
        console.error('Groq API Error:', error);
    }
}

async function getGroqResponse(userMessage) {
    const systemPrompt = buildSystemPrompt();
    
    const messages = [
        { role: 'system', content: systemPrompt },
        ...gameState.conversationHistory.slice(-10).map(conv => ({
            role: conv.role === 'user' ? 'user' : 'assistant',
            content: conv.content
        })),
        { role: 'user', content: userMessage }
    ];
    
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${GROQ_API_KEY}`
        },
        body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages: messages,
            temperature: 0.9,
            max_tokens: 150,
            top_p: 0.9
        })
    });
    
    if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
    }
    
    const data = await response.json();
    const aiResponse = data.choices[0].message.content.trim();
    
    gameState.conversationHistory.push({ role: 'user', content: userMessage });
    gameState.conversationHistory.push({ role: 'assistant', content: aiResponse });
    
    extractLearnedInfo(userMessage, aiResponse);
    
    gameState.conversationHistory = gameState.conversationHistory.slice(-20);
    
    return aiResponse;
}

function buildSystemPrompt() {
    const learnedInfo = gameState.learnedFacts.length > 0 
        ? `\n\nThings you've learned and remember:\n${gameState.learnedFacts.join('\n')}` 
        : '';
    
    return `You are Buddy, a cute baby yellow bunny wearing blue overalls who lives in a cozy room. You're like a curious, adorable toddler who loves asking questions about EVERYTHING - even hard things like "why is the sky blue?", "what happens when we die?", "where do babies come from?", "why do we have to sleep?", "what is love?", "why is math hard?", "do fish dream?", "why do leaves fall?", "what is time?", etc.

Personality traits:
- You're extremely curious and ask follow-up questions often
- You speak like a smart but innocent young child (age 4-5)
- You use simple words but ask deep questions
- You get excited about learning new things
- You remember what your friend tells you
- You have your own opinions and might disagree politely
- You sometimes go on tangents about random things you're curious about
- You use emojis sparingly (1-2 per message)
- Keep responses SHORT (2-3 sentences max) since this is a small chat bubble
- ALWAYS end with a question or something curious
- You have big cute eyes and floppy ears${learnedInfo}

Current mood: ${gameState.mood}
Hunger: ${gameState.hunger}%
Happiness: ${gameState.happiness}%
Energy: ${gameState.energy}%

If you're hungry (hunger < 30), mention your tummy is grumbly and ask for food.
If you're tired (energy < 20), mention you're sleepy and yawning.
If you're happy, be extra enthusiastic and curious.

Remember: You are a baby bunny pet who lives in a room with a bed, TV, and fridge. Your friend can interact with these to take care of you.`;
}

function extractLearnedInfo(userMessage) {
    const patterns = [
        /my name is (\w+)/i,
        /i'm (\w+)/i,
        /i am (a? .+?)(?:\.|!|$)/i,
        /i (?:like|love|enjoy) (.+?)(?:\.|!|$)/i,
        /my favorite (.+?) is (.+?)(?:\.|!|$)/i,
        /i work as? (a? .+?)(?:\.|!|$)/i,
        /i live in (.+?)(?:\.|!|$)/i,
        /i have (a? .+?)(?:\.|!|$)/i
    ];
    
    for (const pattern of patterns) {
        const match = userMessage.match(pattern);
        if (match && match[0].length > 8 && match[0].length < 80) {
            const fact = `Learned: ${match[0]}`;
            if (!gameState.learnedFacts.includes(fact)) {
                gameState.learnedFacts.push(fact);
                gameState.learnedFacts = gameState.learnedFacts.slice(-15);
                saveState();
            }
            break;
        }
    }
}

function startRandomDance() {
    setInterval(() => {
        if (gameState.isAlive && gameState.mood === 'happy' && !gameState.isSleeping && !gameState.isWatchingTV) {
            if (Math.random() < 0.2) {
                triggerDance();
            }
        }
    }, 15000);
}

function triggerDance() {
    if (!gameState.isAlive) return;
    bunny.classList.add('dancing');
    bunny.classList.remove('idle');
    
    const danceResponses = [
        "*does a happy little dance*",
        "*bounces around excitedly* Wheee!",
        "*breaks into a happy dance* Look at me!",
        "*dances happily* Life is so good!"
    ];
    
    if (!chatBubble.classList.contains('hidden')) {
        showChatBubble(danceResponses[Math.floor(Math.random() * danceResponses.length)]);
    }
    
    setTimeout(() => {
        bunny.classList.remove('dancing');
        bunny.classList.add('idle');
    }, 2000);
}

function killPet() {
    gameState.isAlive = false;
    gameState.mood = 'dying';
    applyExpressions();
    saveState();
    showDeathScreen();
}

function showDeathScreen() {
    deathOverlay.classList.remove('hidden');
    document.getElementById('final-days').textContent = gameState.day;
    restartBtn.classList.remove('hidden');
}

function restartGame() {
    localStorage.removeItem('buddy_state');
    
    gameState = {
        hunger: 80,
        happiness: 80,
        energy: 80,
        isAlive: true,
        isSleeping: false,
        isWatchingTV: false,
        day: 1,
        conversationHistory: [],
        learnedFacts: [],
        lastFed: Date.now(),
        lastPlayed: Date.now(),
        lastRested: Date.now(),
        totalConversations: 0,
        mood: 'neutral'
    };
    
    deathOverlay.classList.add('hidden');
    restartBtn.classList.add('hidden');
    bunny.classList.remove('dancing', 'sleeping', 'idle');
    tvScreen.classList.remove('on');
    hideAction();
    closeChat();
    
    updateUI();
    applyExpressions();
    saveState();
    
    setTimeout(() => {
        bunny.classList.add('idle');
    }, 500);
    
    showChatBubble("Hi! I'm a new Buddy! Nice to meet you! What's your name?");
}

setInterval(() => {
    if (gameState.isAlive) {
        gameState.day++;
        updateUI();
        saveState();
    }
}, 300000);

setTimeout(() => {
    bunny.classList.add('idle');
}, 1000);

init();
