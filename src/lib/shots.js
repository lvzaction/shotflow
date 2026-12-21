import { normalize } from './text.js'

/**
 * Planos (enquadramentos). Os de pessoa definem o recorte do corpo visível,
 * em "cabeças" a partir do topo da cabeça (0) até os pés (7.5):
 * [topo, base] — valores negativos são espaço acima da cabeça.
 */
export const SHOTS = [
  { id: 'gpg', short: 'GPG', label: 'Grande plano geral', crop: [-40, 14] },
  { id: 'pg', short: 'PG', label: 'Plano geral', crop: [-2, 9] },
  { id: 'pa', short: 'PA', label: 'Plano americano', crop: [-0.55, 5.4] },
  { id: 'pm', short: 'PM', label: 'Plano médio', crop: [-0.45, 3.5] },
  { id: 'pp', short: 'PP', label: 'Primeiro plano', crop: [-0.35, 2.2] },
  { id: 'ppp', short: 'PPP', label: 'Primeiríssimo plano', crop: [0.08, 1.2] },
  { id: 'pd', short: 'PD', label: 'Plano detalhe (frasco)' },
  { id: 'pdm', short: 'PD', label: 'Plano detalhe (mãos)' },
  { id: 'pdp', short: 'PD', label: 'Plano detalhe (pernas)' },
  { id: 'zen', short: 'ZEN', label: 'Zenital (de cima)' },
  { id: 'pov', short: 'POV', label: 'POV (ponto de vista)' },
]

export const shotById = (id) => SHOTS.find((s) => s.id === id)

const RULES = [
  ['gpg', /grande plano geral|\bgpg\b/],
  ['ppp', /primeirissimo|\bppp\b|super close|extreme close/],
  ['pg', /plano geral|\bpg\b|\bwide\b/],
  ['pa', /plano americano|\bpa\b/],
  ['pm', /plano medio|\bpm\b|\bmedium\b/],
  ['pp', /primeiro plano|\bpp\b|\bclose\b/],
  ['pd', /detalhe|\bpd\b|\bmacro\b/],
  ['zen', /zenital|top ?down|de cima/],
  ['pov', /\bpov\b|ponto de vista/],
]

/** Tenta reconhecer o plano escrito na indicação de cena, ex.: "(PD no frasco)". */
export function detectShot(text) {
  const t = normalize(text || '')
  const id = RULES.find(([, re]) => re.test(t))?.[0] ?? ''
  if (id !== 'pd') return id
  // qual detalhe: mãos, pernas/pés ou (padrão) o frasco
  if (/\bmaos?\b/.test(t)) return 'pdm'
  if (/\bpernas?\b|\bpes?\b|\bpanturrilhas?\b|\bcoxas?\b/.test(t)) return 'pdp'
  return 'pd'
}
