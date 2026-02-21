import React, { useState, useRef, useEffect } from 'react'
import { PROVIDERS, CATEGORIES, SCENARIOS } from '../constants'

function useDropdown() {
  const [open, setOpen] = useState(false)
  const ref = useRef()
  useEffect(() => {
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])
  return [open, setOpen, ref]
}

function Dropdown({ trigger, children, isDark, align = 'left' }) {
  const [open, setOpen, ref] = useDropdown()
  const bg     = isDark ? '#0b1220' : '#ffffff'
  const border = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.09)'
  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <div onClick={() => setOpen(o => !o)}>{trigger(open)}</div>
      {open && (
        <div onClick={() => setOpen(false)} style={{
          position: 'absolute', top: 'calc(100% + 6px)',
          [align === 'right' ? 'right' : 'left']: 0,
          zIndex: 300, background: bg, border: `1px solid ${border}`,
          borderRadius: 10, padding: 4, minWidth: 200,
          boxShadow: '0 16px 48px rgba(0,0,0,0.28)', animation: 'fadeIn 0.12s ease',
        }}>
          {children}
        </div>
      )}
    </div>
  )
}

function DropBtn({ label, icon, isDark, open, subtle }) {
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'
  const bg     = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)'
  const col    = isDark ? '#c0d4ea' : '#334155'
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 5,
      padding: subtle ? '4px 8px' : '5px 10px', borderRadius: 7,
      background: open ? (isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)') : bg,
      border: `1px solid ${open ? (isDark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.13)') : border}`,
      cursor: 'pointer', userSelect: 'none', transition: 'all 0.12s',
    }}>
      {icon && <span style={{ fontSize: 13 }}>{icon}</span>}
      <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 12, color: col, whiteSpace: 'nowrap' }}>{label}</span>
      <span style={{ fontSize: 7, color: isDark ? '#3d5a78' : '#94a3b8' }}>{open ? '▲' : '▼'}</span>
    </div>
  )
}

function MenuItem({ label, icon, active, color, onClick, isDark, note }) {
  const [hov, setHov] = useState(false)
  const col = isDark ? '#c0d4ea' : '#334155'
  return (
    <button onClick={onClick}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 8, width: '100%',
        padding: '7px 10px', borderRadius: 7, border: 'none', cursor: 'pointer', textAlign: 'left',
        background: active ? (color + '18') : hov ? (isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)') : 'transparent',
        transition: 'background 0.1s',
      }}>
      {icon && <span style={{ fontSize: 13, width: 18, textAlign: 'center', flexShrink: 0 }}>{icon}</span>}
      <span style={{ fontFamily: 'Syne', fontWeight: 600, fontSize: 12, color: active ? color : col, flex: 1 }}>{label}</span>
      {note && <span style={{ fontFamily: 'JetBrains Mono', fontSize: 9, color: isDark ? '#253d58' : '#94a3b8' }}>{note}</span>}
      {active && <span style={{ fontSize: 9, color, flexShrink: 0 }}>✓</span>}
    </button>
  )
}

