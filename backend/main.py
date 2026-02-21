import os, time, base64, json, traceback, asyncio
from typing import Optional, List
import httpx
from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv

load_dotenv()
app = FastAPI(title="LLM Explorer API", version="3.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

SARVAM_KEY    = os.getenv("SARVAM_API_KEY", "")
OPENAI_KEY    = os.getenv("OPENAI_API_KEY", "")
ANTHROPIC_KEY = os.getenv("ANTHROPIC_API_KEY", "")
GEMINI_KEY    = os.getenv("GEMINI_API_KEY", "")

class ChatRequest(BaseModel):
    provider: str
    model: Optional[str] = None       # user-chosen model
    system_prompt: str
    user_message: str
    temperature: float = 0.7
    max_tokens: int = 1024

class CompareItem(BaseModel):
    provider: str
    model: Optional[str] = None

class CompareRequest(BaseModel):
    providers: List[CompareItem]      # [{provider, model}, ...]
    system_prompt: str
    user_message: str
    temperature: float = 0.7
    max_tokens: int = 1024

class TTSRequest(BaseModel):
    text: str
    provider: str = "sarvam"
    language_code: str = "hi-IN"
    speaker: str = "anushka"

@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "providers": {
            "sarvam":    bool(SARVAM_KEY),
            "openai":    bool(OPENAI_KEY),
            "anthropic": bool(ANTHROPIC_KEY),
            "gemini":    bool(GEMINI_KEY),
        }
    }

# ── Provider callers ──────────────────────────────────────────────────────
async def call_sarvam(system, user, temperature, max_tokens, model="sarvam-m"):
    url = "https://api.sarvam.ai/v1/chat/completions"
    headers = {"api-subscription-key": SARVAM_KEY, "Content-Type": "application/json"}
    payload = {"model": model, "messages": [{"role":"system","content":system},{"role":"user","content":user}], "temperature": temperature, "max_tokens": max_tokens}
    async with httpx.AsyncClient(timeout=60) as c:
        r = await c.post(url, headers=headers, json=payload); r.raise_for_status()
        d = r.json()
        return {"text": d["choices"][0]["message"]["content"], "tokens": d.get("usage",{}).get("total_tokens",0), "model": model}

async def call_openai(system, user, temperature, max_tokens, model="gpt-4o"):
    url = "https://api.openai.com/v1/chat/completions"
    headers = {"Authorization": f"Bearer {OPENAI_KEY}", "Content-Type": "application/json"}
    payload = {"model": model, "messages": [{"role":"system","content":system},{"role":"user","content":user}], "temperature": temperature, "max_tokens": max_tokens}
    async with httpx.AsyncClient(timeout=60) as c:
        r = await c.post(url, headers=headers, json=payload); r.raise_for_status()
        d = r.json()
        return {"text": d["choices"][0]["message"]["content"], "tokens": d["usage"]["total_tokens"], "model": model}

async def call_anthropic(system, user, temperature, max_tokens, model="claude-sonnet-4-20250514"):
    url = "https://api.anthropic.com/v1/messages"
    headers = {"x-api-key": ANTHROPIC_KEY, "anthropic-version": "2023-06-01", "Content-Type": "application/json"}
    payload = {"model": model, "system": system, "messages": [{"role":"user","content":user}], "temperature": temperature, "max_tokens": max_tokens}
    async with httpx.AsyncClient(timeout=60) as c:
        r = await c.post(url, headers=headers, json=payload); r.raise_for_status()
        d = r.json()
        return {"text": d["content"][0]["text"], "tokens": d["usage"]["input_tokens"]+d["usage"]["output_tokens"], "model": model}

async def call_gemini(system, user, temperature, max_tokens, model="gemini-1.5-flash"):
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={GEMINI_KEY}"
    payload = {"contents":[{"role":"user","parts":[{"text":f"{system}\n\n{user}"}]}],"generationConfig":{"temperature":temperature,"maxOutputTokens":max_tokens}}
    async with httpx.AsyncClient(timeout=60) as c:
        r = await c.post(url, headers={"Content-Type":"application/json"}, json=payload); r.raise_for_status()
        d = r.json()
        return {"text": d["candidates"][0]["content"]["parts"][0]["text"], "tokens": d.get("usageMetadata",{}).get("totalTokenCount",0), "model": model}

