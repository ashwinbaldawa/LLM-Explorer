import React from 'react'

export default function StatsBar({ totalRuns, totalTokens, health, selectedProviders, isDark, onOpenBenchmark, benchmarkSelected }) {
  const available = health ? Object.values(health.providers || {}).filter(Boolean).length : 0
  const border = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)'
  const bg = isDark ? 'rgba(255,255,255,0.015)' : 'rgba(0,0,0,0.02)'
  const labelCol = isDark ? '#253d58' : '#b0c0d0'

  const stats = [
    { val: totalRuns,                    label: 'RUNS',    color: '#ff6b2b' },
    { val: totalTokens.toLocaleString(), label: 'TOKENS',  color: '#f5c842' },
    { val: `${selectedProviders.length}/4`, label: 'ACTIVE', color: '#34d399' },
    { val: `${available}/4`,             label: 'KEYS',    color: '#38bdf8' },
  ]

  return (
    <div style={{ display: 'flex', alignItems: 'stretch', borderBottom: `1px solid ${border}`, background: bg, height: 44 }}>
      {stats.map((s, i) => (
        <div key={i} style={{
          flex: 1, display: 'flex', alignItems: 'center', gap: 8, padding: '0 18px',
          borderRight: i < 3 ? `1px solid ${border}` : 'none',
        }}>
          <span style={{ fontFamily: 'Syne', fontWeight: 900, fontSize: 17, color: s.color, lineHeight: 1, letterSpacing: '-0.5px' }}>{s.val}</span>
          <span style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: labelCol, letterSpacing: '0.16em', textTransform: 'uppercase' }}>{s.label}</span>
        </div>
      ))}

      {/* Benchmark launch button */}
      {benchmarkSelected.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', padding: '0 14px', borderLeft: `1px solid ${border}` }}>
          <button onClick={onOpenBenchmark} style={{
            display: 'flex', alignItems: 'center', gap: 6,
            padding: '5px 14px', borderRadius: 7,
            background: 'linear-gradient(135deg, #ff6b2b, #f5a030)',
            color: '#fff', border: 'none', cursor: 'pointer',
            fontFamily: 'JetBrains Mono', fontWeight: 700, fontSize: 10,
            letterSpacing: '0.04em',
            boxShadow: '0 0 16px rgba(255,107,43,0.5)',
            animation: 'glow 2s infinite',
          }}>
            🏁 BENCHMARK ({benchmarkSelected.length})
          </button>
        </div>
      )}
    </div>
  )
}
