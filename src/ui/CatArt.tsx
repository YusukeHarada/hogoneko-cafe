import { useId } from 'react'
import { CATS } from '../data/cats.ts'
import { MOOD_LABELS, type Gesture, type Mood, type Reaction } from '../data/reactions.ts'
import type { CatId } from '../data/types.ts'

interface Coat { base: string; shade: string; light: string; eye: string; nose: string; line: string; patch?: string }
const COATS: Record<CatId, Coat> = {
  mugi: { base: '#e8a559', shade: '#c67a35', light: '#fcebd0', eye: '#8a9a3c', nose: '#cf7566', line: '#6b3f1d' },
  sumi: { base: '#3a3842', shade: '#292730', light: '#5b5864', eye: '#e2bd4a', nose: '#8b7780', line: '#17161b' },
  kohaku: { base: '#fdf6ea', shade: '#e39a51', light: '#ffffff', eye: '#7c9c57', nose: '#dd8478', line: '#6a5245', patch: '#4b3d38' },
}

const HEAD = 'M-33 3C-33-18-19-28 0-28S33-18 33 3C33 19 17 26 0 26S-33 19-33 3Z'

function Head({ cat, mood, gesture, x, y, tilt = 0 }: { cat: CatId; mood: Mood; gesture: Gesture; x: number; y: number; tilt?: number }) {
  const c = COATS[cat]
  const clip = useId()
  const flat = mood === 'wary'
  const ear = flat ? 'M-19-20C-30-29-43-29-49-23C-45-13-38-6-30-3Z' : 'M-32-3C-35-24-32-39-27-43C-18-40-9-32-5-25Z'
  const inner = flat ? 'M-25-18C-32-23-40-24-44-21C-40-15-36-11-31-9Z' : 'M-28-15C-29-26-28-33-26-36C-21-34-15-29-12-25Z'
  const earR = cat === 'kohaku' ? c.patch! : c.base
  const earL = cat === 'kohaku' ? c.shade : c.base
  const closed = mood === 'asleep'
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt})`}>
      <g className={closed ? '' : 'ears'}>
        <path d={ear} fill={earL} /><path d={inner} fill={cat === 'sumi' ? c.light : c.nose} opacity=".65" />
        <g transform="scale(-1 1)"><path d={ear} fill={earR} /><path d={inner} fill={cat === 'sumi' ? c.light : c.nose} opacity=".65" /></g>
      </g>
      <clipPath id={clip}><path d={HEAD} /></clipPath>
      <path d={HEAD} fill={c.base} />
      <g clipPath={`url(#${clip})`}>
        {cat === 'mugi' && <g stroke={c.shade} strokeWidth="5" strokeLinecap="round" fill="none">
          <path d="M0-32V-17M-10-31L-8-19M10-31L8-19M-36 1L-25 3M-35 11L-25 10M36 1L25 3M35 11L25 10" />
        </g>}
        {cat === 'kohaku' && <><path d="M-40-34H-4C-3-20-9-7-18-3S-34 4-40 4Z" fill={c.shade} /><path d="M40-34H7C6-20 12-8 21-5S36 2 40 2Z" fill={c.patch} /></>}
        <ellipse cx="0" cy="17" rx="17" ry="13" fill={c.light} opacity={cat === 'sumi' ? 0.55 : 1} />
      </g>
      {closed || mood === 'relaxed' ? (
        <g stroke={cat === 'sumi' ? c.eye : c.line} strokeWidth="2.8" strokeLinecap="round" fill="none">
          <path d={closed ? 'M-20 2Q-14 7-8 2M20 2Q14 7 8 2' : 'M-20 3Q-14-3-8 3M20 3Q14-3 8 3'} />
        </g>
      ) : (
        <g className="eyes">
          {[-14, 14].map((ex) => <g key={ex}>
            <ellipse cx={ex} cy="0" rx={flat ? 7.2 : 6} ry={flat ? 7.2 : 6.6} fill={c.eye} stroke={c.line} strokeWidth="1.4" />
            <ellipse cx={ex} cy="0" rx={flat ? 5 : 2.7} ry={flat ? 5 : 5} fill="#1b1714" />
            <circle cx={ex - 1.8} cy="-2.4" r="1.5" fill="#fff" />
          </g>)}
        </g>
      )}
      <path d="M-4 9H4L0 13.5Z" fill={c.nose} stroke={c.nose} strokeWidth="1.5" strokeLinejoin="round" />
      {gesture === 'call' || gesture === 'pace'
        ? <ellipse cx="0" cy="19" rx="4" ry="4.6" fill="#8d3f3a" />
        : <path d={flat ? 'M0 14V16M-5 19Q0 15.500 5 19' : 'M0 14V16M-7 17Q-3 21 0 16.500Q3 21 7 17'} stroke={cat === 'sumi' ? '#c9c3cc' : c.line} strokeWidth="1.7" strokeLinecap="round" fill="none" />}
      <path d="M-20 12L-41 8M-20 16L-40 18M20 12L41 8M20 16L40 18" stroke={cat === 'sumi' ? '#d8d3da' : '#8a7566'} strokeWidth="1.1" strokeLinecap="round" />
    </g>
  )
}

