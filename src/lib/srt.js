import { normalize } from './script.js'

function parseTime(t) {
  const m = t.trim().match(/(?:(\d+):)?(\d{1,2}):(\d{2})[,.](\d{1,3})/)
  if (!m) return null
  const [, h = '0', min, s, ms] = m
  return Number(h) * 3600 + Number(min) * 60 + Number(s) + Number(ms.padEnd(3, '0')) / 1000
}

/** Lê SRT ou VTT e devolve uma lista de palavras com tempo (distribuído dentro de cada legenda). */
export function parseSubtitleWords(raw) {
  const lines = raw.replace(/\r\n?/g, '\n').split('\n')
  const words = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (!line.includes('-->')) continue
    const [a, b] = line.split('-->')
    const start = parseTime(a)
    const end = parseTime(b)
    if (start === null || end === null) continue
    const textLines = []
    while (i + 1 < lines.length && lines[i + 1].trim() !== '') textLines.push(lines[++i])
    const text = textLines.join(' ').replace(/<[^>]+>/g, '')
    const tokens = normalize(text).split(' ').filter(Boolean)
    const step = (end - start) / Math.max(1, tokens.length)
    tokens.forEach((w, k) => words.push({ w, start: start + k * step, end: start + (k + 1) * step }))
  }
  return words
}

/**
 * Alinha as cenas do roteiro com a transcrição da locução gravada.
 * Procura as primeiras palavras de cada cena perto da posição esperada;
 * se não achar, estima pela proporção de palavras.
 */
export function alignScenesToWords(scenes, words) {
  if (words.length === 0) return { scenes, matched: 0 }
  const tokensPerScene = scenes.map((s) => normalize(s.text).split(' ').filter(Boolean))
  const totalTokens = tokensPerScene.reduce((n, t) => n + t.length, 0) || 1
  const M = words.length
  let ptr = 0
  let cum = 0
  let matched = 0
  const starts = []

  tokensPerScene.forEach((tokens) => {
    const expected = Math.min(M - 1, Math.round((cum / totalTokens) * M))
    const key = tokens.slice(0, 4)
    const need = Math.min(3, key.length)
    const from = ptr
    const to = Math.min(M - 1, Math.max(ptr, expected) + 200)
    let best = -1
    let bestScore = 0
    for (let j = from; j <= to && key.length > 0; j++) {
      let score = 0
      for (let k = 0; k < key.length && j + k < M; k++) if (words[j + k].w === key[k]) score++
      if (score > bestScore) {
        bestScore = score
        best = j
        if (score === key.length) break
      }
    }
    let idx
    if (best >= 0 && bestScore >= need && bestScore >= 1) {
      idx = best
      matched++
    } else {
      idx = Math.max(ptr, expected)
    }
    idx = Math.min(idx, M - 1)
    starts.push(words[idx].start)
    ptr = Math.min(M - 1, idx + Math.max(1, Math.floor(tokens.length * 0.6)))
    cum += tokens.length
  })

  // garante ordem crescente
  for (let i = 1; i < starts.length; i++) if (starts[i] < starts[i - 1]) starts[i] = starts[i - 1]
  const lastEnd = words[M - 1].end
  const next = scenes.map((s, i) => ({
    ...s,
    start: starts[i],
    end: i < scenes.length - 1 ? Math.max(starts[i + 1], starts[i] + 0.04) : Math.max(lastEnd, starts[i] + 0.04),
  }))
  return { scenes: next, matched }
}
