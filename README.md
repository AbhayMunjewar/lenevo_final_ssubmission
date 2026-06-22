# 💚 HealthMate AI — SDG 3: Good Health & Well-Being

An AI-powered health chatbot built as a final project for the UN Sustainable Development Goals (SDG 3).

## 🌍 SDG Alignment
**SDG 3 — Good Health and Well-Being**: Making basic health knowledge accessible to everyone, everywhere, 24/7.

## 🚀 Features
- 💬 AI-powered health Q&A using Groq API (LLaMA 3)
- 🧠 Mental health support
- 💊 Medication information
- 🥗 Nutrition guidance
- 🚨 First aid assistance
- 🏃 Fitness advice
- 🌙 Dark Gen-Z themed UI

## 🛠️ Tech Stack
- **Frontend**: HTML, CSS, JavaScript
- **Backend**: Django (Python)
- **AI**: Groq API (LLaMA 3 8B)

## ⚙️ Setup Instructions

### 1. Clone the repository
```bash
git clone https://github.com/yourusername/healthmate-ai.git
cd healthmate-ai
```

### 2. Install dependencies
```bash
pip install -r requirements.txt
```

### 3. Add your Groq API Key
Keep the key out of the source code. In PowerShell, set it for the current terminal:
```powershell
$env:GROQ_API_KEY = "paste-your-new-key-here"
```

The default model is `llama-3.3-70b-versatile`. To choose another Groq model:
```powershell
$env:GROQ_MODEL = "model-id"
```

### 4. Run the server
```powershell
python manage.py runserver
```

### 5. Open in browser
```
http://127.0.0.1:8000
```

## 📁 Project Structure
```
healthmate/
├── chatbot/
│   ├── templates/chatbot/index.html   # Main UI
│   ├── static/chatbot/
│   │   ├── css/style.css              # Styling
│   │   └── js/app.js                  # Frontend logic
│   ├── views.py                       # Groq API integration
│   └── urls.py
├── healthmate/
│   ├── settings.py
│   └── urls.py
├── manage.py
└── requirements.txt
```

## 🔑 Get a Free Groq API Key
1. Go to [console.groq.com](https://console.groq.com)
2. Sign up for free
3. Create an API key
4. Paste it in `settings.py`

## ⚠️ Disclaimer
HealthMate AI is not a substitute for professional medical advice. Always consult a qualified healthcare provider for medical decisions.

## 👨‍💻 Author
Built for AI Final Project — SDG 3: Good Health & Well-Being