function ModelPill({ providerId, modelId, onModelChange, onRemove, isDark }) {
  const [open, setOpen, ref] = useDropdown()
  const p     = PROVIDERS[providerId]
  const model = p.models.find(m => m.id === modelId) || p.models[0]
  const bg    = isDark ? '#0b1220' : '#ffffff'
  const bdr   = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.09)'
  const col   = isDark ? '#c0d4ea' : '#334155'

  return (
    <div ref={ref} style={{ position: 'relative', display: 'flex', alignItems: 'center', borderRadius: 8, border: `1px solid ${p.border}`, background: p.bg, overflow: 'visible' }}>
      <button onClick={() => setOpen(o => !o)} style={{
        display: 'flex', alignItems: 'center', gap: 5,
        padding: '5px 9px', border: 'none', background: 'transparent', cursor: 'pointer',
      }}>
        <span style={{ fontSize: 14 }}>{p.flag}</span>
        <span style={{ fontFamily: 'Syne', fontWeight: 700, fontSize: 12, color: p.color }}>{p.shortName}</span>
        <span style={{
          fontFamily: 'JetBrains Mono', fontSize: 10,
          color: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.3)',
          borderLeft: `1px solid ${p.border}`, paddingLeft: 6, marginLeft: 2,
        }}>{model.label}</span>
        <span style={{ fontSize: 7, color: p.color, opacity: 0.6 }}>{open ? '▲' : '▼'}</span>
      </button>

      <button onClick={onRemove} style={{
        padding: '4px 7px', border: 'none', background: 'transparent',
        borderLeft: `1px solid ${p.border}`, cursor: 'pointer',
        fontSize: 13, color: p.color, opacity: 0.45, lineHeight: 1,
        transition: 'opacity 0.15s',
      }}
        onMouseEnter={e => e.currentTarget.style.opacity = '1'}
        onMouseLeave={e => e.currentTarget.style.opacity = '0.45'}
      >×</button>

      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 6px)', left: 0, zIndex: 400,
          background: bg, border: `1px solid ${bdr}`, borderRadius: 10, padding: 4,
          minWidth: 175, boxShadow: '0 16px 48px rgba(0,0,0,0.28)',
        }} onClick={() => setOpen(false)}>
          <div style={{ padding: '4px 10px 6px', fontFamily: 'JetBrains Mono', fontSize: 8, color: p.color, textTransform: 'uppercase', letterSpacing: '0.12em' }}>
            {p.name}
          </div>
          {p.models.map(m => (
            <button key={m.id} onClick={() => onModelChange(providerId, m.id)} style={{
              display: 'block', width: '100%', textAlign: 'left',
              padding: '6px 10px', borderRadius: 6, border: 'none', cursor: 'pointer',
              fontFamily: 'JetBrains Mono', fontSize: 11,
              color: modelId === m.id ? p.color : col,
              background: modelId === m.id ? p.bg : 'transparent',
              transition: 'background 0.1s',
            }}
              onMouseEnter={e => { if (modelId !== m.id) e.currentTarget.style.background = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' }}
              onMouseLeave={e => { if (modelId !== m.id) e.currentTarget.style.background = 'transparent' }}
            >{modelId === m.id ? '✓ ' : ''}{m.label}</button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function TopBar({
  activePage, activeCategory, activeScenarioId, runMode,
  selectedProviders, selectedModels, health,
  totalRuns, totalTokens, benchmarkSelected,
  theme, isDark,
  onPageChange, onThemeToggle,
  onCategoryChange, onScenarioChange, onModeChange,
  onToggleProvider, onModelChange,
}) {
  const catScenarios   = SCENARIOS.filter(s => s.cat === activeCategory)
  const activeScenario = SCENARIOS.find(s => s.id === activeScenarioId)
  const activeCat      = CATEGORIES.find(c => c.id === activeCategory)
  const unselected     = Object.values(PROVIDERS).filter(p => !selectedProviders.includes(p.id))

  const bg     = isDark ? 'rgba(5,8,14,0.97)' : 'rgba(250,252,255,0.97)'
  const border = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'
  const muted  = isDark ? '#253d58' : '#94a3b8'
  const dimBg  = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)'

  return (
    <div style={{
      position: 'sticky', top: 0, zIndex: 100,
      background: bg, backdropFilter: 'blur(20px)',
      borderBottom: `1px solid ${border}`,
    }}>

      {/* ── Row 1: Logo · Nav tabs · Dropdowns · Stats · Mode · Theme ── */}
      <div style={{ display: 'flex', alignItems: 'center', height: 50, padding: '0 20px', gap: 10 }}>

        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0, marginRight: 6 }}>
          <div style={{
            width: 26, height: 26, borderRadius: 7, flexShrink: 0,
            background: 'linear-gradient(135deg,#ff6b2b,#f5c842)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13,
            boxShadow: '0 0 10px rgba(255,107,43,0.4)',
          }}>🧭</div>
          <span style={{ fontFamily: 'Syne', fontWeight: 900, fontSize: 14, letterSpacing: '-0.3px', color: isDark ? '#f0f6ff' : '#0d1420', whiteSpace: 'nowrap' }}>
            LLM <span style={{ background: 'linear-gradient(90deg,#ff6b2b,#f5c842)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Explorer</span>
          </span>
        </div>

        {/* Page tabs */}
        <div style={{ display: 'flex', gap: 1, padding: 3, borderRadius: 8, background: dimBg, border: `1px solid ${border}`, flexShrink: 0 }}>
          {[
            { id: 'playground', label: '⚡ Playground' },
            { id: 'benchmark',  label: `🏁 Benchmark${benchmarkSelected.length > 0 ? ` (${benchmarkSelected.length})` : ''}` },
          ].map(tab => (
            <button key={tab.id} onClick={() => onPageChange(tab.id)} style={{
              padding: '4px 12px', borderRadius: 5, border: 'none', cursor: 'pointer',
              fontFamily: 'JetBrains Mono', fontWeight: 700, fontSize: 10, letterSpacing: '0.03em',
              background: activePage === tab.id ? 'linear-gradient(135deg,#ff6b2b,#f5a030)' : 'transparent',
              color: activePage === tab.id ? '#fff' : muted,
              boxShadow: activePage === tab.id ? '0 1px 6px rgba(255,107,43,0.4)' : 'none',
              transition: 'all 0.15s',
              whiteSpace: 'nowrap',
            }}>{tab.label}</button>
          ))}
        </div>

        <div style={{ width: 1, height: 20, background: border, flexShrink: 0 }} />

        {/* Scenario navigation — only show on playground */}
        {activePage === 'playground' && <>
          <Dropdown isDark={isDark} trigger={open => (
            <DropBtn label={activeCat?.label || 'Category'} icon={activeCat?.icon} isDark={isDark} open={open} />
          )}>
            {CATEGORIES.map(cat => (
              <MenuItem key={cat.id} label={cat.label} icon={cat.icon}
                note={`${SCENARIOS.filter(s => s.cat === cat.id).length}`}
                active={cat.id === activeCategory} color='#ff6b2b'
                onClick={() => onCategoryChange(cat.id)} isDark={isDark} />
            ))}
          </Dropdown>

          <span style={{ color: isDark ? '#1a2e48' : '#e2e8f0', fontSize: 16, flexShrink: 0 }}>›</span>

          <Dropdown isDark={isDark} trigger={open => (
            <DropBtn label={activeScenario?.title || 'Scenario'} icon={activeScenario?.icon} isDark={isDark} open={open} />
          )}>
            <div style={{ padding: '4px 10px 6px', fontFamily: 'JetBrains Mono', fontSize: 8, color: muted, textTransform: 'uppercase', letterSpacing: '0.12em' }}>
              {activeCat?.label} · {catScenarios.length} scenarios
            </div>
            {catScenarios.map(s => (
              <MenuItem key={s.id} label={s.title} icon={s.icon}
                active={s.id === activeScenarioId} color='#ff6b2b'
                onClick={() => onScenarioChange(s.id)} isDark={isDark} />
            ))}
          </Dropdown>

          <div style={{ width: 1, height: 20, background: border, flexShrink: 0 }} />

          {/* Single / Compare toggle */}
          <div style={{ display: 'flex', gap: 1, padding: 3, borderRadius: 8, background: dimBg, border: `1px solid ${border}`, flexShrink: 0 }}>
            {[{ id: 'single', label: 'Single' }, { id: 'compare', label: 'Compare' }].map(m => (
              <button key={m.id} onClick={() => onModeChange(m.id)} style={{
                padding: '4px 10px', borderRadius: 5, border: 'none', cursor: 'pointer',
                fontFamily: 'JetBrains Mono', fontWeight: 700, fontSize: 10, letterSpacing: '0.03em',
                background: runMode === m.id ? (isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)') : 'transparent',
                color: runMode === m.id ? (isDark ? '#e0f0ff' : '#0d1420') : muted,
                transition: 'all 0.12s',
              }}>{m.label}</button>
            ))}
          </div>
        </>}

        <div style={{ flex: 1 }} />

        {/* Stats */}
        {[
          { v: totalRuns, l: 'runs', c: '#ff6b2b' },
          { v: totalTokens.toLocaleString(), l: 'tokens', c: '#f5c842' },
        ].map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'baseline', gap: 4, flexShrink: 0 }}>
            <span style={{ fontFamily: 'Syne', fontWeight: 800, fontSize: 15, color: s.c, lineHeight: 1 }}>{s.v}</span>
            <span style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: muted, textTransform: 'uppercase', letterSpacing: '0.1em' }}>{s.l}</span>
          </div>
        ))}

        <div style={{ width: 1, height: 20, background: border, flexShrink: 0 }} />

        {/* Theme toggle */}
        <button onClick={onThemeToggle} style={{
          width: 30, height: 30, borderRadius: 7, border: `1px solid ${border}`,
          background: dimBg, cursor: 'pointer', fontSize: 13, flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s',
        }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = 'rgba(255,107,43,0.4)'; e.currentTarget.style.transform = 'scale(1.08)' }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = border; e.currentTarget.style.transform = 'scale(1)' }}
        >{isDark ? '☀️' : '🌙'}</button>
      </div>

      {/* ── Row 2: Model pills ── */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 7, padding: '7px 20px 8px',
        borderTop: `1px solid ${border}`, flexWrap: 'wrap',
      }}>
        <span style={{ fontFamily: 'JetBrains Mono', fontSize: 8, color: muted, textTransform: 'uppercase', letterSpacing: '0.14em', flexShrink: 0 }}>Models</span>

        {selectedProviders.map(pid => (
          <ModelPill key={pid} providerId={pid} modelId={selectedModels[pid]}
            onModelChange={onModelChange} onRemove={() => onToggleProvider(pid)} isDark={isDark} />
        ))}

        {/* Add model */}
        {unselected.length > 0 && (
          <Dropdown isDark={isDark} trigger={open => (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 4,
              padding: '4px 9px', borderRadius: 7, cursor: 'pointer',
              border: `1px dashed ${isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'}`,
              fontFamily: 'JetBrains Mono', fontSize: 10,
              color: isDark ? '#3d5a78' : '#94a3b8',
              background: open ? (isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)') : 'transparent',
              transition: 'all 0.12s',
            }}>+ Add model</div>
          )}>
            {unselected.map(p => {
              const avail = health?.providers?.[p.id]
              return (
                <MenuItem key={p.id}
                  label={p.name} icon={p.flag}
                  note={!avail ? 'no key' : ''}
                  color={p.color} onClick={() => onToggleProvider(p.id)} isDark={isDark} />
              )
            })}
          </Dropdown>
        )}
      </div>
    </div>
  )
}
