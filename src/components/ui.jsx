import { useEffect, useState } from 'react'
import { secondsToTC, tcToSeconds } from '../lib/timecode'

export function Button({ variant = 'ghost', className = '', ...props }) {
  const styles = {
    primary: 'bg-cue text-white hover:bg-[#6aa0ff] border-cue',
    amber: 'bg-amber text-ink-950 hover:bg-[#ffb94a] border-amber',
    ghost: 'bg-ink-800 text-ink-200 hover:bg-ink-750 hover:text-ink-100 border-ink-700',
    danger: 'bg-transparent text-red-300 hover:bg-red-500/10 border-red-500/30',
  }
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cue ${styles[variant]} ${className}`}
      {...props}
    />
  )
}

export function IconButton({ title, className = '', ...props }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      className={`grid size-7 place-items-center rounded text-ink-400 hover:bg-ink-700 hover:text-ink-100 disabled:opacity-30 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-cue ${className}`}
      {...props}
    />
  )
}

export function Segmented({ value, onChange, options, size = 'md' }) {
  return (
    <div className="inline-flex rounded-lg border border-ink-700 bg-ink-950 p-0.5" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-md font-medium transition-colors ${size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'} ${
            value === o.value ? 'bg-ink-700 text-ink-100 shadow-sm' : 'text-ink-400 hover:text-ink-200'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export const STATUS_STYLE = {
  Pendente: { dot: 'bg-amber', text: 'text-amber', ring: 'border-amber/40 bg-amber/10' },
  Gravado: { dot: 'bg-cue', text: 'text-cue', ring: 'border-cue/40 bg-cue/10' },
  'Na Timeline': { dot: 'bg-go', text: 'text-go', ring: 'border-go/40 bg-go/10' },
  Descartado: { dot: 'bg-ink-500', text: 'text-ink-400', ring: 'border-ink-600 bg-ink-800' },
}

export const ASSET_STYLE = {
  'Gravação Externa': 'text-cue',
  'Banco de Imagens': 'text-violet-300',
  'Motion/Texto': 'text-amber',
  'Screen Record': 'text-teal-300',
  'Foto/Print': 'text-pink-300',
  'Só A-roll': 'text-ink-400',
}

export function StatusPill({ status }) {
  const st = STATUS_STYLE[status] ?? STATUS_STYLE.Pendente
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium ${st.ring} ${st.text}`}>
      <span className={`size-1.5 rounded-full ${st.dot}`} />
      {status}
    </span>
  )
}

/** Campo de timecode: edita como texto e só aplica ao sair do campo (ou Enter). */
export function TcInput({ seconds, fps, startTC, onCommit, className = '', label }) {
  const formatted = secondsToTC(seconds, fps, startTC)
  const [draft, setDraft] = useState(formatted)
  const [invalid, setInvalid] = useState(false)
  useEffect(() => {
    setDraft(formatted)
    setInvalid(false)
  }, [formatted])

  const commit = () => {
    const s = tcToSeconds(draft, fps, startTC)
    if (s === null) {
      setInvalid(true)
      setTimeout(() => {
        setDraft(formatted)
        setInvalid(false)
      }, 900)
      return
    }
    onCommit(s)
  }

  return (
    <input
      aria-label={label}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
      spellCheck={false}
      className={`cell font-mono text-[13px] tabular-nums ${invalid ? '!border-red-500 !text-red-300' : ''} ${className}`}
    />
  )
}

const enc = encodeURIComponent
export function StockLinks({ terms }) {
  const q = terms.split(',')[0]?.trim()
  if (!q) return null
  const links = [
    ['Pexels', `https://www.pexels.com/search/videos/${enc(q)}/`],
    ['Storyblocks', `https://www.storyblocks.com/all-video/search/${enc(q.replace(/\s+/g, '-'))}`],
    ['YouTube', `https://www.youtube.com/results?search_query=${enc(q)}`],
  ]
  return (
    <div className="flex flex-wrap gap-x-2 px-2 text-[11px]">
      {links.map(([label, href]) => (
        <a key={label} href={href} target="_blank" rel="noreferrer noopener" className="text-ink-500 hover:text-cue underline-offset-2 hover:underline">
          {label} ↗
        </a>
      ))}
    </div>
  )
}

export function Field({ label, children, hint }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] font-semibold tracking-wide text-ink-400 uppercase">{label}</span>
      {children}
      {hint && <span className="text-[11px] text-ink-500">{hint}</span>}
    </label>
  )
}

export const inputCls =
  'h-9 rounded-md border border-ink-700 bg-ink-950 px-2.5 text-sm text-ink-100 outline-none focus:border-cue placeholder:text-ink-500'