const BODIES: Record<Mood, string> = {
  normal: 'M83 162C74 128 88 90 120 88S166 128 157 162Z',
  wary: 'M58 162C50 132 74 113 112 114S190 124 188 162Z',
  relaxed: 'M54 162C48 128 74 106 122 107S196 126 192 162Z',
  asleep: 'M50 162C40 128 74 101 122 101S202 126 192 162Z',
}
const TAILS: Record<Mood, string> = {
  normal: 'M150 154C182 158 190 132 178 112',
  wary: 'M176 155C204 160 208 156 198 152',
  relaxed: 'M184 154C214 156 220 138 210 124',
  asleep: 'M184 142C190 166 134 166 96 157',
}
const HEADS: Record<Mood, [number, number, number]> = { normal: [120, 68, 0], wary: [90, 128, 0], relaxed: [84, 104, -4], asleep: [84, 138, -10] }

/** 座標は 240×170。足元は y=162 */
export function CatFigure({ cat, mood, gesture = 'still' }: { cat: CatId; mood: Mood; gesture?: Gesture }) {
  const c = COATS[cat]
  const clip = useId()
  const [hx, hy, tilt] = HEADS[mood]
  const size = cat === 'kohaku' ? 0.78 : cat === 'sumi' ? 0.94 : 1
  const tail = <path className={mood === 'asleep' || mood === 'wary' ? '' : 'tail'} d={TAILS[mood]} stroke={cat === 'kohaku' ? c.patch : c.shade} strokeWidth="13" strokeLinecap="round" fill="none" />
  const paw = (x: number, w = 12) => <ellipse key={x} cx={x} cy="157" rx={w} ry="7" fill={cat === 'sumi' ? c.light : c.light} stroke={c.line} strokeOpacity=".25" />
  return (
    <g transform={`translate(120 162) scale(${size}) translate(-120 -162)`}>
      <g className={`cat g-${gesture}`}>
        <ellipse cx="122" cy="163" rx="80" ry="6" fill="#000" opacity=".13" />
        <g className="bob">
        {mood !== 'asleep' && tail}
        <clipPath id={clip}><path d={BODIES[mood]} /></clipPath>
        <g className="breathe">
          <path d={BODIES[mood]} fill={c.base} />
          <g clipPath={`url(#${clip})`}>
            {cat === 'mugi' && <path d={mood === 'normal' ? 'M78 118L98 122M76 136L96 138M162 118L142 122M164 136L144 138' : 'M118 98L122 124M142 98L146 126M166 106L166 130M188 122L180 140'} stroke={c.shade} strokeWidth="7" strokeLinecap="round" />}
            {cat === 'kohaku' && (mood === 'normal'
              ? <><path d="M150 84C134 100 138 128 172 134V84Z" fill={c.shade} /><path d="M70 126C92 124 98 146 88 166H66Z" fill={c.patch} /></>
              : <><path d="M112 94C110 122 142 132 160 116S160 94 112 94Z" fill={c.shade} /><path d="M166 104C158 126 170 146 200 146V104Z" fill={c.patch} /></>)}
            {mood === 'normal' && <ellipse cx="120" cy="116" rx="17" ry="27" fill={c.light} opacity={cat === 'sumi' ? 0.3 : 0.95} />}
            {mood !== 'normal' && <path d="M40 158Q120 148 200 158V170H40Z" fill={c.shade} opacity={cat === 'kohaku' ? 0.12 : 0.35} />}
          </g>
        </g>
        {mood === 'normal' && <><path d="M120 132V154" stroke={c.line} strokeOpacity=".3" strokeWidth="2" strokeLinecap="round" />{[107, 133].map((x) => paw(x))}</>}
        {mood === 'wary' && [72, 104].map((x) => paw(x, 11))}
        {mood === 'relaxed' && [58, 90].map((x) => paw(x, 16))}
        <g className="head"><Head cat={cat} mood={mood} gesture={gesture} x={hx} y={hy} tilt={tilt} /></g>
        {mood === 'asleep' && tail}
        </g>
      </g>
    </g>
  )
}

