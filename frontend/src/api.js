const BASE = '/api'

export const fetchHealth = () => fetch(`${BASE}/health`).then(r=>r.json())

export async function runChat({provider,model,system_prompt,user_message,temperature=0.7,max_tokens=1024}) {
  const r = await fetch(`${BASE}/chat`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({provider,model,system_prompt,user_message,temperature,max_tokens})})
  if(!r.ok){const e=await r.json().catch(()=>({detail:r.statusText}));throw new Error(e.detail||'Request failed')}
  return r.json()
}

export async function runCompare({providers,system_prompt,user_message,temperature=0.7,max_tokens=1024}) {
  const r = await fetch(`${BASE}/compare`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({providers,system_prompt,user_message,temperature,max_tokens})})
  if(!r.ok){const e=await r.json().catch(()=>({detail:r.statusText}));throw new Error(e.detail||'Request failed')}
  return r.json()
}

export async function runSTT({audioBlob,provider='sarvam',language_code='hi-IN'}) {
  const fd = new FormData()
  fd.append('audio',audioBlob,'audio.webm')
  fd.append('provider',provider)
  fd.append('language_code',language_code)
  const r = await fetch(`${BASE}/stt`,{method:'POST',body:fd})
  if(!r.ok){const e=await r.json().catch(()=>({detail:r.statusText}));throw new Error(e.detail||'STT failed')}
  return r.json()
}

export async function runTTS({text,provider='sarvam',language_code='hi-IN',speaker='anushka'}) {
  const r = await fetch(`${BASE}/tts`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,provider,language_code,speaker})})
  if(!r.ok){const e=await r.json().catch(()=>({detail:r.statusText}));throw new Error(e.detail||'TTS failed')}
  return r.json()
}