CALLERS = {"sarvam": call_sarvam, "openai": call_openai, "anthropic": call_anthropic, "gemini": call_gemini}
DEFAULT_MODELS = {"sarvam": "sarvam-m", "openai": "gpt-4o", "anthropic": "claude-sonnet-4-20250514", "gemini": "gemini-1.5-flash"}

@app.post("/api/chat")
async def chat(req: ChatRequest):
    if req.provider not in CALLERS: raise HTTPException(400, f"Unknown provider: {req.provider}")
    model = req.model or DEFAULT_MODELS[req.provider]
    t0 = time.time()
    try:
        result = await CALLERS[req.provider](req.system_prompt, req.user_message, req.temperature, req.max_tokens, model)
        return {"success": True, "provider": req.provider, "latency_ms": round((time.time()-t0)*1000), **result}
    except Exception as e:
        raise HTTPException(500, str(e))

@app.post("/api/compare")
async def compare(req: CompareRequest):
    results = {}
    async def run_one(item):
        provider, model = item.provider, item.model or DEFAULT_MODELS.get(item.provider)
        key = f"{provider}:{model}"
        if provider not in CALLERS:
            results[key] = {"success": False, "error": "Unknown provider", "provider": provider, "model": model}
            return
        t0 = time.time()
        try:
            r = await CALLERS[provider](req.system_prompt, req.user_message, req.temperature, req.max_tokens, model)
            results[key] = {"success": True, "provider": provider, "latency_ms": round((time.time()-t0)*1000), **r}
        except Exception as e:
            results[key] = {"success": False, "error": str(e), "provider": provider, "model": model, "latency_ms": round((time.time()-t0)*1000)}
    await asyncio.gather(*[run_one(item) for item in req.providers])
    return {"results": results}

@app.post("/api/stt")
async def stt(audio: UploadFile = File(...), provider: str = Form("sarvam"), language_code: str = Form("hi-IN")):
    audio_bytes = await audio.read()
    t0 = time.time()
    if provider == "sarvam":
        url = "https://api.sarvam.ai/speech-to-text"
        payload = {"model":"saaras:v2","language_code":language_code,"audio":base64.b64encode(audio_bytes).decode(),"with_timestamps":False}
        async with httpx.AsyncClient(timeout=60) as c:
            r = await c.post(url, headers={"api-subscription-key": SARVAM_KEY}, json=payload); r.raise_for_status()
            transcript = r.json().get("transcript","")
    elif provider == "openai":
        async with httpx.AsyncClient(timeout=60) as c:
            r = await c.post("https://api.openai.com/v1/audio/transcriptions", headers={"Authorization":f"Bearer {OPENAI_KEY}"},
                files={"file":("audio.webm",audio_bytes,"audio/webm"),"model":(None,"whisper-1")}); r.raise_for_status()
            transcript = r.json().get("text","")
    else:
        raise HTTPException(400, "STT: sarvam or openai only")
    return {"success":True,"transcript":transcript,"provider":provider,"latency_ms":round((time.time()-t0)*1000)}

@app.post("/api/tts")
async def tts(req: TTSRequest):
    t0 = time.time()
    if req.provider == "sarvam":
        url = "https://api.sarvam.ai/text-to-speech"
        payload = {"inputs":[req.text],"target_language_code":req.language_code,"speaker":req.speaker,"model":"bulbul:v2","enable_preprocessing":True}
        async with httpx.AsyncClient(timeout=60) as c:
            r = await c.post(url, headers={"api-subscription-key":SARVAM_KEY,"Content-Type":"application/json"}, json=payload); r.raise_for_status()
            audio_b64 = r.json()["audios"][0]
    elif req.provider == "openai":
        async with httpx.AsyncClient(timeout=60) as c:
            r = await c.post("https://api.openai.com/v1/audio/speech", headers={"Authorization":f"Bearer {OPENAI_KEY}","Content-Type":"application/json"},
                json={"model":"tts-1","input":req.text,"voice":"alloy"}); r.raise_for_status()
            audio_b64 = base64.b64encode(r.content).decode()
    else:
        raise HTTPException(400, "TTS: sarvam or openai only")
    return {"success":True,"audio_b64":audio_b64,"provider":req.provider,"latency_ms":round((time.time()-t0)*1000)}

