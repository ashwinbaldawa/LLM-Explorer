import { useReducer, useCallback } from 'react'
import { PROVIDERS, SCENARIOS, CATEGORIES } from '../constants'

const defaultModels = Object.fromEntries(Object.values(PROVIDERS).map(p => [p.id, p.defaultModel]))

const initial = {
  health: null,
  activePage: 'playground',
  activeCategory: CATEGORIES[0].id,
  activeScenarioId: SCENARIOS[0].id,
  scenarioStates: {},
  runMode: 'compare',
  selectedProviders: ['sarvam', 'openai'],
  selectedModels: defaultModels,
  temperature: 0.7,
  maxTokens: 1024,
  totalRuns: 0,
  totalTokens: 0,
  benchmarkSelected: [],
  benchmarkResults: {},
  benchmarkRunning: false,
}

function reducer(s, a) {
  switch (a.type) {
    case 'SET_HEALTH':           return { ...s, health: a.v }
    case 'SET_PAGE':             return { ...s, activePage: a.v }
    case 'SET_ACTIVE_CATEGORY':  return { ...s, activeCategory: a.v, activeScenarioId: SCENARIOS.filter(sc => sc.cat === a.v)[0]?.id || s.activeScenarioId }
    case 'SET_ACTIVE_SCENARIO':  return { ...s, activeScenarioId: a.v }
    case 'SET_RUN_MODE':         return { ...s, runMode: a.v }
    case 'TOGGLE_PROVIDER': {
      const cur  = s.selectedProviders
      const next = cur.includes(a.v) ? cur.filter(p => p !== a.v) : [...cur, a.v]
      return { ...s, selectedProviders: next.length === 0 ? cur : next }
    }
    case 'SET_MODEL':            return { ...s, selectedModels: { ...s.selectedModels, [a.provider]: a.model } }
    case 'TOGGLE_BENCHMARK': {
      if (a.mode === 'all')    return { ...s, benchmarkSelected: a.ids || [] }
      if (a.mode === 'none')   return { ...s, benchmarkSelected: [] }
      // mode === 'toggle'
      const id  = a.id || a.v
      const cur = s.benchmarkSelected
      return { ...s, benchmarkSelected: cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id] }
    }
    case 'SET_BENCHMARK_RUNNING': return { ...s, benchmarkRunning: a.v, ...(a.v ? { benchmarkResults: {} } : {}) }
    case 'SET_BENCHMARK_ROW':    return { ...s, benchmarkResults: { ...s.benchmarkResults, [`${a.sid}:${a.pid}`]: a.result } }
    case 'SET_LOADING':          return { ...s, scenarioStates: { ...s.scenarioStates, [a.id]: { ...s.scenarioStates[a.id], loading: true, error: null } } }
    case 'SET_RESULT':           return { ...s, totalRuns: s.totalRuns + 1, totalTokens: s.totalTokens + (a.tokens || 0), scenarioStates: { ...s.scenarioStates, [a.id]: { loading: false, error: null, done: true, results: a.results } } }
    case 'SET_ERROR':            return { ...s, scenarioStates: { ...s.scenarioStates, [a.id]: { ...s.scenarioStates[a.id], loading: false, error: a.error } } }
    default: return s
  }
}

export function useStore() {
  const [state, dispatch] = useReducer(reducer, initial)
  return { state, dispatch: useCallback(dispatch, []) }
}
