import { ASSET_TYPES, STATUSES, countWords } from '../lib/script'
import { formatDuration } from '../lib/timecode'
import { SHOTS } from '../lib/shots'
import { ASSET_STYLE, IconButton, STATUS_STYLE, StockLinks, TcInput } from './ui'

export default function EditTable({ project, onUpdate, onOp }) {
  const { scenes, settings } = project
  const { fps, startTC } = settings

  return (
    <div className="overflow-x-auto rounded-xl border border-ink-750 bg-ink-850">
      <table className="w-full min-w-[1560px] table-fixed border-collapse text-left text-sm">
        <thead className="sticky top-0 z-10 bg-ink-800 text-[11px] font-semibold tracking-wide text-ink-400 uppercase">
          <tr className="[&>th]:border-b [&>th]:border-ink-700 [&>th]:px-2 [&>th]:py-2.5">
            <th className="w-11 text-center">#</th>
            <th className="w-[140px]">In / Out</th>
            <th className="w-[24%]">Fala (A-roll)</th>
            <th className="w-[22%]">Descrição visual (B-roll)</th>
            <th className="w-[176px]">Plano</th>
            <th className="w-[168px]">Tipo</th>
            <th className="w-[15%]">Termos de busca</th>
            <th className="w-[15%]">Nota do set / take</th>
            <th className="w-[132px]">Status</th>
            <th className="w-[104px]" />
          </tr>
        </thead>
        <tbody>
          {scenes.map((s, i) => {
            const st = STATUS_STYLE[s.status]
            const dim = s.status === 'Descartado'
            return (
              <tr
                key={s.id}
                className={`group align-top border-b border-ink-750 last:border-0 hover:bg-ink-800/60 ${dim ? 'opacity-50' : ''}`}
              >
                <td className="relative py-2 text-center">
                  <span className={`absolute inset-y-0 left-0 w-[3px] ${st.dot}`} aria-hidden />
                  <span className="font-mono text-xs text-ink-400 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                </td>
                <td className="px-1 py-1.5">
                  <TcInput label={`In da cena ${i + 1}`} seconds={s.start} fps={fps} startTC={startTC} onCommit={(v) => onUpdate(s.id, { start: v, end: Math.max(v + 0.04, s.end) })} />
                  <TcInput label={`Out da cena ${i + 1}`} seconds={s.end} fps={fps} startTC={startTC} className="text-ink-400" onCommit={(v) => onUpdate(s.id, { end: Math.max(v, s.start + 0.04) })} />
                  <div className="px-2 pt-0.5 text-[11px] text-ink-500 tabular-nums">
                    {formatDuration(s.end - s.start)} · {countWords(s.text)}p
                  </div>
                </td>
                <td className="px-1 py-1.5">
                  <textarea className="cell autogrow" value={s.text} placeholder="Fala…" onChange={(e) => onUpdate(s.id, { text: e.target.value })} />
                </td>
                <td className="px-1 py-1.5">
                  <textarea className="cell autogrow" value={s.broll} placeholder="O que aparece na tela…" onChange={(e) => onUpdate(s.id, { broll: e.target.value })} />
                </td>
                <td className="px-1 py-1.5">
                  <select
                    aria-label={`Plano da cena ${i + 1}`}
                    className={`cell font-medium ${s.shot ? 'text-ink-100' : 'text-ink-500'}`}
                    value={s.shot || ''}
                    onChange={(e) => onUpdate(s.id, { shot: e.target.value })}
                  >
                    <option value="">— escolher plano</option>
                    {SHOTS.map((sh) => (
                      <option key={sh.id} value={sh.id}>
                        {sh.short} · {sh.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-1 py-1.5">
                  <select className={`cell font-medium ${ASSET_STYLE[s.assetType]}`} value={s.assetType} onChange={(e) => onUpdate(s.id, { assetType: e.target.value })}>
                    {ASSET_TYPES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </td>
                <td className="px-1 py-1.5">
                  <input className="cell" value={s.searchTerms} placeholder="ex: city night, aerial" onChange={(e) => onUpdate(s.id, { searchTerms: e.target.value })} />
                  <StockLinks terms={s.searchTerms} />
                </td>
                <td className="px-1 py-1.5">
                  <textarea className="cell autogrow" value={s.note} placeholder="Take bom: 3…" onChange={(e) => onUpdate(s.id, { note: e.target.value })} />
                </td>
                <td className="px-1 py-1.5">
                  <select className={`cell font-medium ${st.text}`} value={s.status} onChange={(e) => onUpdate(s.id, { status: e.target.value })}>
                    {STATUSES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </td>
                <td className="px-1 py-1.5">
                  <div className="grid grid-cols-3 gap-0.5 opacity-60 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                    <IconButton title="Subir" disabled={i === 0} onClick={() => onOp('move', s.id, -1)}>↑</IconButton>
                    <IconButton title="Descer" disabled={i === scenes.length - 1} onClick={() => onOp('move', s.id, 1)}>↓</IconButton>
                    <IconButton title="Inserir cena abaixo" onClick={() => onOp('insert', s.id)}>+</IconButton>
                    <IconButton title="Dividir cena em duas" onClick={() => onOp('split', s.id)}>⫽</IconButton>
                    <IconButton title="Juntar com a próxima" disabled={i === scenes.length - 1} onClick={() => onOp('merge', s.id)}>⤓</IconButton>
                    <IconButton title="Excluir cena" className="hover:!bg-red-500/15 hover:!text-red-300" onClick={() => onOp('delete', s.id)}>✕</IconButton>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