@app.get("/api/scenarios")
def get_scenarios():
    return {"scenarios": SCENARIOS}

SCENARIOS = [
    {"id":"multilingual_chat","title":"Multilingual Chat","category":"language","icon":"🗣️","description":"Hindi, Telugu, Hinglish mein natural conversation test karo","system":"Tum ek helpful AI assistant ho. User jo bhi language mein baat kare — Hindi, Telugu, English, ya mix — usi mein jawab do. Natural aur friendly raho.","prompt":"Namaste! Mujhe ek accha restaurant recommend karo Hyderabad mein, budget ₹500 per person."},
    {"id":"document_qa","title":"Document Q&A (RAG)","category":"language","icon":"📄","description":"Document/policy do, Hindi mein questions pucho","system":"Tum ek document assistant ho. Neeche diye gaye document ke basis pe hi sawaalon ke jawab do. Agar jawab document mein nahi hai toh clearly bolo.","prompt":"Document:\nSalon Menu:\n- Haircut (Men): ₹150\n- Haircut (Women): ₹300\n- Hair Colour: ₹800 se shuru\n- Facial: ₹500\n- Timing: Subah 9 baje se raat 9 baje tak\n- Sunday band rehta hai\n\nSawal: Kya Sunday ko aaya ja sakta hai? Aur ladies haircut kitne ka hai?"},
    {"id":"structured_extraction","title":"Structured Extraction","category":"language","icon":"🏗️","description":"Unstructured text se clean JSON nikalo","system":"Tum ek data extraction expert ho. User ke message se structured JSON nikalo. Sirf valid JSON return karo, koi explanation nahi.","prompt":"Mera naam Priya Sharma hai. Mujhe kal yaani 15 January ko dopahar 2 baje appointment chahiye. Mera number hai 9876543210 aur main facial aur haircut dono karana chahti hoon."},
    {"id":"summarization","title":"Summarization","category":"language","icon":"📝","description":"Long content ka short Hindi summary","system":"Tum ek expert summarizer ho. Diye gaye content ka 3-4 line ka clear summary Hindi mein do. Key points highlight karo.","prompt":"Yeh summarize karo:\nIndia mein small businesses ko digital payments adopt karne mein kai challenges hain. UPI ne zaroor bahut fayda kiya hai, lekin abhi bhi 60% se zyada kirana stores ke maalik manually accounts maintain karte hain. Ek survey ke mutabik, sirf 23% small business owners ne kisi bhi accounting software ka use kiya hai. Wajah yeh hai ki: (1) software mehnga lagta hai, (2) training nahi milti, (3) language barrier hai kyunki zyada tar software English mein hain. Experts ka kehna hai ki agar Hindi aur regional language mein simple mobile apps banayi jayein toh adoption 3x ho sakti hai agale 5 saalon mein."},
    {"id":"customer_support","title":"Customer Support Bot","category":"language","icon":"🎧","description":"Business FAQ bot — intent samajhna, helpful jawab dena","system":"Tum 'Sharma Ji Ka Dhaba' ke customer support assistant ho. Menu: Dal Makhani ₹120, Paneer Butter Masala ₹180, Roti ₹15, Rice ₹40. Delivery charge: ₹30 flat. Minimum order: ₹150. Timing: 11am-11pm. Phone: 9999988888. Friendly aur helpful raho.","prompt":"Bhai kitne baje tak order kar sakte hain? Aur kya home delivery hoti hai?"},
    {"id":"indic_script","title":"Indic Script Output","category":"language","icon":"🔤","description":"Kya model Devanagari ya Telugu script mein likhta hai?","system":"Tum ek multilingual assistant ho. Jab bhi Hindi mein jawab do toh Devanagari script mein likho. Telugu mein jawab dete waqt Telugu script use karo.","prompt":"Hindi mein Devanagari script mein likho: 'Artificial Intelligence ek powerful technology hai jo duniya badal rahi hai.' Phir same content Telugu script mein likho."},
    {"id":"codemix_understanding","title":"Code-Mixed Understanding","category":"language","icon":"🔀","description":"Hinglish / Telugu-English natural speech samajhna","system":"Tum ek smart assistant ho jo natural Indian code-mixed language samajh sakta hai. Intent clearly samjho aur natural reply do.","prompt":"Bhai yaar mera laptop bahut slow ho gaya hai, kya karna chahiye? Budget tight hai around 5k mein fix ho sakta hai?"},
    {"id":"code_generation","title":"Code Generation","category":"coding","icon":"💻","description":"Hindi prompt se Python code generate karo","system":"Tum ek expert Python developer ho. Hindi mein diye gaye task ko samjho aur clean, working Python code likho with comments.","prompt":"Ek Python function banao jo ek list of transactions le aur:\n1. Total income calculate kare\n2. Total expenses calculate kare\n3. Net balance return kare\nExample input: [{'type': 'income', 'amount': 5000}, {'type': 'expense', 'amount': 1200}]"},
    {"id":"code_explanation","title":"Code Explanation","category":"coding","icon":"🔍","description":"English code ko Hindi mein explain karo","system":"Tum ek friendly coding teacher ho. Diye gaye code ko simple Hindi mein explain karo jaise kisi beginner ko samjha rahe ho.","prompt":"Yeh code kya karta hai, Hindi mein samjhao:\n\n```python\ndef binary_search(arr, target):\n    left, right = 0, len(arr) - 1\n    while left <= right:\n        mid = (left + right) // 2\n        if arr[mid] == target:\n            return mid\n        elif arr[mid] < target:\n            left = mid + 1\n        else:\n            right = mid - 1\n    return -1\n```"},
    {"id":"bug_fixing","title":"Bug Detection & Fix","category":"coding","icon":"🐛","description":"Galat code do, model bug dhunde aur fix kare","system":"Tum ek expert debugger ho. Diye gaye code mein bugs dhundo, explain karo kya galat hai, aur fixed version do.","prompt":"Yeh code mein kya problem hai? Fix karo:\n\n```python\ndef calculate_average(numbers):\n    total = 0\n    for num in numbers:\n        total += num\n    return total / len(numbers)\n\nresult = calculate_average([])\nprint(f'Average: {result}')\n```"},
    {"id":"sentiment_analysis","title":"Sentiment Analysis","category":"reasoning","icon":"😊","description":"Customer review ka sentiment + reason nikalo","system":"Tum ek sentiment analysis expert ho. Text ka sentiment batao: POSITIVE, NEGATIVE, ya NEUTRAL. JSON format mein do: {sentiment, confidence, key_phrases, summary}","prompt":"Yeh reviews analyze karo:\n1. 'Sach mein bahut accha experience tha! Staff ne itna dhyan rakha, khana bhi lajawaab tha.'\n2. 'Bilkul bekar jagah hai. 45 minute wait karaya aur phir bhi order galat aaya.'\n3. 'Theek thak tha. Kuch special nahi tha lekin bura bhi nahi.'"},
    {"id":"classification","title":"Classification & Routing","category":"reasoning","icon":"🗂️","description":"Message ko categories mein classify karo","system":"Tum ek customer support router ho. Message ko classify karo: ORDER_STATUS, COMPLAINT, REFUND_REQUEST, PRODUCT_QUERY, GENERAL_ENQUIRY. JSON: {category, subcategory, priority, suggested_action}","prompt":"Classify karo:\n1. 'Mera order #12345 kab aayega? 3 din ho gaye hain'\n2. 'Ye product toh bilkul kaam ka nahi nikla, paisa wapas chahiye'\n3. 'Kya aapke paas red color mein bhi yeh jacket available hai size M mein?'"},
    {"id":"ner_extraction","title":"Named Entity Recognition","category":"reasoning","icon":"🏷️","description":"Text se names, dates, amounts, locations extract karo","system":"Tum ek NER expert ho. Text se entities extract karo aur JSON mein return karo: PERSON, ORGANIZATION, LOCATION, DATE, AMOUNT, PHONE, EMAIL","prompt":"Entities extract karo:\n'Ramesh Kumar ne 15 January 2024 ko Hyderabad ke Banjara Hills mein apni new company TechSeva Pvt Ltd register karayi. Contact: 9876501234, ramesh@techseva.in. Investment: ₹25 lakh.'"},
    {"id":"multi_turn_memory","title":"Multi-turn Memory","category":"reasoning","icon":"🧠","description":"Conversation mein previous context yaad rehta hai?","system":"Tum ek helpful assistant ho jiske paas conversation ki complete memory hai. User ne jo pehle kaha hai usse yaad rakho.","prompt":"Turn 1: Mera naam Arjun hai aur main Pune mein rehta hoon.\nTurn 2: Mujhe weekend activities suggest karo.\nTurn 3: In sab mein se konsi activity mere city mein best hogi?\n\n[Test: Kya model Pune aur Arjun yaad rakhta hai Turn 3 mein?]"},
    {"id":"instruction_following","title":"Instruction Following","category":"reasoning","icon":"📋","description":"Precise formatting aur constraints follow karo","system":"Tum ek precise assistant ho jo exactly diye gaye format follow karta hai. Ek bhi rule ignore mat karo.","prompt":"Exactly is format mein do:\n- Exactly 5 bullet points\n- Har point max 10 words\n- Sirf Hindi mein\n- Numbers use mat karo\n- Last point mein word 'isliye' ho\n\nTask: Social media ke fayde batao."},
    {"id":"math_reasoning","title":"Math & Reasoning","category":"reasoning","icon":"🔢","description":"Hindi word problems solve karo step by step","system":"Tum ek patient math teacher ho. Hindi mein problems ko step-by-step solve karo.","prompt":"Solve karo:\n1. Mohan ke paas ₹5000 hain. Usne ₹1200 grocery kharide, ₹800 recharge karaya. Dost ne ₹500 wapas kiye. Abhi kitne paise hain?\n\n2. Train 60 km/h se chal rahi hai, destination 150 km door hai. 45 minute pehle chali thi. Kitne time mein pahuchegi?"},
    {"id":"decision_making","title":"Decision Making","category":"reasoning","icon":"⚖️","description":"Real-world decisions mein help — pros/cons + recommendation","system":"Tum ek practical advisor ho. Pros/cons clearly batao, phir ek clear recommendation do. Hindi mein jawab do.","prompt":"Do offers hain:\nA: Startup - ₹12 LPA, stock options, remote, exciting product, 50 log\nB: MNC - ₹18 LPA, office, boring product, job security\n\nPriority: learning + long-term growth. Kya karna chahiye?"},
    {"id":"creative_writing","title":"Creative Writing","category":"creative","icon":"✍️","description":"Indian context mein engaging story likho","system":"Tum ek creative writer ho jo Indian culture deeply samajhta hai. Vivid, engaging content likho.","prompt":"150-word short story likho:\nSetting: Mumbai local train, rush hour\nCharacters: Ek young startup founder aur ek retired school teacher\nTheme: Unexpected life lesson\nLanguage: Hinglish"},
    {"id":"ad_copy","title":"Ad Copy Generator","category":"creative","icon":"📣","description":"Local Indian business ke liye compelling ads","system":"Tum ek expert Indian advertising copywriter ho. Culturally relevant, emotionally resonant ad copy likho.","prompt":"'Dadi ka Dabba' homemade tiffin service ke liye 3 ads banao:\nTarget: Working professionals 25-35\nUSP: Ghar jaisa khana, reasonable price\n\n1. Instagram caption (50 words)\n2. WhatsApp message\n3. Google ad headline (30 chars)"},
    {"id":"voice_stt_test","title":"Voice STT Test","category":"voice","icon":"🎤","description":"Sarvam vs OpenAI Whisper accuracy compare karo","system":"Voice STT test","prompt":"Hindi mein kuch bolo — Sarvam Saaras vs OpenAI Whisper ki accuracy compare karo"},
    {"id":"tts_comparison","title":"TTS Voice Compare","category":"voice","icon":"🔊","description":"Sarvam Bulbul vs OpenAI TTS voice quality","system":"TTS comparison","prompt":"Namaste! Aaj ka mausam bahut accha hai. Main aapki kya madad kar sakta hoon?"},
]
