import React, { useState } from 'react'
import { PROVIDERS, SCENARIOS, CATEGORIES } from '../constants'

function LatencyBar({ ms, maxMs, color }) {
  const pct = maxMs > 0 ? Math.min((ms / maxMs) * 100, 100) : 0
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div style={{ flex: 1, height: 3, background: 'rgba(128,128,128,0.12)', borderRadius: 99, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: color, borderRadius: 99, transition: 'width 0.9s ease' }} />
      </div>
      <span style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color, width: 38, textAlign: 'right', flexShrink: 0 }}>{ms}ms</span>
    </div>
  )
}

export default function BenchmarkPage({
  benchmarkSelected, benchmarkResults, selectedProviders, selectedModels,
  isDark, onToggleBenchmark, onRunBenchmark, benchmarkRunning,
}) {
  const [filterCat, setFilterCat] = useState('all')

  const border  = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'
  const surface = isDark ? '#05080e' : '#f8fafc'
  const muted   = isDark ? '#253d58' : '#94a3b8'
  const text    = isDark ? '#b0c8e4' : '#334155'

  const filtered   = filterCat === 'all' ? SCENARIOS : SCENARIOS.filter(s => s.cat === filterCat)
  const queued     = SCENARIOS.filter(s => benchmarkSelected.includes(s.id))
  const hasResults = Object.keys(benchmarkResults || {}).length > 0
  const totalJobs  = benchmarkSelected.length * selectedProviders.length

  // Compute scores
  const scores = {}
  selectedProviders.forEach(pid => { scores[pid] = { wins: 0, done: 0, totalMs: 0, errors: 0 } })
  const maxLatency = Math.max(1, ...queued.flatMap(s =>
    selectedProviders.map(pid => benchmarkResults?.[`${s.id}:${pid}`]?.latency_ms || 0)
  ))
  queued.forEach(s => {
    const cols   = selectedProviders.map(pid => ({ pid, ...((benchmarkResults || {})[`${s.id}:${pid}`] || {}) }))
    const done   = cols.filter(c => c.success && c.latency_ms)
    const winner = done.length > 1 ? done.reduce((a, b) => a.latency_ms < b.latency_ms ? a : b) : null
    cols.forEach(c => {
      if (!scores[c.pid]) return
      if (c.success) { scores[c.pid].done++; scores[c.pid].totalMs += c.latency_ms || 0 }
      if (c.error)   scores[c.pid].errors++
      if (winner?.pid === c.pid) scores[c.pid].wins++
    })
  })
  const champion = [...selectedProviders].sort((a, b) => (scores[b]?.wins || 0) - (scores[a]?.wins || 0))[0]

  // Progress
  const doneCount = Object.keys(benchmarkResults || {}).filter(k => benchmarkResults[k]?.success !== undefined).length

  return (
    <div style={{ display: 'flex', height: '100%', overflow: 'hidden' }}>

      {/* ─── LEFT PANEL: scenario selector ─── */}
      <div style={{
        width: 272, flexShrink: 0, borderRight: `1px solid ${border}`,
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
        background: surface,
      }}>

        {/* Header */}
        <div style={{ padding: '14px 14px 10px', borderBottom: `1px solid ${border}` }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: 13, color: isDark ? '#f0f6ff' : '#0d1420' }}>
              Select Scenarios
            </span>
            <div style={{ display: 'flex', gap: 3 }}>
              <button onClick={() => onToggleBenchmark({ mode: 'all', ids: filtered.map(s => s.id) })} style={{
                padding: '2px 7px', borderRadius: 4, border: `1px solid ${border}`,
                fontFamily: 'JetBrains Mono', fontSize: 8, color: muted,
                background: 'transparent', cursor: 'pointer',
              }}>all</button>
              <button onClick={() => onToggleBenchmark({ mode: 'none' })} style={{
                padding: '2px 7px', borderRadius: 4, border: `1px solid ${border}`,
                fontFamily: 'JetBrains Mono', fontSize: 8, color: muted,
                background: 'transparent', cursor: 'pointer',
              }}>none</button>
            </div>
          </div>

          {/* Category filter */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
            {[{ id: 'all', label: 'All', icon: '⬡' }, ...CATEGORIES].map(cat => (
              <button key={cat.id} onClick={() => setFilterCat(cat.id)} style={{
                padding: '2px 7px', borderRadius: 4, cursor: 'pointer',
                fontFamily: 'JetBrains Mono', fontSize: 8, fontWeight: filterCat === cat.id ? 700 : 400,
                background: filterCat === cat.id ? 'rgba(255,107,43,0.12)' : 'transparent',
                color: filterCat === cat.id ? '#ff6b2b' : muted,
                border: `1px solid ${filterCat === cat.id ? 'rgba(255,107,43,0.3)' : 'transparent'}`,
                transition: 'all 0.1s',
              }}>{cat.icon} {cat.label}</button>
            ))}
          </div>
        </div>

        {/* List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '4px 0' }}>
          {filtered.map(s => {
            const checked    = benchmarkSelected.includes(s.id)
            const hasResult  = selectedProviders.some(pid => benchmarkResults?.[`${s.id}:${pid}`])
            return (
              <label key={s.id} style={{
                display: 'flex', alignItems: 'center', gap: 9,
                padding: '7px 12px', cursor: 'pointer',
                borderLeft: `2px solid ${checked ? '#ff6b2b' : 'transparent'}`,
                background: checked ? (isDark ? 'rgba(255,107,43,0.05)' : 'rgba(255,107,43,0.04)') : 'transparent',
                transition: 'all 0.1s',
              }}>
                {/* Custom checkbox */}
                <div onClick={() => onToggleBenchmark({ mode: 'toggle', id: s.id })} style={{
                  width: 13, height: 13, borderRadius: 3, flexShrink: 0,
                  border: `1.5px solid ${checked ? '#ff6b2b' : (isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.16)')}`,
                  background: checked ? '#ff6b2b' : 'transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'all 0.12s',
                  boxShadow: checked ? '0 0 5px rgba(255,107,43,0.4)' : 'none',
                }}>
                  {checked && <span style={{ fontSize: 8, color: '#fff', fontWeight: 900, lineHeight: 1 }}>✓</span>}
                </div>

                <span style={{ fontSize: 12, flexShrink: 0 }}>{s.icon}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontFamily: 'Syne', fontWeight: 600, fontSize: 11,
                    color: checked ? (isDark ? '#fff' : '#0d1420') : text,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>{s.title}</div>
                  <div style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: muted, marginTop: 1, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{s.cat}</div>
                </div>

                {hasResult && <span style={{ fontSize: 9, color: '#34d399', flexShrink: 0 }}>✓</span>}
              </label>
            )
          })}
        </div>

        {/* Run button + count */}
        <div style={{ padding: '10px 12px', borderTop: `1px solid ${border}` }}>
          {totalJobs > 0 && (
            <div style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: muted, textAlign: 'center', marginBottom: 7 }}>
              {benchmarkSelected.length} scenarios × {selectedProviders.length} models
              <span style={{ color: '#ff6b2b', fontWeight: 700 }}> = {totalJobs} runs</span>
            </div>
          )}

          {/* Progress bar when running */}
          {benchmarkRunning && totalJobs > 0 && (
            <div style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                <span style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: '#ff6b2b' }}>Running…</span>
                <span style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: muted }}>{doneCount}/{totalJobs}</span>
              </div>
              <div style={{ height: 3, background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)', borderRadius: 99 }}>
                <div style={{
                  height: '100%', borderRadius: 99,
                  width: `${totalJobs > 0 ? (doneCount / totalJobs) * 100 : 0}%`,
                  background: 'linear-gradient(90deg, #ff6b2b, #f5c842)',
                  transition: 'width 0.4s ease',
                  boxShadow: '0 0 6px rgba(255,107,43,0.5)',
                }} />
              </div>
            </div>
          )}

          <button onClick={onRunBenchmark}
            disabled={benchmarkSelected.length === 0 || selectedProviders.length === 0 || benchmarkRunning}
            style={{
              width: '100%', padding: '9px 0', borderRadius: 9, border: 'none',
              background: benchmarkSelected.length === 0 || selectedProviders.length === 0
                ? (isDark ? 'rgba(255,255,255,0.05)' : '#e8edf2')
                : 'linear-gradient(135deg,#ff6b2b,#f5a030)',
              color: benchmarkSelected.length === 0 ? muted : '#fff',
              fontFamily: 'Syne', fontWeight: 800, fontSize: 13,
              cursor: benchmarkSelected.length === 0 || benchmarkRunning ? 'not-allowed' : 'pointer',
              boxShadow: benchmarkSelected.length > 0 && !benchmarkRunning ? '0 4px 18px rgba(255,107,43,0.38)' : 'none',
              opacity: benchmarkRunning ? 0.7 : 1,
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              transition: 'all 0.2s',
            }}>
            {benchmarkRunning
              ? <><div style={{ width: 12, height: 12, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', animation: 'spin 0.7s linear infinite' }} />Running…</>
              : '🏁 Run Benchmark'
            }
          </button>
        </div>
      </div>

      {/* ─── RIGHT: Results ─── */}
      <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>

        {!hasResults ? (
          /* Empty state */
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <div style={{ fontSize: 44 }}>🏁</div>
            <div style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 17, color: isDark ? '#1a2e48' : '#cbd5e1' }}>No results yet</div>
            <div style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: muted, textAlign: 'center', maxWidth: 260, lineHeight: 1.7 }}>
              Select scenarios on the left, add models above, then hit Run Benchmark
            </div>
          </div>
        ) : (
          <>
            {/* Scorecards */}
            <div style={{ display: 'grid', gridTemplateColumns: `repeat(${selectedProviders.length},1fr)`, borderBottom: `1px solid ${border}`, flexShrink: 0 }}>
              {selectedProviders.map((pid, i) => {
                const p   = PROVIDERS[pid]
                const sc  = scores[pid]
                const avg = sc.done > 0 ? Math.round(sc.totalMs / sc.done) : 0
                const isChamp = pid === champion && sc.wins > 0

                return (
                  <div key={pid} style={{
                    padding: '16px 20px',
                    borderRight: i < selectedProviders.length - 1 ? `1px solid ${border}` : 'none',
                    background: isChamp ? (isDark ? p.bg : `${p.color}08`) : 'transparent',
                    position: 'relative',
                  }}>
                    {isChamp && <span style={{ position: 'absolute', top: 12, right: 14, fontSize: 18 }}>🏆</span>}

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                      <span style={{ fontSize: 18 }}>{p.flag}</span>
                      <div>
                        <div style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 14, color: p.color }}>{p.name}</div>
                        <div style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: muted, marginTop: 1 }}>{selectedModels[pid]}</div>
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      {[
                        { l: 'Wins',      v: `${sc.wins} / ${queued.length}`, c: '#34d399' },
                        { l: 'Avg Speed', v: avg ? `${avg}ms` : '—',          c: '#38bdf8' },
                        { l: 'Errors',    v: sc.errors,                       c: sc.errors > 0 ? '#f87171' : muted },
                        { l: 'Win Rate',  v: `${queued.length > 0 ? Math.round((sc.wins / queued.length) * 100) : 0}%`, c: p.color },
                      ].map((m, j) => (
                        <div key={j} style={{
                          padding: '6px 8px', borderRadius: 7,
                          background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)',
                        }}>
                          <div style={{ fontFamily: 'JetBrains Mono', fontSize: 7, color: muted, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{m.l}</div>
                          <div style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: 16, color: m.c, marginTop: 2, animation: 'countUp 0.4s ease' }}>{m.v}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Results table */}
            <div>
              {/* Table header */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: `200px ${selectedProviders.map(() => '1fr').join(' ')}`,
                padding: '7px 16px', borderBottom: `1px solid ${border}`,
                background: isDark ? 'rgba(255,255,255,0.015)' : 'rgba(0,0,0,0.02)',
                position: 'sticky', top: 0, zIndex: 10,
              }}>
                <span style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: muted, textTransform: 'uppercase', letterSpacing: '0.12em' }}>Scenario</span>
                {selectedProviders.map(pid => {
                  const p = PROVIDERS[pid]
                  return <span key={pid} style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: p.color, textTransform: 'uppercase', letterSpacing: '0.12em', paddingLeft: 12 }}>{p.flag} {p.name}</span>
                })}
              </div>

              {queued.map((s, idx) => {
                const cols   = selectedProviders.map(pid => ({ pid, ...((benchmarkResults || {})[`${s.id}:${pid}`] || {}) }))
                const done   = cols.filter(c => c.success && c.latency_ms)
                const winner = done.length > 1 ? done.reduce((a, b) => a.latency_ms < b.latency_ms ? a : b) : null

                return (
                  <div key={s.id} style={{
                    display: 'grid',
                    gridTemplateColumns: `200px ${selectedProviders.map(() => '1fr').join(' ')}`,
                    padding: '10px 16px', alignItems: 'center',
                    borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.04)'}`,
                    background: idx % 2 === 0 ? 'transparent' : (isDark ? 'rgba(255,255,255,0.008)' : 'rgba(0,0,0,0.01)'),
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, paddingRight: 8 }}>
                      <span style={{ fontSize: 13, flexShrink: 0 }}>{s.icon}</span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontFamily: 'Syne', fontWeight: 600, fontSize: 11, color: text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.title}</div>
                        <div style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: muted, textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 1 }}>{s.cat}</div>
                      </div>
                    </div>

                    {cols.map(c => {
                      const p      = PROVIDERS[c.pid]
                      const isWin  = winner?.pid === c.pid && done.length > 1
                      const isPending = !c.success && !c.error && !c.latency_ms

                      return (
                        <div key={c.pid} style={{ paddingLeft: 12, paddingRight: 8 }}>
                          {isPending ? (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                              <div style={{
                                width: 8, height: 8, borderRadius: '50%',
                                border: `1.5px solid ${benchmarkRunning ? '#ff6b2b' : (isDark ? '#1e3050' : '#e2e8f0')}`,
                                borderTopColor: benchmarkRunning ? 'transparent' : undefined,
                                animation: benchmarkRunning ? 'spin 0.8s linear infinite' : 'none',
                              }} />
                              <span style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: benchmarkRunning ? '#ff6b2b' : muted }}>
                                {benchmarkRunning ? 'running' : 'queued'}
                              </span>
                            </div>
                          ) : c.error ? (
                            <span style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: '#f87171' }}>⚠ error</span>
                          ) : (
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
                                {isWin && <span style={{ fontSize: 10, flexShrink: 0 }}>🥇</span>}
                                <span style={{ fontFamily: 'JetBrains Mono', fontSize: 10, fontWeight: isWin ? 700 : 400, color: isWin ? p.color : muted }}>
                                  {c.latency_ms}ms
                                </span>
                                <span style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: isDark ? '#1e3050' : '#d1dae5' }}>· {c.tokens}t</span>
                              </div>
                              <LatencyBar ms={c.latency_ms} maxMs={maxLatency} color={isWin ? p.color : (isDark ? '#1e3050' : '#e2e8f0')} />
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
