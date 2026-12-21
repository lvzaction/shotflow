import { fpsInfo, secondsToFrames, tcToFrames } from './timecode.js'
import { shotById } from './shots.js'

const esc = (s) =>
  String(s ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const clip = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)

export function markerName(scene, index) {
  let label = scene.broll.trim() || scene.text.trim()
  const shot = shotById(scene.shot)
  if (shot) {
    // evita "PM · PM, ela fala…": tira o plano do começo da descrição
    const words = [shot.label, shot.label.split(' (')[0], shot.short].map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
    const stripped = label.replace(new RegExp(`^(${words.join('|')})\\s*[,:;\\-–—]\\s*`, 'i'), '')
    if (stripped) label = stripped.charAt(0).toUpperCase() + stripped.slice(1)
  }
  return `#${String(index + 1).padStart(2, '0')} ${shot ? `${shot.short} · ` : ''}${clip(label, 60)}`
}

export function markerComment(scene) {
  const lines = []
  const shot = shotById(scene.shot)
  if (shot) lines.push(`PLANO: ${shot.label}`)
  if (scene.broll.trim()) lines.push(`B-ROLL: ${scene.broll.trim()}`)
  lines.push(`TIPO: ${scene.assetType}`)
  if (scene.searchTerms.trim()) lines.push(`BUSCA: ${scene.searchTerms.trim()}`)
  if (scene.note.trim()) lines.push(`SET: ${scene.note.trim()}`)
  lines.push(`STATUS: ${scene.status}`)
  if (scene.text.trim()) lines.push(`FALA: ${scene.text.trim()}`)
  return lines.join('\n')
}

/**
 * Gera um FCP 7 XML (xmeml v4) com uma sequência vazia cheia de marcadores.
 * No Premiere: Arquivo > Importar > escolher o .xml. A sequência aparece no
 * painel Projeto com um marcador por cena; dá para copiar/colar os clipes ou
 * usá-la como base da edição.
 */
export function buildPremiereXml(project) {
  const { settings, scenes, name } = project
  const info = fpsInfo(settings.fps)
  const rate = `<rate><timebase>${info.timebase}</timebase><ntsc>${info.ntsc ? 'TRUE' : 'FALSE'}</ntsc></rate>`
  const startFrame = tcToFrames(settings.startTC, settings.fps) ?? 0
  const [width, height] = (settings.resolution || '1920x1080').split('x').map(Number)

  const exported = scenes
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => s.status !== 'Descartado')

  const markers = exported.map(({ s, i }) => {
    const inF = secondsToFrames(s.start, settings.fps)
    let outF = secondsToFrames(s.end, settings.fps)
    if (outF <= inF) outF = inF + 1
    return `      <marker>
        <comment>${esc(markerComment(s))}</comment>
        <name>${esc(markerName(s, i))}</name>
        <in>${inF}</in>
        <out>${outF}</out>
      </marker>`
  })

  const lastOut = scenes.reduce((m, s) => Math.max(m, secondsToFrames(s.end, settings.fps)), 0)
  const duration = Math.max(1, lastOut)
  const seqName = `ShotFlow - ${name}`

  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE xmeml>
<xmeml version="4">
  <sequence id="shotflow-sequence">
    <name>${esc(seqName)}</name>
    <duration>${duration}</duration>
    ${rate}
    <timecode>
      ${rate}
      <string>${esc(settings.startTC)}</string>
      <frame>${startFrame}</frame>
      <displayformat>NDF</displayformat>
    </timecode>
    <media>
      <video>
        <format>
          <samplecharacteristics>
            ${rate}
            <width>${width}</width>
            <height>${height}</height>
            <anamorphic>FALSE</anamorphic>
            <pixelaspectratio>square</pixelaspectratio>
            <fielddominance>none</fielddominance>
          </samplecharacteristics>
        </format>
        <track></track>
      </video>
      <audio>
        <track></track>
      </audio>
    </media>
${markers.join('\n')}
  </sequence>
</xmeml>
`
}

export function safeFilename(name) {
  return (
    name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9-_ ]/g, '')
      .trim()
      .replace(/\s+/g, '_') || 'shotflow'
  )
}

export function download(filename, content, type) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
