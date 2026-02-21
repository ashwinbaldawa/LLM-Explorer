import React, { useEffect, useState, useCallback } from 'react'
import TopBar from './components/TopBar'
import MainPanel from './components/MainPanel'
import BenchmarkPage from './components/BenchmarkPage'
import { useStore } from './store/useStore'
import { fetchHealth, runChat } from './api'
import { SCENARIOS } from './constants'

export default function App() {
  const { state, dispatch } = useStore()
  const {
    health, activePage, activeCategory, activeScenarioId,
    scenarioStates, runMode, selectedProviders, selectedModels,
    totalRuns, totalTokens, benchmarkSelected, benchmarkResults, benchmarkRunning,
  } = state

  const [theme, setTheme] = useState(() => localStorage.getItem('llm-theme') || 'dark')
  const isDark = theme === 'dark'

  useEffect(() => {
    fetchHealth().then(h => dispatch({ type: 'SET_HEALTH', v: h })).catch(console.error)
    const iv = setInterval(() => fetchHealth().then(h => dispatch({ type: 'SET_HEALTH', v: h })).catch(() => {}), 15000)
    return () => clearInterval(iv)
  }, [])

  const scenario = SCENARIOS.find(s => s.id === activeScenarioId) || SCENARIOS[0]

  const runBenchmark = useCallback(async () => {
    if (benchmarkSelected.length === 0 || selectedProviders.length === 0) return
    dispatch({ type: 'SET_BENCHMARK_RUNNING', v: true })

    const jobs = SCENARIOS
      .filter(s => benchmarkSelected.includes(s.id))
      .flatMap(s => selectedProviders.map(pid => ({ scenario: s, pid })))

    await Promise.all(jobs.map(async ({ scenario: s, pid }) => {
      try {
        const r = await runChat({
          provider: pid, model: selectedModels[pid],
          system_prompt: s.system, user_message: s.prompt,
          temperature: 0.7, max_tokens: 512,
        })
        dispatch({ type: 'SET_BENCHMARK_ROW', sid: s.id, pid, result: r })
      } catch (e) {
        dispatch({ type: 'SET_BENCHMARK_ROW', sid: s.id, pid, result: { success: false, error: e.message } })
      }
    }))

    dispatch({ type: 'SET_BENCHMARK_RUNNING', v: false })
  }, [benchmarkSelected, selectedProviders, selectedModels])

  const rootBg = isDark ? '#05080e' : '#f2f5fa'
  const border = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'

  return (
    <div style={{ background: rootBg, color: isDark ? '#d0e4f4' : '#1e293b', height: '100vh', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

      {/* Ambient glow — dark only */}
      {isDark && <>
        <div style={{ position: 'fixed', top: -280, left: '18%', width: 680, height: 680, borderRadius: '50%', background: 'radial-gradient(circle,rgba(255,107,43,0.055) 0%,transparent 70%)', pointerEvents: 'none', zIndex: 0 }} />
        <div style={{ position: 'fixed', bottom: -280, right: '8%', width: 580, height: 580, borderRadius: '50%', background: 'radial-gradient(circle,rgba(56,189,248,0.04) 0%,transparent 70%)', pointerEvents: 'none', zIndex: 0 }} />
      </>}

      <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', height: '100%' }}>

        <TopBar
          activePage={activePage}
          activeCategory={activeCategory}
          activeScenarioId={activeScenarioId}
          runMode={runMode}
          selectedProviders={selectedProviders}
          selectedModels={selectedModels}
          health={health}
          totalRuns={totalRuns}
          totalTokens={totalTokens}
          benchmarkSelected={benchmarkSelected}
          theme={theme}
          isDark={isDark}
          onPageChange={v => dispatch({ type: 'SET_PAGE', v })}
          onThemeToggle={() => { const n = isDark ? 'light' : 'dark'; setTheme(n); localStorage.setItem('llm-theme', n) }}
          onCategoryChange={v => dispatch({ type: 'SET_ACTIVE_CATEGORY', v })}
          onScenarioChange={v => dispatch({ type: 'SET_ACTIVE_SCENARIO', v })}
          onModeChange={v => dispatch({ type: 'SET_RUN_MODE', v })}
          onToggleProvider={v => dispatch({ type: 'TOGGLE_PROVIDER', v })}
          onModelChange={(provider, model) => dispatch({ type: 'SET_MODEL', provider, model })}
        />

        {/* Page content */}
        <div style={{ flex: 1, overflow: 'hidden' }}>
          {health === null ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, height: '100%' }}>
              <div style={{ width: 34, height: 34, borderRadius: '50%', border: '2px solid #ff6b2b', borderTopColor: 'transparent', animation: 'spin 0.8s linear infinite' }} />
              <p style={{ fontFamily: 'JetBrains Mono', fontSize: 11, color: isDark ? '#253d58' : '#94a3b8', letterSpacing: '0.06em' }}>connecting to backend…</p>
              <code style={{ fontFamily: 'JetBrains Mono', fontSize: 10, color: '#ff6b2b', background: isDark ? 'rgba(255,255,255,0.04)' : '#fff', padding: '6px 14px', borderRadius: 7, border: `1px solid ${border}` }}>
                cd backend && uvicorn main:app --reload
              </code>
            </div>

          ) : activePage === 'playground' ? (
            <MainPanel
              scenario={scenario}
              scenarioState={scenarioStates[activeScenarioId]}
              runMode={runMode}
              selectedProviders={selectedProviders}
              selectedModels={selectedModels}
              health={health}
              dispatch={dispatch}
              isDark={isDark}
              benchmarkSelected={benchmarkSelected}
              onBenchmarkToggle={id => dispatch({ type: 'TOGGLE_BENCHMARK', mode: 'toggle', id })}
            />

          ) : (
            <BenchmarkPage
              benchmarkSelected={benchmarkSelected}
              benchmarkResults={benchmarkResults}
              selectedProviders={selectedProviders}
              selectedModels={selectedModels}
              isDark={isDark}
              benchmarkRunning={benchmarkRunning}
              onToggleBenchmark={({ mode, ids, id }) => dispatch({ type: 'TOGGLE_BENCHMARK', mode, ids, v: id })}
              onRunBenchmark={runBenchmark}
            />
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin    { to { transform: rotate(360deg); } }
        @keyframes fadeIn  { from { opacity: 0; } to { opacity: 1; } }
        @keyframes slideUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes shimmer { 0% { background-position: -400% 0; } 100% { background-position: 400% 0; } }
        @keyframes glow    { 0%,100% { box-shadow: 0 0 8px rgba(255,107,43,0.4); } 50% { box-shadow: 0 0 20px rgba(255,107,43,0.8); } }
        @keyframes pulse   { 0%,100% { opacity: 1; } 50% { opacity: 0.6; } }
        @keyframes countUp { from { opacity: 0; transform: scale(0.85); } to { opacity: 1; transform: scale(1); } }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 3px; height: 3px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${isDark ? '#1e3050' : '#cbd5e1'}; border-radius: 99px; }
        textarea, input[type=text], input[type=range] { font-family: 'Noto Sans Devanagari', 'JetBrains Mono', monospace !important; }
      `}</style>
    </div>
  )
}
