import React, { useState, useRef } from 'react'
import { runSTT, runTTS } from '../api'

export default function VoiceScenario({ scenario, selectedProviders, health }) {
  const [recording, setRecording] = useState(false)
  const [sttResults, setSttResults] = useState({})
  const [ttsText, setTtsText] = useState(scenario.prompt)
  const [ttsResults, setTtsResults] = useState({})
  const [ttsLoading, setTtsLoading] = useState({})
  const [sttLoading, setSttLoading] = useState(false)
  const mediaRef = useRef(null)
  const chunksRef = useRef([])

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mr = new MediaRecorder(stream)
      chunksRef.current = []
      mr.ondataavailable = e => chunksRef.current.push(e.data)
      mr.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        setSttLoading(true)
        const providers = selectedProviders.filter(p => ['sarvam', 'openai'].includes(p))
        const results = {}
        await Promise.all(providers.map(async p => {
          try {
            const r = await runSTT({ audioBlob: blob, provider: p })
            results[p] = r
          } catch (e) {
            results[p] = { error: e.message }
          }
        }))
        setSttResults(results)
        setSttLoading(false)
        stream.getTracks().forEach(t => t.stop())
      }
      mr.start()
      mediaRef.current = mr
      setRecording(true)
    } catch (e) {
      alert('Microphone access denied: ' + e.message)
    }
  }

  const stopRecording = () => {
    mediaRef.current?.stop()
    setRecording(false)
  }

  const playTTS = async (provider) => {
    setTtsLoading(prev => ({ ...prev, [provider]: true }))
    try {
      const r = await runTTS({ text: ttsText, provider })
      setTtsResults(prev => ({ ...prev, [provider]: r }))
      // Auto play
      const audio = new Audio(`data:audio/wav;base64,${r.audio_b64}`)
      audio.play()
    } catch (e) {
      setTtsResults(prev => ({ ...prev, [provider]: { error: e.message } }))
    }
    setTtsLoading(prev => ({ ...prev, [provider]: false }))
  }

  const isTTSScene = scenario.id === 'tts_comparison'
  const voiceProviders = selectedProviders.filter(p => ['sarvam', 'openai'].includes(p))

  if (isTTSScene) {
    return (
      <div className="space-y-6">
        <div>
          <label className="block font-mono text-xs text-slate-500 uppercase tracking-widest mb-2">Text to Speak</label>
          <textarea
            value={ttsText}
            onChange={e => setTtsText(e.target.value)}
            rows={3}
            className="w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm text-slate-200 font-devanagari resize-none focus:outline-none focus:border-saffron transition-colors"
          />
        </div>
        <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${voiceProviders.length}, 1fr)` }}>
          {voiceProviders.map(p => {
            const r = ttsResults[p]
            const loading = ttsLoading[p]
            return (
              <div key={p} className="card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold capitalize" style={{
                    color: p === 'sarvam' ? '#ff6b2b' : '#10b981'
                  }}>{p === 'sarvam' ? '🇮🇳 Sarvam Bulbul v2' : '🔊 OpenAI TTS-1'}</span>
                  {r && !r.error && (
                    <span className="font-mono text-xs text-slate-500">{r.latency_ms}ms</span>
                  )}
                </div>
                <button
                  onClick={() => playTTS(p)}
                  disabled={loading || !ttsText}
                  className="btn-primary w-full text-sm"
                  style={p !== 'sarvam' ? { background: '#10b981' } : {}}
                >
                  {loading ? '⏳ Generating…' : r ? '▶️ Play Again' : '🔊 Generate & Play'}
                </button>
                {r?.error && <p className="text-red-400 font-mono text-xs">⚠️ {r.error}</p>}
                {r && !r.error && (
                  <audio controls className="w-full h-8" style={{ filter: 'invert(0.8)' }}>
                    <source src={`data:audio/wav;base64,${r.audio_b64}`} />
                  </audio>
                )}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  // STT scene
  return (
    <div className="space-y-6">
      {/* Record button */}
      <div className="flex flex-col items-center gap-4 py-8 card">
        <button
          onClick={recording ? stopRecording : startRecording}
          className="w-20 h-20 rounded-full flex items-center justify-center text-3xl transition-all duration-200 active:scale-95"
          style={{
            background: recording
              ? 'linear-gradient(135deg, #ef4444, #dc2626)'
              : 'linear-gradient(135deg, #ff6b2b, #f5c842)',
            boxShadow: recording
              ? '0 0 30px rgba(239,68,68,0.5), 0 0 0 8px rgba(239,68,68,0.15)'
              : '0 0 30px rgba(255,107,43,0.4)',
            animation: recording ? 'pulseDot 1s infinite' : 'none',
          }}
        >
          {recording ? '⏹' : '🎤'}
        </button>
        <p className="font-mono text-sm text-slate-400">
          {recording ? '● Recording… click to stop' : 'Click to start recording'}
        </p>
        <p className="font-mono text-xs text-slate-600">
          Hindi mein boliye — fast, slow, accent test kariye
        </p>
      </div>

      {/* STT Results */}
      {sttLoading && (
        <div className="card p-6 flex items-center gap-3">
          <div className="w-4 h-4 rounded-full border-2 border-saffron border-t-transparent animate-spin" />
          <span className="font-mono text-sm text-slate-400">Transcribing with all providers…</span>
        </div>
      )}
      {Object.keys(sttResults).length > 0 && (
        <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${Object.keys(sttResults).length}, 1fr)` }}>
          {Object.entries(sttResults).map(([provider, r]) => (
            <div key={provider} className="card p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold" style={{
                  color: provider === 'sarvam' ? '#ff6b2b' : '#10b981'
                }}>{provider === 'sarvam' ? '🇮🇳 Sarvam Saaras v2' : '🔊 OpenAI Whisper'}</span>
                {r.latency_ms && <span className="font-mono text-xs text-slate-500">{r.latency_ms}ms</span>}
              </div>
              {r.error ? (
                <p className="text-red-400 font-mono text-xs">⚠️ {r.error}</p>
              ) : (
                <p className="font-devanagari text-sm text-slate-200 leading-relaxed">
                  {r.transcript || '(empty)'}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
