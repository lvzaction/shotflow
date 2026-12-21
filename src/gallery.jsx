// Galeria de todos os planos nos dois formatos — abrir em /galeria.html
import { createRoot } from 'react-dom/client'
import './index.css'
import { SHOTS } from './lib/shots'
import ShotIllustration from './components/ShotIllustration'

function Gallery() {
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-10 p-6">
      <h1 className="text-xl font-semibold text-ink-100">Galeria de planos</h1>
      {[
        ['Vertical 9:16', '1080x1920', 'w-28'],
        ['Horizontal 16:9', '1920x1080', 'w-56'],
      ].map(([title, res, w]) => (
        <section key={res}>
          <h2 className="mb-4 text-sm font-semibold tracking-wide text-ink-400 uppercase">{title}</h2>
          <div className="flex flex-wrap gap-5">
            {SHOTS.map((s) => (
              <figure key={s.id} className="flex flex-col gap-2">
                <ShotIllustration shot={s.id} resolution={res} className={`block ${w}`} />
                <figcaption className="text-xs text-ink-300">{s.label}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </main>
  )
}

createRoot(document.getElementById('root')).render(<Gallery />)
