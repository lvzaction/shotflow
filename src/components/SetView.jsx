import { useState } from 'react'
import { STATUSES } from '../lib/script'
import { secondsToTC } from '../lib/timecode'
import { shotById } from '../lib/shots'
import ShotIllustration from './ShotIllustration'
import { ASSET_STYLE, STATUS_STYLE, Segmented, StatusPill } from './ui'

/** Cards grandes para tablet/celular. `readOnly` = visão do cliente. */
export default function SetView({ project, onUpdate, readOnly = false }) {
  const { scenes, settings } = project
  const [filter, setFilter] = useState('all')

  const visible = scenes
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => (filter === 'todo' ? s.status === 'Pendente' : true))

  const done = scenes.filter((s) => s.status === 'Gravado' || s.status === 'Na Timeline').length
  const active = scenes.filter((s) => s.status !== 'Descartado').length

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-ink-750 bg-ink-850 px-4 py-3">
        <div className="min-w-48 flex-1">
          <div className="mb-1.5 flex justify-between text-xs text-ink-400">
            <span>{readOnly ? 'Andamento da captação' : 'Progresso do set'}</span>
            <span className="tabular-nums text-ink-200">
              {done}/{active} cenas
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-ink-700">
            <div className="h-full rounded-full bg-cue transition-[width]" style={{ width: `${active ? (done / active) * 100 : 0}%` }} />
          </div>
        </div>
        {!readOnly && (
          <Segmented
            size="sm"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'Todas' },
              { value: 'todo', label: 'Só pendentes' },
            ]}
          />
        )}
      </div>

      {visible.length === 0 && (
        <p className="py-16 text-center text-ink-400">{filter === 'todo' ? 'Nada pendente. Bom trabalho! 🎬' : 'Nenhuma cena ainda.'}</p>
      )}

      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
        {visible.map(({ s, i }) => (
          <SceneCard key={s.id} scene={s} index={i} settings={settings} onUpdate={onUpdate} readOnly={readOnly} />
        ))}
      </div>
    </div>
  )
}

function SceneCard({ scene: s, index, settings, onUpdate, readOnly }) {
  const st = STATUS_STYLE[s.status]
  const dim = s.status === 'Descartado'
  const shot = shotById(s.shot)
  const [rw, rh] = (settings.resolution || '1920x1080').split('x').map(Number)
  const vertical = rh > rw
  return (
    <article className={`flex flex-col overflow-hidden rounded-2xl border border-ink-750 bg-ink-850 ${dim ? 'opacity-50' : ''}`}>
      <div className={`h-1 ${st.dot}`} />
      <header className="flex items-center justify-between gap-2 px-5 pt-4">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-2xl font-semibold text-ink-100 tabular-nums">{String(index + 1).padStart(2, '0')}</span>
          <span className="font-mono text-xs text-ink-400 tabular-nums">{secondsToTC(s.start, settings.fps, settings.startTC)}</span>
        </div>
        <span className={`text-xs font-semibold tracking-wide uppercase ${ASSET_STYLE[s.assetType]}`}>{s.assetType}</span>
      </header>

      <div className="flex flex-1 flex-col gap-3 px-5 py-4">
        <div className="flex gap-4">
          {shot && (
            <figure className="shrink-0">
              <ShotIllustration shot={s.shot} resolution={settings.resolution} className={`block ${vertical ? 'w-24' : 'w-40'}`} />
            </figure>
          )}
          <div className="min-w-0">
            {shot && <p className="mb-2 text-sm font-semibold text-amber">{shot.label}</p>}
            <h3 className="mb-1 text-[11px] font-semibold tracking-wide text-ink-500 uppercase">B-roll</h3>
            <p className={`text-lg leading-snug ${s.broll ? 'text-ink-100' : 'text-ink-500 italic'}`}>{s.broll || 'Sem descrição visual'}</p>
          </div>
        </div>
        <div>
          <h3 className="mb-1 text-[11px] font-semibold tracking-wide text-ink-500 uppercase">Fala</h3>
          {s.text ? (
            <p className="text-sm leading-relaxed text-ink-300">{s.text}</p>
          ) : (
            <p className="text-sm text-ink-500 italic">Sem fala — só imagem e som ambiente</p>
          )}
        </div>
        {s.searchTerms && <p className="text-xs text-ink-500">Busca: {s.searchTerms}</p>}

        {readOnly ? (
          <div className="mt-auto flex items-center justify-between gap-2 pt-2">
            <StatusPill status={s.status} />
            {s.note && <span className="truncate text-xs text-ink-400">{s.note}</span>}
          </div>
        ) : (
          <div className="mt-auto flex flex-col gap-3 pt-2">
            <textarea
              value={s.note}
              onChange={(e) => onUpdate(s.id, { note: e.target.value })}
              placeholder="Nota rápida do take…"
              className="autogrow w-full resize-none rounded-lg border border-ink-700 bg-ink-950 px-3 py-2.5 text-base text-ink-100 outline-none placeholder:text-ink-500 focus:border-cue"
            />
            <div className="grid grid-cols-3 gap-2">
              {STATUSES.filter((x) => x !== 'Descartado').map((status) => {
                const on = s.status === status
                const sst = STATUS_STYLE[status]
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => onUpdate(s.id, { status: on && status !== 'Pendente' ? 'Pendente' : status })}
                    aria-pressed={on}
                    className={`min-h-12 rounded-xl border text-sm font-semibold transition-colors active:scale-[0.98] ${
                      on ? `${sst.ring} ${sst.text}` : 'border-ink-700 bg-ink-800 text-ink-400 hover:text-ink-200'
                    }`}
                  >
                    {status === 'Gravado' && on ? '✓ Gravado' : status}
                  </button>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </article>
  )
}
