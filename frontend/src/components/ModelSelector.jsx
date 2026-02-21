import React, { useState, useRef, useEffect } from 'react'
import { PROVIDERS } from '../constants'

function Dropdown({ provider, selectedModel, onSelect, isDark }) {
  const [open, setOpen] = useState(false)
  const ref = useRef()
  const p = PROVIDERS[provider]
  const current = p.models.find(m => m.id === selectedModel) || p.models[0]

  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const bg = isDark ? '#0a1020' : '#fff'
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'
  const hoverBg = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)'
  const textCol = isDark ? '#c0d4ea' : '#1e293b'

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button onClick={() => setOpen(o => !o)} style={{
        display: 'flex', alignItems: 'center', gap: 4,
        padding: '3px 8px', borderRadius: 5,
        background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
        border: `1px solid ${open ? p.color : border}`,
        fontFamily: 'JetBrains Mono', fontSize: 10, color: isDark ? '#6a8aaa' : '#64748b',
        cursor: 'pointer', transition: 'border-color 0.15s', whiteSpace: 'nowrap',
      }}>
        {current.label}
        <span style={{ fontSize: 7, opacity: 0.5 }}>{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 5px)', left: 0, zIndex: 400,
          background: bg, border: `1px solid ${border}`, borderRadius: 9,
          padding: 4, minWidth: 165, boxShadow: '0 12px 40px rgba(0,0,0,0.35)',
          animation: 'fadeIn 0.12s ease',
        }}>
          {p.models.map(m => (
            <button key={m.id} onClick={() => { onSelect(provider, m.id); setOpen(false) }} style={{
              display: 'block', width: '100%', textAlign: 'left',
              padding: '6px 10px', borderRadius: 6, border: 'none', cursor: 'pointer',
              fontFamily: 'JetBrains Mono', fontSize: 11,
              color: selectedModel === m.id ? p.color : textCol,
              background: selectedModel === m.id ? p.bg : 'transparent',
              transition: 'background 0.1s',
            }}
              onMouseEnter={e => { if (selectedModel !== m.id) e.currentTarget.style.background = hoverBg }}
              onMouseLeave={e => { if (selectedModel !== m.id) e.currentTarget.style.background = 'transparent' }}
            >
              {selectedModel === m.id && '✓ '}{m.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function ModelSelector({ health, selectedProviders, selectedModels, onProviderToggle, onModelSelect, isDark }) {
  const border = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'
  const bg     = isDark ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.02)'
  const muted  = isDark ? '#253d58' : '#94a3b8'

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
      padding: '10px 14px', background: bg,
      border: `1px solid ${border}`, borderRadius: 10,
    }}>
      <span style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: muted, letterSpacing: '0.15em', textTransform: 'uppercase', flexShrink: 0 }}>
        Models
      </span>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', flex: 1 }}>
        {Object.values(PROVIDERS).map(p => {
          const active = selectedProviders.includes(p.id)
          const available = health?.providers?.[p.id]

          return (
            <div key={p.id} style={{
              display: 'flex', alignItems: 'center',
              borderRadius: 7, border: `1px solid ${active ? p.border : border}`,
              background: active ? p.bg : 'transparent',
              opacity: available === false ? 0.3 : 1,
              transition: 'all 0.15s',
            }}>
              <button onClick={() => onProviderToggle(p.id)} style={{
                display: 'flex', alignItems: 'center', gap: 5,
                padding: '4px 9px', border: 'none', background: 'transparent', cursor: 'pointer',
                fontFamily: 'JetBrains Mono', fontWeight: 700, fontSize: 10, letterSpacing: '0.02em',
                color: active ? p.color : muted,
              }}>
                {p.flag} {p.name}
                {active && <span style={{ width: 4, height: 4, borderRadius: '50%', background: p.color, boxShadow: `0 0 4px ${p.color}` }} />}
              </button>

              {active && (
                <div style={{ paddingRight: 7, borderLeft: `1px solid ${p.border}`, paddingLeft: 7 }}>
                  <Dropdown provider={p.id} selectedModel={selectedModels[p.id]} onSelect={onModelSelect} isDark={isDark} />
                </div>
              )}
            </div>
          )
        })}
      </div>

      {selectedProviders.length === 0 && (
        <span style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: '#f87171', letterSpacing: '0.04em' }}>
          ← select a model to run
        </span>
      )}
    </div>
  )
}
