// Gera a shotlist e o XML do Premiere a partir de um roteiro .txt, sem abrir o app.
// Uso: node exemplos/gerar.mjs exemplos/oleos-essenciais.txt "Nome do projeto"
import { readFileSync, writeFileSync } from 'node:fs'
import { splitScript, buildScenes } from '../src/lib/script.js'
import { buildPremiereXml, safeFilename } from '../src/lib/premiereXml.js'
import { secondsToTC } from '../src/lib/timecode.js'
import { DEFAULT_SETTINGS } from '../src/lib/storage.js'

const [file, name = 'Roteiro'] = process.argv.slice(2)
const settings = { ...DEFAULT_SETTINGS, fps: '29.97', resolution: '1080x1920' }
const { scenes } = buildScenes(splitScript(readFileSync(file, 'utf8'), settings.splitMode), settings.wpm)
const project = { name, settings, scenes }
for (const [i, s] of scenes.entries())
  console.log(`${String(i + 1).padStart(2, '0')} ${secondsToTC(s.start, settings.fps)}  [${s.broll}]  ${s.text}${s.note ? `\n   nota: ${s.note}` : ''}`)
const out = file.replace(/\.txt$/, '') + '_markers.xml'
writeFileSync(out, buildPremiereXml(project))
writeFileSync(file.replace(/\.txt$/, '') + '.shotflow.json', JSON.stringify({ shotflow: 1, project: { id: safeFilename(name), script: readFileSync(file, 'utf8'), ...project } }, null, 2))
console.log(`\nTotal: ${secondsToTC(scenes.at(-1).end, settings.fps)} · XML: ${out}`)
