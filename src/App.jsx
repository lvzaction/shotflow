import { useCallback, useEffect, useRef, useState } from 'react'
import { createProject, loadState, sanitizeProject, saveState } from './lib/storage'
import { buildScenes, insertAfter, mergeWithNext, moveScene, retime, splitScene, splitScript } from './lib/script'
import { alignScenesToWords, parseSubtitleWords } from './lib/srt'
import { buildPremiereXml, download, safeFilename } from './lib/premiereXml'
import ScriptPanel from './components/ScriptPanel'
import EditTable from './components/EditTable'
import SetView from './components/SetView'
import { Button, Segmented } from './components/ui'

export default function App() {
  const [state, setState] = useState(loadState)
  const [view, setView] = useState('edit')
  const [scriptOpen, setScriptOpen] = useState(
    () => !state.projects.find((p) => p.id === state.activeId)?.scenes.length,
  )
  const [toast, setToast] = useState(null)
  const [saved, setSaved] = useState(true)
  const stateRef = useRef(state)
  const importRef = useRef(null)

  // ---- persistência automática ----
  useEffect(() => {
    stateRef.current = state
    setSaved(false)
    const t = setTimeout(() => setSaved(saveState(state)), 400)
    return () => clearTimeout(t)
  }, [state])
  useEffect(() => {
    const flush = () => saveState(stateRef.current)
    window.addEventListener('beforeunload', flush)
    return () => window.removeEventListener('beforeunload', flush)
  }, [])

  const notify = useCallback((msg, tone = 'info') => {
    setToast({ msg, tone, id: Date.now() })
  }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 4200)
    return () => clearTimeout(t)
  }, [toast])

  const project = state.projects.find((p) => p.id === state.activeId) ?? state.projects[0]

  const updateProject = useCallback(
    (fn) =>
      setState((s) => ({
        ...s,
        projects: s.projects.map((p) => (p.id === s.activeId ? { ...fn(p), updatedAt: Date.now() } : p)),
      })),
    [],
  )

  const updateScene = useCallback(
    (id, patch) => updateProject((p) => ({ ...p, scenes: p.scenes.map((sc) => (sc.id === id ? { ...sc, ...patch } : sc)) })),
    [updateProject],
  )

  const sceneOp = (op, id, arg) => {
    if (op === 'delete') {
      const sc = project.scenes.find((x) => x.id === id)
      if ((sc.broll || sc.note) && !confirm('Excluir esta cena? O B-roll e as notas dela serão perdidos.')) return
    }
    updateProject((p) => {
      const ops = {
        move: () => moveScene(p.scenes, id, arg),
        insert: () => insertAfter(p.scenes, id),
        split: () => splitScene(p.scenes, id),
        merge: () => mergeWithNext(p.scenes, id),
        delete: () => p.scenes.filter((x) => x.id !== id),
      }
      return { ...p, scenes: ops[op]() }
    })
  }

  // ---- roteiro ----
  const generate = () => {
    const blocks = splitScript(project.script, project.settings.splitMode)
    if (!blocks.length) return
    if (project.scenes.length && !confirm('Gerar de novo a partir do roteiro?\n\nCenas com o mesmo texto mantêm B-roll, notas e status. As outras serão substituídas.')) return
    const { scenes, kept } = buildScenes(blocks, project.settings.wpm, project.scenes)
    updateProject((p) => ({ ...p, scenes }))
    setScriptOpen(false)
    notify(`${scenes.length} cenas geradas${kept ? ` · ${kept} mantidas com suas anotações` : ''}.`)
  }

  const retimeAll = () => {
    updateProject((p) => ({ ...p, scenes: retime(p.scenes, p.settings.wpm) }))
    notify(`Tempos recalculados a ${project.settings.wpm} palavras/min.`)
  }

  const applySrt = (raw) => {
    const words = parseSubtitleWords(raw)
    if (!words.length) return notify('Não encontrei legendas nesse arquivo (.srt ou .vtt).', 'error')
    const { scenes, matched } = alignScenesToWords(project.scenes, words)
    updateProject((p) => ({ ...p, scenes }))
    const total = project.scenes.length
    notify(
      `Timecodes ajustados pela locução: ${matched}/${total} cenas encontradas${matched < total ? ' (as outras foram estimadas — confira)' : ''}.`,
      matched < total * 0.7 ? 'warn' : 'info',
    )
  }

  // ---- projetos ----
  const newProject = () => {
    const name = prompt('Nome do projeto:', 'Novo projeto')
    if (name === null) return
    const p = createProject(name.trim() || 'Novo projeto')
    setState((s) => ({ projects: [p, ...s.projects], activeId: p.id }))
    setView('edit')
    setScriptOpen(true)
  }
  const renameProject = () => {
    const name = prompt('Renomear projeto:', project.name)
    if (name?.trim()) updateProject((p) => ({ ...p, name: name.trim() }))
  }
  const duplicateProject = () => {
    const copy = sanitizeProject({ ...structuredClone(project), id: undefined, name: `${project.name} (cópia)` })
    setState((s) => ({ projects: [copy, ...s.projects], activeId: copy.id }))
    notify('Projeto duplicado.')
  }
  const deleteProject = () => {
    if (!confirm(`Excluir “${project.name}”? Isso não pode ser desfeito (faça um backup .json antes, se quiser).`)) return
    setState((s) => {
      const rest = s.projects.filter((p) => p.id !== s.activeId)
      if (!rest.length) {
        const p = createProject('Meu primeiro projeto')
        return { projects: [p], activeId: p.id }
      }
      return { projects: rest, activeId: rest[0].id }
    })
  }

  // ---- exportação ----
  const exportXml = () => {
    if (!project.scenes.length) return notify('Gere a shotlist antes de exportar.', 'warn')
    download(`${safeFilename(project.name)}_markers.xml`, buildPremiereXml(project), 'application/xml')
    notify('XML exportado. No Premiere: Arquivo › Importar e escolha o .xml.')
  }
  const exportJson = () => {
    download(`${safeFilename(project.name)}.shotflow.json`, JSON.stringify({ shotflow: 1, project }, null, 2), 'application/json')
  }
  // Aceita um ou vários arquivos; cada um pode ter um projeto ({ project }) ou vários ({ projects: [] }).
  const importJson = async (files) => {
    const raws = []
    let bad = 0
    for (const file of files) {
      try {
        const data = JSON.parse(await file.text())
        const list = Array.isArray(data.projects) ? data.projects : [data.project ?? data]
        const ok = list.filter((r) => r && Array.isArray(r.scenes))
        if (!ok.length) throw new Error('formato')
        raws.push(...ok)
      } catch {
        bad++
      }
    }
    if (!raws.length) {
      notify('Arquivo inválido. Use um backup .json do ShotFlow.', 'error')
      return
    }
    const existing = new Set(state.projects.map((p) => p.id))
    const clashes = raws.filter((r) => existing.has(r.id))
    let replace = true
    if (clashes.length) {
      const names = clashes.length === 1 ? `o projeto “${clashes[0].name}”` : `${clashes.length} destes projetos`
      replace = confirm(`Já existe ${names} aqui.\n\nOK = substituir pela versão do arquivo\nCancelar = importar como cópia`)
    }
    const imported = raws.map((raw) =>
      existing.has(raw.id) && !replace
        ? sanitizeProject({ ...raw, id: undefined, name: `${raw.name} (importado)` })
        : sanitizeProject(raw),
    )
    const ids = new Set(imported.map((p) => p.id))
    setState((s) => ({ projects: [...imported, ...s.projects.filter((x) => !ids.has(x.id))], activeId: imported[0].id }))
    const msg = imported.length === 1 ? `Projeto “${imported[0].name}” importado.` : `${imported.length} projetos importados.`
    notify(bad ? `${msg} ${bad} arquivo(s) não puderam ser lidos.` : msg, bad ? 'error' : 'info')
  }

  const hasScenes = project.scenes.length > 0

  return (
    <div className="min-h-dvh">
      {/* barra superior */}
      <header className="sticky top-0 z-30 border-b border-ink-750 bg-ink-900/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1680px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <Logo />
            <span className="text-[15px] font-semibold tracking-tight text-ink-100">ShotFlow</span>
          </div>

          <div className="flex min-w-0 items-center gap-1.5">
            <select
              aria-label="Projeto"
              value={project.id}
              onChange={(e) => setState((s) => ({ ...s, activeId: e.target.value }))}
              className="h-8 max-w-56 truncate rounded-md border border-ink-700 bg-ink-800 px-2 text-sm text-ink-100 outline-none focus:border-cue"
            >
              {state.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <ProjectMenu
              onNew={newProject}
              onRename={renameProject}
              onDuplicate={duplicateProject}
              onDelete={deleteProject}
              onBackup={exportJson}
              onImport={() => importRef.current?.click()}
            />
            <span className={`ml-1 hidden text-[11px] sm:inline ${saved ? 'text-ink-500' : 'text-amber'}`}>{saved ? 'Salvo' : 'Salvando…'}</span>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Segmented
              value={view}
              onChange={setView}
              options={[
                { value: 'edit', label: 'Edição' },
                { value: 'set', label: 'Set' },
                { value: 'client', label: 'Cliente' },
              ]}
            />
            <Button variant="primary" onClick={exportXml} disabled={!hasScenes} title="Baixa um .xml com um marcador por cena para importar no Premiere">
              <span className="hidden sm:inline">Exportar</span> XML Premiere
            </Button>
            <input
              ref={importRef}
              type="file"
              accept=".json,application/json"
              multiple
              className="hidden"
              onChange={(e) => {
                const files = [...(e.target.files || [])]
                if (files.length) importJson(files)
                e.target.value = ''
              }}
            />
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-[1680px] flex-col gap-4 px-4 py-4">
        {view === 'edit' && (
          <>
            <ScriptPanel
              project={project}
              open={scriptOpen || !hasScenes}
              setOpen={setScriptOpen}
              onScriptChange={(script) => updateProject((p) => ({ ...p, script }))}
              onSettings={(patch) => updateProject((p) => ({ ...p, settings: { ...p.settings, ...patch } }))}
              onGenerate={generate}
              onRetime={retimeAll}
              onSrt={applySrt}
            />
            {hasScenes ? (
              <EditTable project={project} onUpdate={updateScene} onOp={sceneOp} />
            ) : (
              <EmptyState />
            )}
          </>
        )}
        {view !== 'edit' &&
          (hasScenes ? (
            <SetView project={project} onUpdate={updateScene} readOnly={view === 'client'} />
          ) : (
            <EmptyState onBack={() => setView('edit')} />
          ))}
      </main>

      {toast && (
        <div
          key={toast.id}
          role="status"
          className={`fixed bottom-5 left-1/2 z-50 max-w-[92vw] -translate-x-1/2 rounded-lg border px-4 py-2.5 text-sm shadow-2xl shadow-black/50 ${
            toast.tone === 'error'
              ? 'border-red-500/40 bg-[#2a1618] text-red-200'
              : toast.tone === 'warn'
                ? 'border-amber/40 bg-[#2a2214] text-amber'
                : 'border-ink-600 bg-ink-800 text-ink-100'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  )
}

function ProjectMenu({ onNew, onRename, onDuplicate, onDelete, onBackup, onImport }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  useEffect(() => {
    if (!open) return
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])
  const item = (label, fn, danger) => (
    <button
      type="button"
      role="menuitem"
      onClick={() => {
        setOpen(false)
        fn()
      }}
      className={`block w-full px-3 py-2 text-left text-sm hover:bg-ink-700 ${danger ? 'text-red-300' : 'text-ink-200'}`}
    >
      {label}
    </button>
  )
  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label="Opções do projeto"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="grid h-8 w-8 place-items-center rounded-md border border-ink-700 bg-ink-800 text-ink-300 hover:text-ink-100"
      >
        ⋯
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-9 z-40 w-52 overflow-hidden rounded-lg border border-ink-700 bg-ink-800 py-1 shadow-2xl shadow-black/50">
          {item('Novo projeto', onNew)}
          {item('Renomear', onRename)}
          {item('Duplicar', onDuplicate)}
          <div className="my-1 border-t border-ink-700" />
          {item('Baixar backup (.json)', onBackup)}
          {item('Importar backup…', onImport)}
          <div className="my-1 border-t border-ink-700" />
          {item('Excluir projeto', onDelete, true)}
        </div>
      )}
    </div>
  )
}

function EmptyState({ onBack }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-ink-700 px-6 py-16 text-center">
      <p className="text-base text-ink-200">Nenhuma cena ainda</p>
      <p className="max-w-md text-sm text-ink-400">
        Cole o roteiro, ajuste o ritmo de leitura e clique em <span className="text-amber">Gerar shotlist</span>. Cada bloco vira uma cena com timecode estimado.
      </p>
      {onBack && <Button onClick={onBack}>Ir para o roteiro</Button>}
    </div>
  )
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-7" aria-hidden>
      <rect width="32" height="32" rx="7" fill="#212226" />
      <rect x="6" y="9" width="14" height="14" rx="2" fill="#4c8dff" />
      <path d="M21 13l6-3v12l-6-3z" fill="#f5a524" />
    </svg>
  )
}
