import React from 'react'
import { CATEGORIES } from '../constants'

export default function Sidebar({ scenarios, activeId, activeCategory, scenarioStates, onSelect, onCategory, isDark, benchmarkSelected, onBenchmarkToggle }) {
  const doneCount = Object.values(scenarioStates).filter(s => s?.done).length
  const filtered = activeCategory === 'all' ? scenarios : scenarios.filter(s => s.category === activeCategory)

  const bg     = isDark ? '#05080e' : '#fff'
  const border = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)'
  const text   = isDark ? '#8aaccc' : '#334155'
  const muted  = isDark ? '#253d58' : '#94a3b8'
  const activeBg = isDark ? 'rgba(255,107,43,0.07)' : 'rgba(255,107,43,0.05)'

  return (
    <aside style={{
      width: 240, background: bg, borderRight: `1px solid ${border}`,
      display: 'flex', flexDirection: 'column', flexShrink: 0,
      position: 'sticky', top: 94, height: 'calc(100vh - 94px)', overflowY: 'auto',
    }}>
      {/* Progress */}
      <div style={{ padding: '10px 14px', borderBottom: `1px solid ${border}` }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: muted, letterSpacing: '0.15em', textTransform: 'uppercase' }}>Progress</span>
          <span style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: '#f5c842', fontWeight: 700 }}>{doneCount}/{scenarios.length}</span>
        </div>
        <div style={{ height: 2, background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)', borderRadius: 99 }}>
          <div style={{
            height: '100%', borderRadius: 99,
            width: scenarios.length ? `${(doneCount / scenarios.length) * 100}%` : '0%',
            background: 'linear-gradient(90deg, #ff6b2b, #f5c842)',
            transition: 'width 0.6s ease',
            boxShadow: '0 0 6px rgba(255,107,43,0.5)',
          }} />
        </div>
      </div>

      {/* Benchmark hint */}
      {benchmarkSelected.length > 0 && (
        <div style={{
          margin: '8px 10px 0', padding: '6px 10px', borderRadius: 7,
          background: 'rgba(255,107,43,0.08)', border: '1px solid rgba(255,107,43,0.2)',
          fontFamily: 'JetBrains Mono', fontSize: 9, color: '#ff8c55', letterSpacing: '0.04em',
        }}>
          ✓ {benchmarkSelected.length} scenario{benchmarkSelected.length > 1 ? 's' : ''} queued — hit BENCHMARK ↑
        </div>
      )}

      {/* Categories */}
      <div style={{ padding: '8px 10px', borderBottom: `1px solid ${border}`, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {CATEGORIES.map(cat => {
          const active = activeCategory === cat.id
          return (
            <button key={cat.id} onClick={() => onCategory(cat.id)} style={{
              padding: '3px 7px', borderRadius: 5,
              fontFamily: 'JetBrains Mono', fontSize: 9, fontWeight: active ? 700 : 500,
              letterSpacing: '0.05em', textTransform: 'uppercase',
              background: active ? 'rgba(255,107,43,0.12)' : 'transparent',
              color: active ? '#ff6b2b' : muted,
              border: `1px solid ${active ? 'rgba(255,107,43,0.3)' : 'transparent'}`,
              cursor: 'pointer', transition: 'all 0.12s',
            }}>{cat.icon} {cat.label}</button>
          )
        })}
      </div>

      {/* Scenario list */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '4px 0 16px' }}>
        {filtered.map((s, idx) => {
          const st = scenarioStates[s.id]
          const isActive = s.id === activeId
          const isDone = st?.done
          const isLoading = st?.loading
          const isBench = benchmarkSelected.includes(s.id)

          return (
            <div key={s.id} style={{
              display: 'flex', alignItems: 'center',
              borderLeft: `2px solid ${isActive ? '#ff6b2b' : 'transparent'}`,
              background: isActive ? activeBg : 'transparent',
              transition: 'all 0.12s',
            }}>
              {/* Checkbox */}
              <div onClick={() => onBenchmarkToggle(s.id)} style={{
                width: 28, height: 34, display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0, cursor: 'pointer',
              }}>
                <div style={{
                  width: 12, height: 12, borderRadius: 3,
                  border: `1.5px solid ${isBench ? '#ff6b2b' : (isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.12)')}`,
                  background: isBench ? '#ff6b2b' : 'transparent',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'all 0.15s',
                  boxShadow: isBench ? '0 0 6px rgba(255,107,43,0.5)' : 'none',
                }}>
                  {isBench && <span style={{ fontSize: 7, color: '#fff', lineHeight: 1, fontWeight: 900 }}>✓</span>}
                </div>
              </div>

              <button onClick={() => onSelect(s.id)} style={{
                flex: 1, display: 'flex', alignItems: 'center', gap: 7,
                padding: '7px 10px 7px 0',
                border: 'none', background: 'transparent', cursor: 'pointer', textAlign: 'left',
              }}
                onMouseEnter={e => { if (!isActive) e.currentTarget.parentElement.style.background = isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)' }}
                onMouseLeave={e => { if (!isActive) e.currentTarget.parentElement.style.background = 'transparent' }}
              >
                <span style={{ fontSize: 12, flexShrink: 0 }}>{s.icon}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontFamily: 'Syne', fontWeight: 700, fontSize: 11,
                    color: isActive ? (isDark ? '#fff' : '#0d1420') : text,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}>{s.title}</div>
                  <div style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: muted, marginTop: 1, letterSpacing: '0.06em' }}>
                    #{String(idx + 1).padStart(2, '0')} {s.category}
                  </div>
                </div>
                <div style={{ flexShrink: 0, paddingRight: 8 }}>
                  {isLoading ? (
                    <div style={{ width: 10, height: 10, borderRadius: '50%', border: '1.5px solid #ff6b2b', borderTopColor: 'transparent', animation: 'spin 0.7s linear infinite' }} />
                  ) : isDone ? (
                    <div style={{ width: 14, height: 14, borderRadius: '50%', background: 'rgba(52,211,153,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ fontSize: 7, color: '#34d399', fontWeight: 900 }}>✓</span>
                    </div>
                  ) : (
                    <div style={{ width: 12, height: 12, borderRadius: '50%', border: `1.5px solid ${isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.1)'}` }} />
                  )}
                </div>
              </button>
            </div>
          )
        })}
      </div>
    </aside>
  )
}
