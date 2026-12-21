export const ASSET_TYPES = [
  'Gravação Externa',
  'Banco de Imagens',
  'Motion/Texto',
  'Screen Record',
  'Foto/Print',
  'Só A-roll',
]

export const STATUSES = ['Pendente', 'Gravado', 'Na Timeline', 'Descartado']

export const uid = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

import { normalize } from './text.js'
import { detectShot } from './shots.js'

export { normalize }

const ASSET_RULES = [
  ['Motion/Texto', /\bmotion\b|grafico|animacao|texto na tela|lettering/],
  ['Banco de Imagens', /banco de imagens?|\bstock\b/],
  ['Screen Record', /screen ?record|gravacao de tela/],
  ['Foto/Print', /\bprint\b|\bfoto\b|screenshot/],
  ['Só A-roll', /so a-?roll|talking head/],
]

/** Tenta reconhecer o tipo de asset escrito na indicação, ex.: "(motion: vasos)". */
export function detectAsset(text) {
  const t = normalize(text || '')
  return ASSET_RULES.find(([, re]) => re.test(t))?.[0] ?? ''
}

export const countWords = (t) => (t.match(/\S+/g) || []).length

export function splitSentences(p) {
  const parts = p.match(/[^.!?…]+(?:[.!?…]+["'”’)\]]*|$)/g) || [p]
  return parts.map((s) => s.trim()).filter(Boolean)
}

const DIRECTION = /^\s*\(([^()]+)\)\s*$/
const BRACKET = /\s*\[([^\]]+)\]/g
const squash = (s) => s.replace(/\s+/g, ' ').trim()

/** Tira os [colchetes] da fala e devolve como nota (ex.: "[conferir: marca]"). */
export function extractNotes(text) {
  const notes = []
  const clean = text.replace(BRACKET, (_, n) => {
    const t = squash(n)
    notes.push(t.charAt(0).toUpperCase() + t.slice(1))
    return ''
  })
  return { text: squash(clean), note: notes.join(' / ') }
}

function toBlocks(texts, broll = '') {
  const shot = detectShot(broll)
  const asset = detectAsset(broll)
  return texts.map((t, i) => ({ ...extractNotes(t), broll: i === 0 ? broll : '', shot, asset })).filter((b) => b.text)
}

/**
 * Divide o roteiro em blocos { text, broll, note }.
 * - Linha só com "(indicação)" abre uma cena nova e vira o B-roll dela;
 *   as falas até a próxima indicação ficam juntas nessa cena.
 * - Sem indicações: um bloco por parágrafo (linha em branco).
 * - "Por frase" quebra cada bloco em frases (o B-roll fica na primeira).
 * - [colchetes] saem da fala e viram nota do set.
 */
export function splitScript(text, mode = 'paragraph') {
  const clean = text.replace(/\r\n?/g, '\n').trim()
  if (!clean) return []
  const lines = clean.split('\n')
  const bySentence = (blocks) =>
    mode === 'sentence'
      ? blocks.flatMap((b) => !b.text ? [b] : splitSentences(b.text).map((t, i) => ({ text: t, broll: i === 0 ? b.broll : '', note: i === 0 ? b.note : '', shot: b.shot, asset: b.asset })))
      : blocks

  if (lines.some((l) => DIRECTION.test(l))) {
    const groups = []
    let current = { broll: '', lines: [] }
    for (const line of lines) {
      const m = line.match(DIRECTION)
      if (m) {
        groups.push(current)
        current = { broll: squash(m[1]), lines: [] }
      } else if (line.trim()) {
        current.lines.push(line)
      }
    }
    groups.push(current)
    const blocks = groups
      .filter((g) => g.lines.length || g.broll)
      .flatMap((g) => {
        const broll = g.broll.charAt(0).toUpperCase() + g.broll.slice(1)
        if (g.lines.length) return toBlocks([g.lines.join(' ')], broll)
        // cena só de imagem (sem fala): duração escrita na indicação, ex. "(PD do creme, 4s)"
        const m = broll.match(HOLD)
        const hold = m ? Number(m[1].replace(',', '.')) : DEFAULT_HOLD
        const desc = m ? broll.replace(HOLD, '').trim() : broll
        return [{ text: '', note: '', broll: desc, shot: detectShot(desc), asset: detectAsset(desc), hold }]
      })
    return bySentence(blocks)
  }

  let parts = clean.split(/\n\s*\n/)
  if (parts.length === 1) parts = lines
  return bySentence(toBlocks(parts))
}

const HOLD = /[,;]?\s*(\d+(?:[.,]\d+)?)\s*s(?:eg(?:undos?)?)?\s*$/i
const DEFAULT_HOLD = 3

export function estimateDuration(text, wpm) {
  return Math.max(1, (countWords(text) / Math.max(40, wpm)) * 60)
}

/** Duração da cena: pela fala, ou o tempo fixo de uma cena sem fala. */
export const sceneDuration = (s, wpm) => (countWords(s.text || '') ? estimateDuration(s.text, wpm) : s.hold || DEFAULT_HOLD)

const sceneKey = (s) => normalize(s.text || '') || `b:${normalize(s.broll || '')}`

export function newScene(text = '') {
  return {
    id: uid(),
    start: 0,
    end: 0,
    text,
    broll: '',
    shot: '',
    assetType: ASSET_TYPES[0],
    searchTerms: '',
    note: '',
    status: 'Pendente',
  }
}

/** Recalcula In/Out em sequência a partir das palavras por minuto. */
export function retime(scenes, wpm) {
  let t = 0
  return scenes.map((s) => {
    const d = sceneDuration(s, wpm)
    const r = { ...s, start: t, end: t + d }
    t += d
    return r
  })
}

/**
 * Gera cenas a partir dos blocos. Cenas antigas com o mesmo texto mantêm
 * B-roll, tipo, termos, notas e status — assim regenerar não apaga o trabalho.
 */
export function buildScenes(blocks, wpm, previous = []) {
  const pool = new Map()
  for (const s of previous) {
    const k = sceneKey(s)
    if (!pool.has(k)) pool.set(k, [])
    pool.get(k).push(s)
  }
  let kept = 0
  const scenes = blocks.map((b) => {
    const block = typeof b === 'string' ? { text: b, broll: '', note: '', shot: '' } : b
    const hold = block.hold ? { hold: block.hold } : {}
    const match = pool.get(sceneKey(block))?.shift()
    if (match) {
      kept++
      return {
        ...match,
        ...hold,
        text: block.text,
        broll: match.broll || block.broll,
        note: match.note || block.note,
        shot: match.shot || block.shot || '',
      }
    }
    return {
      ...newScene(block.text),
      ...hold,
      broll: block.broll,
      note: block.note,
      shot: block.shot || '',
      ...(block.asset ? { assetType: block.asset } : {}),
    }
  })
  return { scenes: retime(scenes, wpm), kept }
}

// ---- operações de linha ----

export function splitScene(scenes, id) {
  const i = scenes.findIndex((s) => s.id === id)
  if (i < 0) return scenes
  const s = scenes[i]
  const sentences = splitSentences(s.text)
  let a, b
  if (sentences.length > 1) {
    const total = countWords(s.text)
    let acc = 0
    let cut = 1
    for (let k = 0; k < sentences.length - 1; k++) {
      acc += countWords(sentences[k])
      cut = k + 1
      if (acc >= total / 2) break
    }
    a = sentences.slice(0, cut).join(' ')
    b = sentences.slice(cut).join(' ')
  } else {
    const words = s.text.split(/\s+/)
    if (words.length < 2) return scenes
    const mid = Math.ceil(words.length / 2)
    a = words.slice(0, mid).join(' ')
    b = words.slice(mid).join(' ')
  }
  const ratio = countWords(a) / Math.max(1, countWords(s.text))
  const cutTime = s.start + (s.end - s.start) * ratio
  const first = { ...s, text: a, end: cutTime }
  const second = { ...newScene(b), start: cutTime, end: s.end, assetType: s.assetType, shot: s.shot }
  return [...scenes.slice(0, i), first, second, ...scenes.slice(i + 1)]
}

const join = (x, y, sep) => [x, y].filter((v) => v && v.trim()).join(sep)

export function mergeWithNext(scenes, id) {
  const i = scenes.findIndex((s) => s.id === id)
  if (i < 0 || i >= scenes.length - 1) return scenes
  const a = scenes[i]
  const b = scenes[i + 1]
  const merged = {
    ...a,
    text: join(a.text, b.text, ' '),
    broll: join(a.broll, b.broll, ' / '),
    searchTerms: join(a.searchTerms, b.searchTerms, ', '),
    note: join(a.note, b.note, ' / '),
    end: Math.max(a.end, b.end),
  }
  return [...scenes.slice(0, i), merged, ...scenes.slice(i + 2)]
}

export function moveScene(scenes, id, dir) {
  const i = scenes.findIndex((s) => s.id === id)
  const j = i + dir
  if (i < 0 || j < 0 || j >= scenes.length) return scenes
  const next = [...scenes]
  ;[next[i], next[j]] = [next[j], next[i]]
  return next
}

export function insertAfter(scenes, id) {
  const i = scenes.findIndex((s) => s.id === id)
  const prev = scenes[i]
  const s = { ...newScene(''), start: prev ? prev.end : 0, end: (prev ? prev.end : 0) + 3 }
  return [...scenes.slice(0, i + 1), s, ...scenes.slice(i + 1)]
}
