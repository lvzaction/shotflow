import { useRef } from 'react'
import { FPS_OPTIONS, formatDuration } from '../lib/timecode'
import { countWords, sceneDuration, splitScript } from '../lib/script'
import { Button, Field, Segmented, inputCls } from './ui'

export default function ScriptPanel({ project, onScriptChange, onSettings, onGenerate, onRetime, onSrt, open, setOpen }) {
  const { script, settings, scenes } = project
  const blocks = splitScript(script, settings.splitMode)
  const words = blocks.reduce((n, b) => n + countWords(b.text), 0)
  const total = blocks.reduce((n, b) => n + sceneDuration(b, settings.wpm), 0)
  const fileRef = useRef(null)

  return (
    <section className="rounded-xl border border-ink-750 bg-ink-850">
      <header className="flex flex-wrap items-center gap-3 border-b border-ink-750 px-4 py-2.5">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="flex items-center gap-2 text-sm font-semibold text-ink-100"
          aria-expanded={open}
        >
          <span className={`inline-block text-ink-400 transition-transform ${open ? 'rotate-90' : ''}`}>▸</span>
          Roteiro
        </button>
        <span className="text-xs text-ink-500 tabular-nums">
          {words} palavras · ~{formatDuration(total)} a {settings.wpm} ppm
        </span>
      </header>

      {open && (
        <div className="grid gap-4 p-4 lg:grid-cols-[1fr_260px]">
          <div className="flex flex-col gap-3">
            <textarea
              value={script}
              onChange={(e) => onScriptChange(e.target.value)}
              placeholder={'Cole o roteiro completo aqui.\n\nSepare os blocos com uma linha em branco — cada parágrafo vira uma cena (ou escolha “por frase”).\n\n(indicação de cena) numa linha sozinha abre uma cena nova e vira o B-roll dela.\n[conferir: algo] dentro da fala vira nota do set.'}
              className="min-h-56 w-full resize-y rounded-lg border border-ink-700 bg-ink-950 p-3 text-sm leading-relaxed text-ink-100 outline-none placeholder:text-ink-500 focus:border-cue"
            />
            <div className="flex flex-wrap items-center gap-3">
              <Segmented
                size="sm"
                value={settings.splitMode}
                onChange={(v) => onSettings({ splitMode: v })}
                options={[
                  { value: 'paragraph', label: 'Por parágrafo' },
                  { value: 'sentence', label: 'Por frase' },
                ]}
              />
              <Button variant="amber" onClick={onGenerate} disabled={!script.trim()}>
                Gerar shotlist
              </Button>
              {scenes.length > 0 && (
                <span className="text-xs text-ink-500">Cenas com o mesmo texto mantêm B-roll, notas e status.</span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Frame rate">
                <select value={settings.fps} onChange={(e) => onSettings({ fps: e.target.value })} className={inputCls}>
                  {FPS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.value} fps
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Palavras/min">
                <input
                  type="number"
                  min={60}
                  max={260}
                  step={5}
                  value={settings.wpm}
                  onChange={(e) => onSettings({ wpm: Math.max(40, Number(e.target.value) || 150) })}
                  className={`${inputCls} tabular-nums`}
                />
              </Field>
            </div>
            <Field label="TC inicial da sequência">
              <input
                value={settings.startTC}
                onChange={(e) => onSettings({ startTC: e.target.value })}
                className={`${inputCls} font-mono tabular-nums`}
                spellCheck={false}
              />
            </Field>
            <Field label="Formato">
              <select value={settings.resolution} onChange={(e) => onSettings({ resolution: e.target.value })} className={inputCls}>
                <option value="1920x1080">1920×1080 (16:9)</option>
                <option value="3840x2160">3840×2160 (4K)</option>
                <option value="1080x1920">1080×1920 (vertical 9:16)</option>
                <option value="1080x1080">1080×1080 (quadrado)</option>
              </select>
            </Field>
            <div className="mt-1 flex flex-col gap-2 border-t border-ink-750 pt-3">
              <Button onClick={onRetime} disabled={!scenes.length}>
                Recalcular tempos pelo ritmo
              </Button>
              <Button onClick={() => fileRef.current?.click()} disabled={!scenes.length} title="Use a legenda/transcrição da locução gravada">
                Ajustar pela locução (.srt)
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept=".srt,.vtt,text/plain"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0]
                  if (f) onSrt(await f.text())
                  e.target.value = ''
                }}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
