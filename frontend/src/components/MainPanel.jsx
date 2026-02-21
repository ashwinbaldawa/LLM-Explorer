import React, { useState, useEffect } from 'react'
import ResultCard from './ResultCard'
import VoiceScenario from './VoiceScenario'
import { runChat, runCompare } from '../api'
import { PROVIDERS, SCENARIOS } from '../constants'

export default function MainPanel({ scenario, scenarioState, runMode, selectedProviders, selectedModels, health, dispatch, isDark, benchmarkSelected, onBenchmarkToggle }) {
  const [systemPrompt, setSystemPrompt] = useState(scenario.system)
  const [userPrompt, setUserPrompt]     = useState(scenario.prompt)
  const [temp, setTemp]                 = useState(0.7)

  useEffect(() => {
    setSystemPrompt(scenario.system)
    setUserPrompt(scenario.prompt)
  }, [scenario.id])

  const isVoice  = scenario.cat === 'voice'
  const loading  = scenarioState?.loading
  const results  = scenarioState?.results || {}
  const isBench  = benchmarkSelected.includes(scenario.id)

  const border    = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)'
  const surfaceBg = isDark ? 'rgba(255,255,255,0.02)' : '#ffffff'
  const inputBg   = isDark ? 'rgba(255,255,255,0.025)' : '#f8fafc'
  const label     = isDark ? '#253d58' : '#94a3b8'
  const textCol   = isDark ? '#d0e4f4' : '#1e293b'

  const run = async () => {
    if(selectedProviders.length === 0) return
    dispatch({ type:'SET_LOADING', id:scenario.id })
    try {
      let tokens = 0
      if(runMode === 'compare' && selectedProviders.length > 1) {
        const items = selectedProviders.map(p => ({provider:p, model:selectedModels[p]}))
        const r = await runCompare({providers:items, system_prompt:systemPrompt, user_message:userPrompt, temperature:temp, max_tokens:1024})
        Object.values(r.results).forEach(res => { if(res.tokens) tokens += res.tokens })
        dispatch({ type:'SET_RESULT', id:scenario.id, results:r.results, tokens })
      } else {
        const pid = selectedProviders[0]
        const r = await runChat({provider:pid, model:selectedModels[pid], system_prompt:systemPrompt, user_message:userPrompt, temperature:temp, max_tokens:1024})
        tokens = r.tokens||0
        dispatch({ type:'SET_RESULT', id:scenario.id, results:{[pid]:r}, tokens })
      }
    } catch(e) {
      dispatch({ type:'SET_ERROR', id:scenario.id, error:e.message })
    }
  }

  const displayProviders = runMode==='compare' ? selectedProviders : [selectedProviders[0]].filter(Boolean)

  const ta = {
    width:'100%', background:inputBg, border:`1px solid ${border}`, borderRadius:8,
    padding:'9px 12px', color:textCol, fontSize:12, lineHeight:1.7, resize:'vertical',
    outline:'none', transition:'border-color 0.15s',
    fontFamily:'Noto Sans Devanagari, JetBrains Mono, monospace',
  }

  return (
    <div style={{display:'flex', flexDirection:'column', gap:0, height:'100%'}}>

      {/* Scenario header strip */}
      <div style={{
        display:'flex', alignItems:'center', justifyContent:'space-between',
        padding:'14px 28px 12px', borderBottom:`1px solid ${border}`,
        background: isDark ? 'rgba(255,255,255,0.01)' : 'rgba(0,0,0,0.01)',
      }}>
        <div>
          <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:4}}>
            <span style={{fontSize:16}}>{scenario.icon}</span>
            <h1 style={{fontFamily:'Syne',fontWeight:900,fontSize:22,letterSpacing:'-0.5px',color:isDark?'#f0f6ff':'#0d1420',margin:0}}>
              {scenario.title}
            </h1>
          </div>
          <p style={{fontFamily:'JetBrains Mono',fontSize:10,color:label,margin:0,letterSpacing:'0.04em'}}>
            {scenario.desc}
          </p>
        </div>

        {/* Benchmark toggle */}
        <button onClick={()=>onBenchmarkToggle(scenario.id)} style={{
          display:'flex', alignItems:'center', gap:6,
          padding:'5px 12px', borderRadius:7, border:`1px solid ${isBench ? 'rgba(255,107,43,0.4)' : border}`,
          background: isBench ? 'rgba(255,107,43,0.1)' : 'transparent',
          fontFamily:'JetBrains Mono', fontWeight:700, fontSize:9,
          color: isBench ? '#ff6b2b' : label,
          cursor:'pointer', transition:'all 0.15s', letterSpacing:'0.08em',
          textTransform:'uppercase',
        }}>
          <div style={{width:10,height:10,borderRadius:3,border:`1.5px solid ${isBench?'#ff6b2b':(isDark?'rgba(255,255,255,0.2)':'rgba(0,0,0,0.2)')}`,background:isBench?'#ff6b2b':'transparent',display:'flex',alignItems:'center',justifyContent:'center'}}>
            {isBench && <span style={{fontSize:7,color:'#fff',fontWeight:900}}>✓</span>}
          </div>
          {isBench ? 'In Benchmark' : 'Add to Benchmark'}
        </button>
      </div>

      {isVoice ? (
        <div style={{padding:28}}>
          <VoiceScenario scenario={scenario} selectedProviders={selectedProviders} health={health} isDark={isDark}/>
        </div>
      ) : (
        <div style={{flex:1, display:'flex', flexDirection:'column', overflow:'hidden'}}>

          {/* Prompt area */}
          <div style={{padding:'16px 28px', display:'flex', flexDirection:'column', gap:12, borderBottom:`1px solid ${border}`}}>
            <div style={{display:'grid', gridTemplateColumns:'1fr 2fr', gap:12, alignItems:'start'}}>
              <div>
                <label style={{display:'block',fontFamily:'JetBrains Mono',fontSize:8,color:label,textTransform:'uppercase',letterSpacing:'0.15em',marginBottom:5}}>System</label>
                <textarea value={systemPrompt} onChange={e=>setSystemPrompt(e.target.value)} rows={4} style={{...ta,fontSize:11}}
                  onFocus={e=>e.target.style.borderColor='#ff6b2b'} onBlur={e=>e.target.style.borderColor=border}/>
              </div>
              <div>
                <label style={{display:'block',fontFamily:'JetBrains Mono',fontSize:8,color:label,textTransform:'uppercase',letterSpacing:'0.15em',marginBottom:5}}>User Message</label>
                <textarea value={userPrompt} onChange={e=>setUserPrompt(e.target.value)} rows={4} style={ta}
                  onFocus={e=>e.target.style.borderColor='#ff6b2b'} onBlur={e=>e.target.style.borderColor=border}/>
              </div>
            </div>

            {/* Run bar */}
            <div style={{display:'flex',alignItems:'center',gap:12}}>
              <span style={{fontFamily:'JetBrains Mono',fontSize:8,color:label,textTransform:'uppercase',letterSpacing:'0.12em'}}>Temp</span>
              <input type="range" min="0" max="1" step="0.1" value={temp} onChange={e=>setTemp(parseFloat(e.target.value))}
                style={{width:80,accentColor:'#ff6b2b',cursor:'pointer'}}/>
              <span style={{fontFamily:'JetBrains Mono',fontSize:11,color:'#f5c842',fontWeight:700,width:24}}>{temp}</span>
              <div style={{flex:1}}/>
              <button onClick={run} disabled={loading||selectedProviders.length===0} style={{
                display:'flex',alignItems:'center',gap:7,padding:'7px 18px',borderRadius:8,border:'none',
                background: selectedProviders.length===0 ? (isDark?'rgba(255,255,255,0.05)':'#e2e8f0') : 'linear-gradient(135deg,#ff6b2b,#f5a030)',
                color: selectedProviders.length===0 ? label : '#fff',
                fontFamily:'Syne',fontWeight:800,fontSize:12,letterSpacing:'0.02em',
                cursor:loading||selectedProviders.length===0?'not-allowed':'pointer',
                boxShadow: selectedProviders.length>0&&!loading ? '0 4px 16px rgba(255,107,43,0.4)' : 'none',
                opacity:loading?0.8:1, transition:'all 0.2s',
              }}>
                {loading
                  ? <><div style={{width:12,height:12,borderRadius:'50%',border:'2px solid rgba(255,255,255,0.4)',borderTopColor:'#fff',animation:'spin 0.7s linear infinite'}}/> Running…</>
                  : <>▶ {runMode==='compare'&&selectedProviders.length>1 ? `Compare ${selectedProviders.length} Models` : 'Run'}</>
                }
              </button>
            </div>
          </div>

          {/* Results */}
          <div style={{flex:1, overflowY:'auto', padding:'16px 28px 28px'}}>
            {scenarioState?.error && (
              <div style={{padding:'10px 14px',borderRadius:8,background:'rgba(248,113,113,0.07)',border:'1px solid rgba(248,113,113,0.2)',marginBottom:12}}>
                <p style={{fontFamily:'JetBrains Mono',fontSize:11,color:'#f87171',margin:0}}>⚠ {scenarioState.error}</p>
              </div>
            )}

            {(loading || Object.keys(results).length > 0) && displayProviders.length > 0 && (
              <div style={{
                display:'grid', gap:12,
                gridTemplateColumns:`repeat(${Math.min(displayProviders.length,2)},1fr)`,
                animation:'slideUp 0.25s ease',
              }}>
                {displayProviders.map(pid => {
                  const model = selectedModels[pid]
                  const key = runMode==='compare'&&selectedProviders.length>1 ? `${pid}:${model}` : pid
                  return <ResultCard key={pid} providerId={pid} result={results[key]||results[pid]} loading={loading} isDark={isDark}/>
                })}
              </div>
            )}

            {!loading && Object.keys(results).length === 0 && (
              <div style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:8,minHeight:120,color:isDark?'#1a2d45':'#e2e8f0'}}>
                <span style={{fontSize:28}}>▶</span>
                <span style={{fontFamily:'JetBrains Mono',fontSize:9,letterSpacing:'0.14em',textTransform:'uppercase'}}>
                  {selectedProviders.length===0 ? 'Add a model to start' : 'Hit run to compare'}
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