export function CatPortrait({ cat, mood }: { cat: CatId; mood: Mood }) {
  return <svg className="portrait" viewBox={cat === 'kohaku' ? '46 42 152 126' : '30 16 184 152'} role="img" aria-label={`${CATS[cat].name}。${MOOD_LABELS[mood]}`}><CatFigure cat={cat} mood={mood} /></svg>
}

/** 部屋の中の猫 */
export function CatStage({ cats, night = false }: { cats: ({ cat: CatId } & Reaction)[]; night?: boolean }) {
  const prop = cats[0]?.prop
  const n = cats.length
  const label = cats.map((c) => `${CATS[c.cat].name}。${MOOD_LABELS[c.mood]}`).join('、')
  const scale = n === 1 ? 1 : n === 2 ? 0.86 : 0.8
  const gap = n === 1 ? 0 : prop === 'mugi' ? 112 : n === 2 ? 150 : 113
  const y = prop === 'shelf' ? 118 : 206
  return (
    <svg className={night ? 'stage night' : 'stage'} viewBox="0 0 360 230" role="img" aria-label={label}>
      <rect className="wall" width="360" height="230" />
      <rect className="floor" y="176" width="360" height="54" />
      <path className="skirt" d="M0 176H360" strokeWidth="5" />
      {prop === 'door' ? <g>
        <rect className="wood" x="222" y="14" width="98" height="164" rx="3" /><rect className="woodin" x="234" y="28" width="74" height="60" rx="2" /><rect className="woodin" x="234" y="100" width="74" height="66" rx="2" /><circle cx="231" cy="98" r="5" fill="#e6c77a" />
      </g> : prop === 'shelf' || prop === 'under' ? null : <g>
        <rect className="frame" x="34" y="24" width="84" height="86" rx="3" /><rect className="pane" x="41" y="31" width="70" height="72" />
        {night && <circle cx="92" cy="50" r="9" fill="#f5e6b0" />}
        <path className="bar" d="M76 31V103M41 67H111" strokeWidth="4" />
      </g>}
      {prop === 'shelf' && <g><rect className="wood" x="52" y="118" width="256" height="11" rx="2" /><path className="woodline" d="M78 129V176M282 129V176" strokeWidth="9" /><rect x="222" y="146" width="16" height="30" fill="#b8614a" /><rect x="240" y="140" width="13" height="36" fill="#6f8f86" /><rect x="255" y="150" width="17" height="26" fill="#d8b25e" /></g>}
      {prop === 'bowl' && <g><ellipse cx="66" cy="202" rx="27" ry="6" fill="#8a5a3a" /><path d="M36 200H96L89 216H43Z" fill="#6f9a94" /></g>}
      {prop === 'blanket' && <path d="M70 212C76 192 118 196 180 195S290 192 294 212Z" fill="#5d8f89" />}
      {cats.map((c, i) => (
        <g key={c.cat} transform={`translate(${180 + (i - (n - 1) / 2) * gap} ${y}) scale(${scale}) translate(-120 -162)`}><CatFigure cat={c.cat} mood={c.mood} gesture={c.gesture} /></g>
      ))}
      {prop === 'cord' && <path className="cord" d="M286 60C300 110 262 132 270 164S240 196 222 190" fill="none" stroke="#b8453a" strokeWidth="4" strokeLinecap="round" />}
      {prop === 'under' && <g><rect className="wood" x="30" y="66" width="300" height="50" rx="2" /><path className="woodline" d="M42 116V214M318 116V214" strokeWidth="12" /><rect x="42" y="116" width="276" height="22" fill="#000" opacity=".22" /></g>}
    </svg>
  )
}
