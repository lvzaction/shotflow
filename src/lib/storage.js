import { uid } from './script.js'

const KEY = 'shotflow:v1'

export const DEFAULT_SETTINGS = {
  fps: '23.976',
  startTC: '00:00:00:00',
  wpm: 150,
  splitMode: 'paragraph',
  resolution: '1920x1080',
}

export function createProject(name = 'Novo projeto') {
  const now = Date.now()
  return {
    id: uid(),
    name,
    script: '',
    settings: { ...DEFAULT_SETTINGS },
    scenes: [],
    createdAt: now,
    updatedAt: now,
  }
}

/** Completa campos que faltarem (projetos importados ou de versões antigas). */
export function sanitizeProject(p) {
  const base = createProject(p?.name || 'Projeto importado')
  return {
    ...base,
    ...p,
    id: p?.id || base.id,
    settings: { ...DEFAULT_SETTINGS, ...(p?.settings || {}) },
    scenes: Array.isArray(p?.scenes) ? p.scenes.map((s) => ({ id: uid(), broll: '', shot: '', searchTerms: '', note: '', status: 'Pendente', assetType: 'Gravação Externa', text: '', start: 0, end: 0, ...s })) : [],
  }
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const data = JSON.parse(raw)
      if (Array.isArray(data.projects) && data.projects.length) {
        const projects = data.projects.map(sanitizeProject)
        const activeId = projects.some((p) => p.id === data.activeId) ? data.activeId : projects[0].id
        return { projects, activeId }
      }
    }
  } catch (e) {
    console.warn('ShotFlow: não foi possível ler o localStorage', e)
  }
  const p = createProject('Meu primeiro projeto')
  return { projects: [p], activeId: p.id }
}

export function saveState(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
    return true
  } catch (e) {
    console.warn('ShotFlow: não foi possível salvar', e)
    return false
  }
}
