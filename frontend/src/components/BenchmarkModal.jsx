import React, { useEffect, useRef } from 'react'
import { PROVIDERS } from '../constants'

function LatencyBar({ ms, maxMs, color }) {
  const pct = maxMs > 0 ? Math.min((ms / maxMs) * 100, 100) : 0
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, width: '100%' }}>
      <div style={{ flex: 1, height: 3, background: 'rgba(255,255,255,0.05)', borderRadius: 99, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 99, transition: 'width 1s ease' }} />
      </div>
      <span style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color, width: 40, textAlign: 'right', flexShrink: 0 }}>{ms}ms</span>
    </div>
  )
}

export default function BenchmarkModal({ benchmarkResults, scenarios, selectedProviders, selectedModels, onClose }) {
  const running = Object.keys(benchmarkResults || {}).length === 0

  useEffect(() => {
    const h = e => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [onClose])

  // Build per-scenario rows
  const rows = scenarios.map(s => {
    const cols = selectedProviders.map(pid => {
      const key = `${s.id}:${pid}`
      return { pid, ...((benchmarkResults || {})[key] || { pending: true }) }
    })
    const done = cols.filter(c => c.success && c.latency_ms)
    const winner = done.length > 1 ? done.reduce((a, b) => a.latency_ms < b.latency_ms ? a : b) : null
    return { scenario: s, cols, winner }
  })

  // Scorecard per provider
  const scores = {}
  selectedProviders.forEach(pid => { scores[pid] = { wins: 0, done: 0, totalMs: 0, errors: 0 } })
  rows.forEach(({ cols, winner }) => {
    cols.forEach(c => {
      if (!scores[c.pid]) return
      if (c.success)  { scores[c.pid].done++; scores[c.pid].totalMs += c.latency_ms || 0 }
      if (c.error)    { scores[c.pid].errors++ }
      if (winner?.pid === c.pid) scores[c.pid].wins++
    })
  })

  const champion = selectedProviders.slice().sort((a,b) => (scores[b]?.wins||0) - (scores[a]?.wins||0))[0]
  const maxLatency = Math.max(...rows.flatMap(r => r.cols.map(c => c.latency_ms || 0)), 1)

  return (
    <div onClick={e => { if (e.target === e.currentTarget) onClose() }} style={{
      position: 'fixed', inset: 0, zIndex: 500,
      background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(16px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 20, animation: 'fadeIn 0.2s ease',
    }}>
      <div style={{
        width: '100%', maxWidth: 940, maxHeight: '92vh',
        background: '#060c18', border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: 18, overflow: 'hidden', display: 'flex', flexDirection: 'column',
        boxShadow: '0 40px 100px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,107,43,0.1)',
      }}>

        {/* Header */}
        <div style={{
          padding: '18px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          background: 'linear-gradient(135deg, rgba(255,107,43,0.07) 0%, rgba(245,200,66,0.04) 100%)',
        }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 20 }}>🏁</span>
              <span style={{ fontFamily: 'Syne', fontWeight: 900, fontSize: 20, color: '#f0f6ff', letterSpacing: '-0.5px' }}>
                Benchmark Results
              </span>
              {running && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#ff6b2b', animation: 'pulse 1s infinite' }} />
                  <span style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: '#ff6b2b', letterSpacing: '0.1em' }}>RUNNING</span>
                </div>
              )}
            </div>
            <div style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: '#253d58', marginTop: 4, letterSpacing: '0.08em' }}>
              {scenarios.length} SCENARIOS · {selectedProviders.length} MODELS
            </div>
          </div>
          <button onClick={onClose} style={{
            width: 32, height: 32, borderRadius: 8,
            background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
            color: '#8aaccc', fontSize: 16, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all 0.15s',
          }}
            onMouseEnter={e => { e.currentTarget.style.background='rgba(255,107,43,0.15)'; e.currentTarget.style.color='#ff6b2b' }}
            onMouseLeave={e => { e.currentTarget.style.background='rgba(255,255,255,0.05)'; e.currentTarget.style.color='#8aaccc' }}
          >✕</button>
        </div>

        {/* Provider scorecards */}
        <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          {selectedProviders.map((pid, i) => {
            const p   = PROVIDERS[pid]
            const s   = scores[pid]
            const avg = s.done > 0 ? Math.round(s.totalMs / s.done) : 0
            const isChamp = pid === champion && s.wins > 0

            return (
              <div key={pid} style={{
                flex: 1, padding: '14px 18px',
                borderRight: i < selectedProviders.length - 1 ? '1px solid rgba(255,255,255,0.06)' : 'none',
                background: isChamp ? `${p.bg}` : 'transparent',
                position: 'relative', transition: 'background 0.3s',
              }}>
                {isChamp && (
                  <span style={{ position: 'absolute', top: 10, right: 12, fontSize: 16 }}>🏆</span>
                )}
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
                  <span style={{ fontSize: 18 }}>{p.flag}</span>
                  <div>
                    <div style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 13, color: p.color }}>{p.name}</div>
                    <div style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: '#253d58', marginTop: 1 }}>{selectedModels[pid]}</div>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  {[
                    { l: 'Wins', v: `${s.wins}/${scenarios.length}`, c: '#34d399' },
                    { l: 'Avg', v: avg ? `${avg}ms` : '—', c: '#38bdf8' },
                    { l: 'Errors', v: s.errors, c: s.errors ? '#f87171' : '#1e3050' },
                    { l: 'Rate', v: `${scenarios.length > 0 ? Math.round((s.wins/scenarios.length)*100) : 0}%`, c: p.color },
                  ].map((m, j) => (
                    <div key={j} style={{ padding: '5px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.03)' }}>
                      <div style={{ fontFamily: 'JetBrains Mono', fontSize: 7, color: '#253d58', textTransform: 'uppercase', letterSpacing: '0.12em' }}>{m.l}</div>
                      <div style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: 15, color: m.c, marginTop: 1, animation: 'countUp 0.4s ease' }}>{m.v}</div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        {/* Detailed table */}
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {/* Table head */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: `200px ${selectedProviders.map(() => '1fr').join(' ')}`,
            padding: '8px 16px', gap: 0,
            background: 'rgba(255,255,255,0.02)',
            borderBottom: '1px solid rgba(255,255,255,0.05)',
            position: 'sticky', top: 0, zIndex: 10,
          }}>
            <span style={{ fontFamily: 'JetBrains Mono', fontSize: 7, color: '#1e3050', textTransform: 'uppercase', letterSpacing: '0.14em' }}>Scenario</span>
            {selectedProviders.map(pid => {
              const p = PROVIDERS[pid]
              return (
                <span key={pid} style={{ fontFamily: 'JetBrains Mono', fontSize: 7, color: p.color, textTransform: 'uppercase', letterSpacing: '0.14em', paddingLeft: 10 }}>
                  {p.flag} {p.name}
                </span>
              )
            })}
          </div>

          {rows.map(({ scenario, cols, winner }, idx) => (
            <div key={scenario.id} style={{
              display: 'grid',
              gridTemplateColumns: `200px ${selectedProviders.map(() => '1fr').join(' ')}`,
              padding: '10px 16px', gap: 0, alignItems: 'center',
              borderBottom: '1px solid rgba(255,255,255,0.025)',
              background: idx % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.01)',
              animation: 'fadeIn 0.3s ease',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ fontSize: 12 }}>{scenario.icon}</span>
                <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 11, color: '#8aaccc', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 150 }}>
                  {scenario.title}
                </span>
              </div>

              {cols.map(c => {
                const p = PROVIDERS[c.pid]
                const isWin = winner?.pid === c.pid && cols.filter(x => x.success).length > 1
                return (
                  <div key={c.pid} style={{ paddingLeft: 10 }}>
                    {c.pending ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', border: '1.5px solid #253d58', borderTopColor: '#ff6b2b', animation: 'spin 0.8s linear infinite' }} />
                        <span style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: '#1e3050' }}>queued</span>
                      </div>
                    ) : c.error ? (
                      <span style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: '#f87171' }}>⚠ err</span>
                    ) : c.success ? (
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 3 }}>
                          {isWin && <span style={{ fontSize: 9 }}>🥇</span>}
                          <span style={{ fontFamily: 'JetBrains Mono', fontSize: 9, fontWeight: 700, color: isWin ? p.color : '#4a6a88' }}>
                            {c.latency_ms}ms
                          </span>
                          <span style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: '#1e3050' }}>· {c.tokens}t</span>
                        </div>
                        <LatencyBar ms={c.latency_ms} maxMs={maxLatency} color={isWin ? p.color : '#1e3050'} />
                      </div>
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', border: '1.5px solid #ff6b2b', borderTopColor: 'transparent', animation: 'spin 0.7s linear infinite' }} />
                        <span style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: '#ff6b2b' }}>running</span>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
