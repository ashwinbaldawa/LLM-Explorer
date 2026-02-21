import React, { useState, useEffect } from 'react'
import ResultCard from './ResultCard'
import VoiceScenario from './VoiceScenario'
import ModelSelector from './ModelSelector'
import { runChat, runCompare } from '../api'
import { PROVIDERS } from '../constants'

export default function ScenarioPanel({ scenario, scenarioState, runMode, selectedProviders, selectedModels, temperature, maxTokens, health, dispatch, isDark }) {
  const [systemPrompt, setSystemPrompt] = useState(scenario.system)
  const [userPrompt, setUserPrompt]     = useState(scenario.prompt)
  const [tempVal, setTempVal]           = useState(temperature)

  useEffect(() => { setSystemPrompt(scenario.system); setUserPrompt(scenario.prompt) }, [scenario.id])

  const isVoice = scenario.category === 'voice'
  const loading = scenarioState?.loading
  const results = scenarioState?.results || {}

  const border    = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'
  const surfaceBg = isDark ? 'rgba(255,255,255,0.02)' : '#fff'
  const inputBg   = isDark ? 'rgba(255,255,255,0.02)' : '#f8fafc'
  const labelCol  = isDark ? '#253d58' : '#94a3b8'
  const textCol   = isDark ? '#d0e4f4' : '#1e293b'

  const toggleProvider = id => dispatch({
    type: 'SET_PROVIDERS',
    payload: selectedProviders.includes(id) ? selectedProviders.filter(p => p !== id) : [...selectedProviders, id]
  })

  const run = async () => {
    if (selectedProviders.length === 0) return
    dispatch({ type: 'SET_SCENARIO_LOADING', id: scenario.id })
    try {
      let totalTokens = 0
      if (runMode === 'compare' && selectedProviders.length > 1) {
        const items = selectedProviders.map(p => ({ provider: p, model: selectedModels[p] }))
        const r = await runCompare({ providers: items, system_prompt: systemPrompt, user_message: userPrompt, temperature: tempVal, max_tokens: maxTokens })
        Object.values(r.results).forEach(res => { if (res.tokens) totalTokens += res.tokens })
        dispatch({ type: 'SET_SCENARIO_RESULT', id: scenario.id, results: r.results, tokens: totalTokens })
      } else {
        const provider = selectedProviders[0]
        const model    = selectedModels[provider]
        const r = await runChat({ provider, model, system_prompt: systemPrompt, user_message: userPrompt, temperature: tempVal, max_tokens: maxTokens })
        totalTokens = r.tokens || 0
        dispatch({ type: 'SET_SCENARIO_RESULT', id: scenario.id, results: { [provider]: r }, tokens: totalTokens })
      }
    } catch (e) {
      dispatch({ type: 'SET_SCENARIO_ERROR', id: scenario.id, error: e.message })
    }
  }

  const displayProviders = runMode === 'compare' ? selectedProviders : [selectedProviders[0]].filter(Boolean)

  const taStyle = {
    width: '100%', background: inputBg,
    border: `1px solid ${border}`, borderRadius: 8,
    padding: '9px 12px', color: textCol, fontSize: 12, lineHeight: 1.7,
    resize: 'vertical', outline: 'none', transition: 'border-color 0.15s',
    fontFamily: 'Noto Sans Devanagari, JetBrains Mono, monospace',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, animation: 'slideIn 0.2s ease' }}>

      {/* Title block */}
      <div style={{ paddingBottom: 4 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
          <span style={{
            fontFamily: 'JetBrains Mono', fontSize: 8, fontWeight: 700, letterSpacing: '0.18em',
            textTransform: 'uppercase', color: '#ff6b2b',
            padding: '2px 7px', borderRadius: 4,
            background: 'rgba(255,107,43,0.1)', border: '1px solid rgba(255,107,43,0.2)',
          }}>{scenario.category}</span>
          <span style={{ color: isDark ? '#1a2d45' : '#e2e8f0', fontSize: 12 }}>·</span>
          <span style={{ fontSize: 14 }}>{scenario.icon}</span>
        </div>
        <h1 style={{
          fontFamily: 'Syne', fontWeight: 900, fontSize: 26,
          letterSpacing: '-0.8px', lineHeight: 1.15,
          color: isDark ? '#f0f6ff' : '#0d1420', margin: 0,
        }}>{scenario.title}</h1>
        <p style={{ fontFamily: 'JetBrains Mono', fontSize: 11, color: labelCol, marginTop: 5, lineHeight: 1.5 }}>
          {scenario.description}
        </p>
      </div>

      {/* Model selector */}
      <ModelSelector
        health={health}
        selectedProviders={selectedProviders}
        selectedModels={selectedModels}
        onProviderToggle={toggleProvider}
        onModelSelect={(p, m) => dispatch({ type: 'SET_MODEL', provider: p, model: m })}
        isDark={isDark}
      />

      {isVoice ? (
        <VoiceScenario scenario={scenario} selectedProviders={selectedProviders} health={health} isDark={isDark} />
      ) : (
        <>
          {/* Prompt inputs */}
          <div style={{ background: surfaceBg, border: `1px solid ${border}`, borderRadius: 10, padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <label style={{ display: 'block', fontFamily: 'JetBrains Mono', fontSize: 8, color: labelCol, textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 6 }}>
                System Prompt
              </label>
              <textarea value={systemPrompt} onChange={e => setSystemPrompt(e.target.value)} rows={3} style={{ ...taStyle, fontSize: 11 }}
                onFocus={e => e.target.style.borderColor = '#ff6b2b'}
                onBlur={e => e.target.style.borderColor = border}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontFamily: 'JetBrains Mono', fontSize: 8, color: labelCol, textTransform: 'uppercase', letterSpacing: '0.15em', marginBottom: 6 }}>
                User Message
              </label>
              <textarea value={userPrompt} onChange={e => setUserPrompt(e.target.value)} rows={6} style={taStyle}
                onFocus={e => e.target.style.borderColor = '#ff6b2b'}
                onBlur={e => e.target.style.borderColor = border}
              />
            </div>

            {/* Run controls */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: labelCol, textTransform: 'uppercase', letterSpacing: '0.1em' }}>Temp</span>
                <input type="range" min="0" max="1" step="0.1" value={tempVal}
                  onChange={e => setTempVal(parseFloat(e.target.value))}
                  style={{ width: 80, accentColor: '#ff6b2b', cursor: 'pointer' }} />
                <span style={{ fontFamily: 'JetBrains Mono', fontSize: 11, color: '#f5c842', fontWeight: 700, width: 24 }}>{tempVal}</span>
              </div>

              <button onClick={run} disabled={loading || selectedProviders.length === 0} style={{
                display: 'flex', alignItems: 'center', gap: 7,
                padding: '8px 20px', borderRadius: 8,
                background: selectedProviders.length === 0
                  ? (isDark ? 'rgba(255,255,255,0.05)' : '#e2e8f0')
                  : 'linear-gradient(135deg, #ff6b2b, #f5a030)',
                color: selectedProviders.length === 0 ? labelCol : '#fff',
                fontFamily: 'Syne', fontWeight: 800, fontSize: 12, letterSpacing: '0.02em',
                border: 'none', cursor: loading || selectedProviders.length === 0 ? 'not-allowed' : 'pointer',
                boxShadow: selectedProviders.length > 0 && !loading ? '0 4px 16px rgba(255,107,43,0.4)' : 'none',
                transition: 'all 0.2s', opacity: loading ? 0.75 : 1,
              }}>
                {loading ? (
                  <><div style={{ width: 12, height: 12, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.4)', borderTopColor: '#fff', animation: 'spin 0.7s linear infinite' }} />running…</>
                ) : (
                  <>▶ {runMode === 'compare' && selectedProviders.length > 1 ? `Compare ${selectedProviders.length}` : 'Run'}</>
                )}
              </button>
            </div>
          </div>

          {scenarioState?.error && (
            <div style={{ padding: '10px 14px', borderRadius: 8, background: 'rgba(248,113,113,0.07)', border: '1px solid rgba(248,113,113,0.2)' }}>
              <p style={{ fontFamily: 'JetBrains Mono', fontSize: 11, color: '#f87171', margin: 0 }}>⚠ {scenarioState.error}</p>
            </div>
          )}

          {(loading || Object.keys(results).length > 0) && displayProviders.length > 0 && (
            <div style={{
              display: 'grid', gap: 12,
              gridTemplateColumns: `repeat(${Math.min(displayProviders.length, 2)}, 1fr)`,
            }}>
              {displayProviders.map(pid => {
                const model = selectedModels[pid]
                const key   = runMode === 'compare' && selectedProviders.length > 1 ? `${pid}:${model}` : pid
                return <ResultCard key={pid} providerId={pid} result={results[key] || results[pid]} loading={loading} isDark={isDark} />
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
