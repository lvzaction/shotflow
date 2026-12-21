import { shotById } from '../lib/shots'

// Paleta dos desenhos
const BG = '#121316'
const BG2 = '#1a1b20'
const FIG = '#9aa0ab'
const FIG2 = '#81868f'
const LINE = '#2a2c32'
const GLASS = '#b8741f'
const GLASS_HI = '#f5a524'
const LABEL = '#e6dcc6'
const CAP = '#5a5e68'
const BULB = '#3c3f46'

// ---- silhueta humana, em "cabeças": topo da cabeça em y=0, pés em y=7.5 ----
const mirror = (pts) => [...pts, ...pts.slice().reverse().map(([x, y]) => [-x, y])]
const poly = (pts) => 'M' + pts.map(([x, y]) => `${x} ${y}`).join('L') + 'Z'

const TORSO = poly(
  mirror([
    [0.001, 4.15],
    [0.09, 4.3],
    [0.12, 7.5],
    [0.55, 7.5],
    [0.66, 7.3],
    [0.8, 3.8],
    [0.84, 3.45],
    [0.72, 3.0],
    [0.95, 1.8],
    [0.98, 1.55],
    [0.85, 1.42],
    [0.2, 1.28],
    [0.16, 1.18],
    [0.16, 0.9],
  ]).reverse(),
)
const ARM = [
  [0.88, 1.45],
  [1.08, 1.7],
  [1.13, 2.6],
  [1.06, 3.55],
  [0.99, 3.92],
  [0.84, 3.86],
  [0.86, 3.5],
  [0.84, 2.3],
  [0.8, 1.7],
]
const ARM_R = poly(ARM)
const ARM_L = poly(ARM.map(([x, y]) => [-x, y]))

function Person({ crop, W }) {
  const [top, bottom] = crop
  const s = 100 / (bottom - top)
  const wide = bottom > 8
  return (
    <g>
      {wide && (
        <>
          {/* chão e horizonte */}
          <rect x={0} y={(7.5 - top) * s} width={W} height={100} fill={BG2} />
          <line x1={0} x2={W} y1={(7.5 - top) * s} y2={(7.5 - top) * s} stroke={LINE} strokeWidth={0.6} />
        </>
      )}
      {bottom > 12 && (
        <>
          <path d={`M0 ${(7.5 - top) * s} L${W * 0.25} ${(4 - top) * s} L${W * 0.45} ${(6 - top) * s} L${W * 0.7} ${(2 - top) * s} L${W} ${(6.5 - top) * s} L${W} ${(7.5 - top) * s}Z`} fill="#1d1f24" />
          <circle cx={W * 0.78} cy={18} r={5} fill={GLASS} opacity={0.55} />
        </>
      )}
      <g transform={`translate(${W / 2} ${-top * s}) scale(${s})`}>
        <path d={TORSO} fill={FIG} stroke={FIG} strokeWidth={0.04} strokeLinejoin="round" />
        <path d={ARM_R} fill={FIG2} />
        <path d={ARM_L} fill={FIG2} />
        <ellipse cx={0} cy={0.5} rx={0.4} ry={0.5} fill={FIG} />
        <ellipse cx={-0.15} cy={0.47} rx={0.055} ry={0.035} fill={BG} />
        <ellipse cx={0.15} cy={0.47} rx={0.055} ry={0.035} fill={BG} />
        <path d="M-0.09 0.74 Q0 0.79 0.09 0.74" fill="none" stroke={BG} strokeWidth={0.025} strokeLinecap="round" />
      </g>
    </g>
  )
}

/** Frasco conta-gotas (homenagem aos óleos da massagem). Altura 100, centrado em x=0. */
function Bottle({ x, y, scale = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx={0} cy={6} rx={6.5} ry={7} fill={BULB} />
      <rect x={-9} y={11} width={18} height={11} rx={2} fill={CAP} />
      <line x1={-9} x2={9} y1={14} y2={14} stroke={BG} strokeWidth={0.6} opacity={0.5} />
      <line x1={-9} x2={9} y1={17} y2={17} stroke={BG} strokeWidth={0.6} opacity={0.5} />
      <rect x={-6} y={21} width={12} height={8} fill={GLASS} />
      <path d="M-6 29 Q-18 31 -18 40 L-18 94 Q-18 100 -12 100 L12 100 Q18 100 18 94 L18 40 Q18 31 6 29Z" fill={GLASS} />
      <path d="M-13 42 L-13 92" stroke={GLASS_HI} strokeWidth={2.4} strokeLinecap="round" opacity={0.55} />
      <rect x={-14} y={52} width={28} height={30} rx={2} fill={LABEL} />
      <path d="M0 58 Q5 65 5 69 A5 5 0 0 1 -5 69 Q-5 65 0 58Z" fill={GLASS} />
      <line x1={-8} x2={8} y1={77} y2={77} stroke="#b9ab90" strokeWidth={1.2} strokeLinecap="round" />
    </g>
  )
}

