import React, { useState } from 'react'
import { PROVIDERS } from '../constants'

export default function ResultCard({ providerId, result, loading, isDark }) {
  const [copied, setCopied] = useState(false)
  const p = PROVIDERS[providerId]
  if (!p) return null

  const copy = () => {
    navigator.clipboard.writeText(result?.text || '')
    setCopied(true)
    setTimeout(() => setCopied(false), 1400)
  }

  const cardBg  = isDark ? 'rgba(255,255,255,0.02)' : '#fff'
  const border  = isDark ? `1px solid ${p.border}` : `1px solid ${p.color}22`
  const mutedCol = isDark ? '#253d58' : '#94a3b8'
  const textCol  = isDark ? '#d0e4f4' : '#1e293b'

  return (
    <div style={{
      borderRadius: 12, border,
      background: cardBg,
      overflow: 'hidden', display: 'flex', flexDirection: 'column',
      animation: 'slideUp 0.25s ease',
    }}>
      {/* Card header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '8px 12px',
        borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)'}`,
        background: isDark ? p.bg : `${p.color}08`,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <span style={{ fontSize: 16 }}>{p.flag}</span>
          <div>
            <div style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 12, color: p.color }}>{p.label || p.name}</div>
            <div style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: mutedCol, marginTop: 1 }}>{result?.model || p.defaultModel}</div>
          </div>
        </div>

        {result && !result.error && (
          <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
            {[
              { val: `${result.latency_ms}ms`, color: result.latency_ms < 1000 ? '#34d399' : result.latency_ms < 3000 ? '#f5c842' : '#f87171' },
              { val: `${result.tokens}t`, color: p.color },
            ].map((m, i) => (
              <span key={i} style={{
                fontFamily: 'JetBrains Mono', fontSize: 9, fontWeight: 700,
                color: m.color, padding: '2px 6px', borderRadius: 4,
                background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
                border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`,
              }}>{m.val}</span>
            ))}
          </div>
        )}
      </div>

      {/* Content */}
      <div style={{ flex: 1, padding: '12px 14px', minHeight: 100, position: 'relative' }}>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {[100, 82, 65, 48].map((w, i) => (
              <div key={i} style={{
                height: 10, borderRadius: 5, width: `${w}%`,
                background: isDark
                  ? 'linear-gradient(90deg, #0d1a2e 25%, #132033 50%, #0d1a2e 75%)'
                  : 'linear-gradient(90deg, #e8f0f8 25%, #d8e8f4 50%, #e8f0f8 75%)',
                backgroundSize: '400% 100%',
                animation: 'shimmer 1.4s infinite',
                animationDelay: `${i * 0.12}s`,
              }} />
            ))}
          </div>
        ) : result?.error ? (
          <div style={{ display: 'flex', gap: 8 }}>
            <span style={{ color: '#f87171', fontSize: 14 }}>⚠</span>
            <p style={{ fontFamily: 'JetBrains Mono', fontSize: 11, color: '#f87171', lineHeight: 1.6 }}>{result.error}</p>
          </div>
        ) : result?.text ? (
          <div style={{ position: 'relative' }}>
            <pre style={{
              fontFamily: 'Noto Sans Devanagari, JetBrains Mono, monospace',
              fontSize: 12, color: textCol, whiteSpace: 'pre-wrap', lineHeight: 1.75, margin: 0,
              paddingRight: 50,
            }}>{result.text}</pre>
            <button onClick={copy} style={{
              position: 'absolute', top: 0, right: 0,
              padding: '3px 8px', borderRadius: 5,
              background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)',
              border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}`,
              fontFamily: 'JetBrains Mono', fontSize: 9, color: copied ? '#34d399' : mutedCol,
              cursor: 'pointer', transition: 'color 0.2s',
            }}>
              {copied ? '✓ copied' : 'copy'}
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 80, gap: 6, color: mutedCol }}>
            <span style={{ fontSize: 20 }}>⏳</span>
            <span style={{ fontFamily: 'JetBrains Mono', fontSize: 9, letterSpacing: '0.1em', textTransform: 'uppercase' }}>waiting</span>
          </div>
        )}
      </div>
    </div>
  )
}
