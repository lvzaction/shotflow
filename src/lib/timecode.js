// Frame rates suportados. `timebase` é o número inteiro usado no timecode (NDF);
// `real` é a taxa verdadeira, usada para converter segundos em frames.
export const FPS_OPTIONS = [
  { value: '23.976', timebase: 24, ntsc: true, real: 24000 / 1001 },
  { value: '24', timebase: 24, ntsc: false, real: 24 },
  { value: '25', timebase: 25, ntsc: false, real: 25 },
  { value: '29.97', timebase: 30, ntsc: true, real: 30000 / 1001 },
  { value: '30', timebase: 30, ntsc: false, real: 30 },
  { value: '50', timebase: 50, ntsc: false, real: 50 },
  { value: '59.94', timebase: 60, ntsc: true, real: 60000 / 1001 },
  { value: '60', timebase: 60, ntsc: false, real: 60 },
]

export function fpsInfo(fps) {
  return FPS_OPTIONS.find((o) => o.value === String(fps)) ?? FPS_OPTIONS[2]
}

export function secondsToFrames(sec, fps) {
  return Math.round(Math.max(0, sec) * fpsInfo(fps).real)
}

export function framesToSeconds(frames, fps) {
  return frames / fpsInfo(fps).real
}

const pad = (n) => String(n).padStart(2, '0')

export function framesToTC(frames, fps) {
  const tb = fpsInfo(fps).timebase
  const total = Math.max(0, Math.round(frames))
  const f = total % tb
  const s = Math.floor(total / tb)
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(f)}`
}

// Aceita "HH:MM:SS:FF", "MM:SS:FF", "SS:FF" (separadores : ; ou .). Retorna null se inválido.
export function tcToFrames(str, fps) {
  if (typeof str !== 'string') return null
  const parts = str.trim().split(/[:;.]/).filter((p) => p !== '')
  if (parts.length === 0 || parts.length > 4 || parts.some((p) => !/^\d+$/.test(p))) return null
  while (parts.length < 4) parts.unshift('0')
  const [h, m, s, f] = parts.map(Number)
  const tb = fpsInfo(fps).timebase
  if (m > 59 || s > 59 || f >= tb) return null
  return ((h * 60 + m) * 60 + s) * tb + f
}

/** Segundos (relativos ao início) → timecode absoluto, somando o TC inicial da sequência. */
export function secondsToTC(sec, fps, startTC = '00:00:00:00') {
  const offset = tcToFrames(startTC, fps) ?? 0
  return framesToTC(secondsToFrames(sec, fps) + offset, fps)
}

/** Timecode absoluto → segundos relativos ao início. Retorna null se inválido. */
export function tcToSeconds(tc, fps, startTC = '00:00:00:00') {
  const frames = tcToFrames(tc, fps)
  if (frames === null) return null
  const offset = tcToFrames(startTC, fps) ?? 0
  return Math.max(0, framesToSeconds(frames - offset, fps))
}

export function formatDuration(sec) {
  if (!isFinite(sec)) return '—'
  if (sec < 60) return `${sec.toFixed(1)}s`
  const m = Math.floor(sec / 60)
  return `${m}m${String(Math.round(sec % 60)).padStart(2, '0')}s`
}