function Detail({ W }) {
  return (
    <g>
      <rect x={0} y={86} width={W} height={14} fill={BG2} />
      <ellipse cx={W / 2} cy={87} rx={22} ry={2.2} fill="#000" opacity={0.35} />
      <Bottle x={W / 2} y={6} scale={0.81} />
    </g>
  )
}

const SKIN_BG = '#3a2f28'

/**
 * Mão com os dedos para cima; origem no punho. O antebraço desce para fora do quadro.
 * `flip` espelha (polegar do outro lado). `edge` = cor que separa os dedos.
 */
function Hand({ x, y, scale = 1, rotate = 0, flip = false, edge = SKIN_BG, color = FIG, arm = FIG2 }) {
  const fingers = [
    [-8.6, 4, 15],
    [-4.3, 4.1, 17.5],
    [0.0, 4.1, 16.5],
    [4.4, 3.7, 12.5],
  ]
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${flip ? -scale : scale} ${scale})`}>
      <rect x={-8.2} y={-3} width={16.4} height={80} rx={6} fill={arm} />
      {fingers.map(([fx, w, h], i) => (
        <rect key={i} x={fx} y={-18 - h + 3} width={w} height={h} rx={w / 2} fill={color} stroke={edge} strokeWidth={0.5} />
      ))}
      <rect x={-9.5} y={-19} width={19} height={19.5} rx={5} fill={color} />
      <rect x={-6} y={-15} width={4.6} height={14} rx={2.3} fill={color} stroke={edge} strokeWidth={0.5} transform="rotate(-38 -9 -6)" />
    </g>
  )
}

function DetailHands({ W }) {
  const cx = W / 2
  const sc = W < 100 ? 1.2 : 1.55
  return (
    <g>
      <rect width={W} height={100} fill={SKIN_BG} />
      <path d={`M0 30 Q${W / 2} 18 ${W} 34`} fill="none" stroke="#4a3c33" strokeWidth={6} opacity={0.6} />
      <path d={`M0 82 Q${W / 2} 70 ${W} 86`} fill="none" stroke="#2f2620" strokeWidth={8} opacity={0.7} />
      <Hand x={cx - 10.5 * sc} y={76} scale={sc} rotate={-7} flip />
      <Hand x={cx + 10.5 * sc} y={76} scale={sc} rotate={7} />
      {/* brilho do óleo */}
      {[
        [0.18, 22, 2.2],
        [0.82, 28, 1.6],
        [0.3, 12, 1.2],
        [0.7, 14, 1.8],
      ].map(([fx, fy, r], i) => (
        <ellipse key={i} cx={W * fx} cy={fy} rx={r * 1.6} ry={r} fill={GLASS_HI} opacity={0.45} />
      ))}
    </g>
  )
}

function DetailLegs({ W }) {
  const vertical = W < 100
  const L = vertical ? 100 : W // eixo da perna
  const s = vertical ? W : 100 // espessura do quadro
  const c = s * 0.56
  const pt = (fx, fy) => `${fx * L} ${c + fy * s}`
  const leg =
    `M${pt(-0.05, -0.3)} L${pt(0.38, -0.2)} L${pt(0.55, -0.235)} L${pt(0.78, -0.1)} L${pt(0.86, -0.11)} ` +
    `L${pt(0.9, -0.33)} L${pt(0.955, -0.38)} L${pt(0.985, -0.31)} L${pt(0.975, 0.05)} L${pt(0.87, 0.13)} ` +
    `L${pt(0.8, 0.1)} L${pt(0.6, 0.19)} L${pt(0.4, 0.2)} L${pt(-0.05, 0.3)}Z`
  return (
    <g transform={vertical ? `translate(${W} 0) rotate(90)` : undefined}>
      <rect x={0} y={0} width={L} height={s} fill={BG2} />
      <rect x={0} y={c + 0.3 * s} width={L} height={s} fill="#17181c" />
      <path d={leg} fill={FIG} stroke={FIG} strokeWidth={0.8} strokeLinejoin="round" />
      {/* toalha sobre a coxa */}
      <path d={`M0 ${c - 0.42 * s} L${0.22 * L} ${c - 0.4 * s} L${0.27 * L} ${c + 0.4 * s} L0 ${c + 0.42 * s}Z`} fill="#2c2e35" />
      <path d={`M${0.28 * L} ${c - 0.17 * s} Q${0.5 * L} ${c - 0.27 * s} ${0.72 * L} ${c - 0.12 * s}`} fill="none" stroke="#c4c8d0" strokeWidth={s * 0.018} opacity={0.5} strokeLinecap="round" />
      <Hand x={0.5 * L} y={c - 0.04 * s} scale={s / 95} rotate={118} edge={FIG2} color="#cfd2d8" arm="#a3a8b1" />
    </g>
  )
}

function TopDown({ W }) {
  const box = Math.min(W * 0.66, 58)
  const cx = W / 2
  const cy = 52
  const r = box * 0.15
  const spots = [
    [-0.22, -0.16],
    [0.22, -0.16],
    [0, 0.2],
  ]
  return (
    <g>
      {/* abas abertas da caixa, viradas para fora nos quatro lados */}
      {[0, 90, 180, 270].map((rot) => (
        <path
          key={rot}
          transform={`rotate(${rot} ${cx} ${cy})`}
          d={`M${cx - box / 2} ${cy - box / 2} L${cx - box * 0.38} ${cy - box * 0.66} L${cx + box * 0.38} ${cy - box * 0.66} L${cx + box / 2} ${cy - box / 2}Z`}
          fill="#3a3122"
          stroke="#121316"
          strokeWidth={0.5}
        />
      ))}
      <rect x={cx - box / 2} y={cy - box / 2} width={box} height={box} fill="#2a241b" stroke="#4a3d2a" strokeWidth={1} />
      <rect x={cx - box / 2 + 3} y={cy - box / 2 + 3} width={box - 6} height={box - 6} rx={1} fill="#1f1b15" />
      {spots.map(([dx, dy], i) => (
        <g key={i} transform={`translate(${cx + dx * box} ${cy + dy * box})`}>
          <circle r={r} fill={GLASS} />
          <circle r={r * 0.62} fill={CAP} />
          <circle r={r * 0.34} fill={BULB} />
          <circle cx={-r * 0.45} cy={-r * 0.45} r={r * 0.14} fill={GLASS_HI} opacity={0.7} />
        </g>
      ))}
    </g>
  )
}

function Pov({ W }) {
  const cx = W / 2
  const reach = Math.min(W * 0.5, 40)
  return (
    <g>
      <rect x={0} y={70} width={W} height={30} fill={BG2} />
      <Bottle x={cx} y={24} scale={0.5} />
      {/* antebraços entrando pela parte de baixo do quadro */}
      <path d={`M${cx - reach} 100 L${cx - reach + 8} 100 L${cx - 5} 64 L${cx - 13} 58Z`} fill={FIG} />
      <path d={`M${cx + reach} 100 L${cx + reach - 8} 100 L${cx + 5} 64 L${cx + 13} 58Z`} fill={FIG} />
      <ellipse cx={cx - 10} cy={58} rx={5.5} ry={7} fill={FIG} />
      <ellipse cx={cx + 10} cy={58} rx={5.5} ry={7} fill={FIG} />
    </g>
  )
}

/** Desenho do enquadramento, no formato do projeto (ex.: "1080x1920"). */
export default function ShotIllustration({ shot, resolution = '1920x1080', className = '' }) {
  const info = shotById(shot)
  if (!info) return null
  const [rw, rh] = resolution.split('x').map(Number)
  const W = (100 * rw) / rh
  const clip = `clip-${shot}-${rw}x${rh}`
  let body
  if (info.crop) body = <Person crop={info.crop} W={W} />
  else if (shot === 'pd') body = <Detail W={W} />
  else if (shot === 'pdm') body = <DetailHands W={W} />
  else if (shot === 'pdp') body = <DetailLegs W={W} />
  else if (shot === 'zen') body = <TopDown W={W} />
  else body = <Pov W={W} />

  return (
    <svg viewBox={`0 0 ${W} 100`} className={className} role="img" aria-label={info.label}>
      <defs>
        <clipPath id={clip}>
          <rect width={W} height={100} rx={3} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width={W} height={100} fill={BG} />
        {body}
        {/* terços */}
        <g stroke="#ffffff" strokeOpacity={0.07} strokeWidth={0.4}>
          <line x1={W / 3} x2={W / 3} y1={0} y2={100} />
          <line x1={(2 * W) / 3} x2={(2 * W) / 3} y1={0} y2={100} />
          <line x1={0} x2={W} y1={33.3} y2={33.3} />
          <line x1={0} x2={W} y1={66.6} y2={66.6} />
        </g>
        <rect x={2.5} y={2.5} width={info.short.length * 4.2 + 4} height={8} rx={1.5} fill="#000" fillOpacity={0.55} />
        <text x={4.5} y={8.6} fontSize={5.6} fontWeight={700} fill="#f5a524" fontFamily="ui-monospace, monospace">
          {info.short}
        </text>
      </g>
      <rect x={0.4} y={0.4} width={W - 0.8} height={99.2} rx={3} fill="none" stroke="#3c3f46" strokeWidth={0.8} />
    </svg>
  )
}
