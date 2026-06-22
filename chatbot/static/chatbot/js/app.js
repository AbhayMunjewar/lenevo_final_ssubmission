// HealthMate AI — Frontend Logic

const chatWindow   = document.getElementById('chatWindow');
const userInput    = document.getElementById('userInput');
const sendBtn      = document.getElementById('sendBtn');
const typingInd    = document.getElementById('typingIndicator');
const suggestions  = document.getElementById('suggestions');
const topicBtns    = document.querySelectorAll('.topic-btn');
const chips        = document.querySelectorAll('.chip');

let conversationHistory = [];
let currentTopic = 'general';
let firstMessage = true;

const topicPrompts = {
  general:    'Focus on general health and wellness questions.',
  mental:     'Focus on mental health, stress, anxiety, and emotional well-being.',
  nutrition:  'Focus on nutrition, diet, healthy eating, and food-related health.',
  medication: 'Focus on medications, dosage questions, side effects, and drug interactions.',
  emergency:  'Focus on first aid, emergency procedures, and urgent health situations.',
  fitness:    'Focus on fitness, exercise, physical activity, and sports health.',
};

const topicPlaceholders = {
  general:    'Ask me anything about your health...',
  mental:     'How are you feeling? Ask about stress, anxiety, sleep...',
  nutrition:  'Ask about diet, food, nutrition, vitamins...',
  medication: 'Ask about medicines, dosage, side effects...',
  emergency:  'Describe the emergency or ask about first aid...',
  fitness:    'Ask about workouts, exercise, physical health...',
};

// ─── UTILITIES ───────────────────────────────────────────

function getTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getCsrfToken() {
  const cookies = document.cookie.split(';');
  for (let c of cookies) {
    const [key, val] = c.trim().split('=');
    if (key === 'csrftoken') return decodeURIComponent(val);
  }
  return '';
}

function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 120) + 'px';
}

function scrollToBottom() {
  setTimeout(() => {
    chatWindow.scrollTo({ top: chatWindow.scrollHeight, behavior: 'smooth' });
  }, 50);
}

// ─── RENDER MESSAGES ─────────────────────────────────────

function appendMessage(role, text) {
  const isBot = role === 'assistant';

  const msgDiv = document.createElement('div');
  msgDiv.classList.add('message', isBot ? 'bot-message' : 'user-message');

  const avatar = document.createElement('div');
  avatar.classList.add('avatar', isBot ? 'bot-avatar' : 'user-avatar');
  avatar.textContent = isBot ? '💚' : '👤';

  const bubble = document.createElement('div');
  bubble.classList.add('bubble');

  if (isBot && typeof marked !== 'undefined' && typeof DOMPurify !== 'undefined') {
    try {
      // Parse markdown and sanitize HTML to prevent XSS
      const rawHtml = marked.parse(text);
      const cleanHtml = DOMPurify.sanitize(rawHtml);
      
      const mdContainer = document.createElement('div');
      mdContainer.className = 'markdown-content';
      mdContainer.innerHTML = cleanHtml;
      bubble.appendChild(mdContainer);
    } catch (e) {
      console.error('Markdown parsing failed, falling back to plain text:', e);
      text.split('\n').filter(line => line.trim()).forEach(line => {
        const paragraph = document.createElement('p');
        paragraph.textContent = line;
        bubble.appendChild(paragraph);
      });
    }
  } else {
    // Use text nodes for user message or if libraries failed to load
    text.split('\n').filter(line => line.trim()).forEach(line => {
      const paragraph = document.createElement('p');
      paragraph.textContent = line;
      bubble.appendChild(paragraph);
    });
  }

  const time = document.createElement('span');
  time.className = 'msg-time';
  time.textContent = getTime();
  bubble.appendChild(time);

  msgDiv.appendChild(avatar);
  msgDiv.appendChild(bubble);
  chatWindow.appendChild(msgDiv);
  scrollToBottom();
}

// ─── TOPIC SWITCHING ─────────────────────────────────────

topicBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    topicBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentTopic = btn.dataset.topic;
    userInput.placeholder = topicPlaceholders[currentTopic];

    // Add a soft context message
    appendMessage('assistant', `Switched to **${btn.textContent.trim()}** mode. Ask away — I'm ready! 💚`);
    conversationHistory = []; // reset context per topic
  });
});

// ─── SUGGESTION CHIPS ────────────────────────────────────

chips.forEach(chip => {
  chip.addEventListener('click', () => {
    const msg = chip.dataset.msg;
    userInput.value = msg;
    sendMessage();
  });
});

// ─── SEND MESSAGE ─────────────────────────────────────────

async function sendMessage() {
  const text = userInput.value.trim();
  if (!text) return;

  // Hide suggestions on first message
  if (firstMessage) {
    suggestions.style.display = 'none';
    firstMessage = false;
  }

  // Show user message
  appendMessage('user', text);
  conversationHistory.push({ role: 'user', content: text });

  // Clear input
  userInput.value = '';
  userInput.style.height = 'auto';
  sendBtn.disabled = true;

  // Show typing
  typingInd.classList.add('visible');
  scrollToBottom();

  try {
    // Add topic context to system via first user message augmentation
    const messagesWithContext = conversationHistory.map((m, i) => {
      if (i === 0 && m.role === 'user') {
        return { ...m, content: `[Topic: ${topicPrompts[currentTopic]}]\n\n${m.content}` };
      }
      return m;
    });

    const response = await fetch('/api/chat/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRFToken': getCsrfToken(),
      },
      body: JSON.stringify({ messages: messagesWithContext }),
    });

    const data = await response.json();

    typingInd.classList.remove('visible');

    if (response.ok && data.reply) {
      appendMessage('assistant', data.reply);
      conversationHistory.push({ role: 'assistant', content: data.reply });
    } else {
      appendMessage('assistant', `Oops! Something went wrong. ${data.error || 'Please try again.'}`);
    }

  } catch (err) {
    typingInd.classList.remove('visible');
    appendMessage('assistant', 'Connection error. Please check your internet and try again. 🔌');
    console.error('Chat error:', err);
  }

  sendBtn.disabled = false;
  userInput.focus();
}

// ─── INPUT EVENTS ─────────────────────────────────────────

userInput.addEventListener('input', () => {
  autoResize(userInput);
  scrollToBottom();
});

userInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

sendBtn.addEventListener('click', sendMessage);
