# 🧭 LLM Explorer

> Compare Indian LLMs side-by-side — 20+ Hindi/Hinglish/Telugu scenarios, benchmark mode, Sarvam AI support.

![Playground screenshot](https://via.placeholder.com/800x400?text=LLM+Explorer+Screenshot)

---

## What is this?

Most LLM evaluation tools are built for English. This one isn't.

LLM Explorer is a self-hosted playground for testing Sarvam AI, OpenAI, Anthropic, and Google models on real Indian language tasks — customer support in Hindi, structured extraction from Hinglish text, code-mixed NER, sentiment analysis, and more.

Two modes:
- **Playground** — Pick a scenario, select models, run side-by-side, compare responses instantly
- **Benchmark** — Queue multiple scenarios, fire all at once, get a winner scorecard with latency + token stats

---

## Features

- 🇮🇳 **Indian language first** — Hindi, Telugu, Hinglish, Devanagari, code-mixed (Tenglish)
- ⚔️ **Side-by-side comparison** — up to 4 models simultaneously
- 🏁 **Benchmark mode** — run N scenarios × M models, scored results with latency bars
- 🎤 **Voice support** — Sarvam Saaras STT vs Whisper, Sarvam Bulbul TTS vs OpenAI TTS
- 🔑 **Partial key support** — works with just one API key, others show as inactive
- 🌙 **Dark/light mode**

---

## Scenarios (20+)

| Category | Scenarios |
|----------|-----------|
| 🗣️ Language | Multilingual Chat, Document Q&A, Structured Extraction, Summarization, Customer Support Bot, Indic Script Output, Code-Mixed Understanding |
| 🧠 Reasoning | Sentiment Analysis, Classification & Routing, NER Extraction, Multi-turn Memory, Math & Reasoning, Decision Making |
| 💻 Coding | Code Generation, Code Explanation, Bug Detection & Fix, Instruction Following |
| ✍️ Creative | Creative Writing, Ad Copy Generator |
| 🎤 Voice | STT Compare, TTS Compare |

---

## Setup

**Requirements:** Python 3.9+, Node.js 18+

```bash
git clone https://github.com/yourusername/llm-explorer
cd llm-explorer
```

### Backend
```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# Edit .env and add your API keys
uvicorn main:app --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`

---

## API Keys

Add to `backend/.env` — at least one required:

```env
SARVAM_API_KEY=your_key_here
OPENAI_API_KEY=your_key_here
ANTHROPIC_API_KEY=your_key_here
GEMINI_API_KEY=your_key_here
```

---

## Stack

| Layer | Tech |
|-------|------|
| Frontend | React 18, Vite |
| Backend | FastAPI, Python |
| State | useReducer (no Redux) |
| Fonts | JetBrains Mono, Syne, Noto Sans Devanagari |

---

## Project Structure

```
llm-explorer/
├── backend/
│   ├── main.py              # FastAPI — /chat, /compare, /stt, /tts, /health
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    └── src/
        ├── App.jsx              # Root, page routing
        ├── constants.js         # Providers, categories, all 20 scenarios
        ├── api.js               # API calls
        ├── store/useStore.js    # Global state
        └── components/
            ├── TopBar.jsx        # Nav, model pills, page tabs
            ├── MainPanel.jsx     # Playground
            ├── BenchmarkPage.jsx # Benchmark
            ├── ResultCard.jsx    # Response display
            └── VoiceScenario.jsx # STT/TTS UI
```

---

## Contributing

PRs welcome. Most useful additions:
- New scenarios (especially regional languages — Bengali, Tamil, Marathi)
- New provider integrations (Mistral, Cohere, local Ollama)
- Export benchmark results to CSV

---

## License

MIT
