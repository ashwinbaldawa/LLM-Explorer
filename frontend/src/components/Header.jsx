import React from 'react'

export default function Header({ runMode, onModeChange, theme, onThemeToggle }) {
  const isDark = theme === 'dark'
  const bg = isDark ? 'rgba(5,8,14,0.96)' : 'rgba(250,251,255,0.96)'
  const border = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)'
  const btnBg = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)'
  const inactiveText = isDark ? '#3d5a78' : '#94a3b8'

  return (
    <header style={{
      position: 'sticky', top: 0, zIndex: 100,
      height: 50,
      borderBottom: `1px solid ${border}`,
      background: bg,
      backdropFilter: 'blur(20px)',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '0 20px',
    }}>
      {/* Logo */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{
          width: 26, height: 26, borderRadius: 7,
          background: 'linear-gradient(135deg, #ff6b2b 0%, #f5c842 100%)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 13, flexShrink: 0,
          boxShadow: '0 0 10px rgba(255,107,43,0.45)',
        }}>🧭</div>
        <span style={{
          fontFamily: 'Syne', fontWeight: 800, fontSize: 14,
          letterSpacing: '-0.3px',
          color: isDark ? '#e8f0ff' : '#0d1420',
        }}>
          LLM{' '}
          <span style={{
            background: 'linear-gradient(90deg, #ff6b2b, #f5c842)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>Explorer</span>
        </span>
      </div>

      {/* Mode + Theme */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{
          display: 'flex', gap: 1, padding: 3, borderRadius: 8,
          background: btnBg, border: `1px solid ${border}`,
        }}>
          {[{ id: 'single', label: '⚡ Single' }, { id: 'compare', label: '⚔️ Compare' }].map(m => (
            <button key={m.id} onClick={() => onModeChange(m.id)} style={{
              padding: '3px 10px', borderRadius: 5, border: 'none', cursor: 'pointer',
              fontFamily: 'JetBrains Mono', fontWeight: 700, fontSize: 10,
              letterSpacing: '0.02em',
              background: runMode === m.id ? 'linear-gradient(135deg,#ff6b2b,#f5a030)' : 'transparent',
              color: runMode === m.id ? '#fff' : inactiveText,
              transition: 'all 0.15s',
              boxShadow: runMode === m.id ? '0 1px 6px rgba(255,107,43,0.4)' : 'none',
            }}>{m.label}</button>
          ))}
        </div>

        <button onClick={onThemeToggle} style={{
          width: 30, height: 30, borderRadius: 7, border: `1px solid ${border}`,
          background: btnBg, cursor: 'pointer', fontSize: 13,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'all 0.2s',
        }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(255,107,43,0.4)'; e.currentTarget.style.transform = 'scale(1.08)' }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = border; e.currentTarget.style.transform = 'scale(1)' }}
        >{isDark ? '☀️' : '🌙'}</button>
      </div>
    </header>
  )
}
