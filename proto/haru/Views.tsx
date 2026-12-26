import type { ReactNode } from 'react'
import { Art } from '../../src/ui/Art.tsx'
import { CatFigure, type Look } from '../../src/ui/CatArt.tsx'
import { iso } from '../../src/ui/view.ts'
import { CATS, FAMILY_IDS, HOMES, ROOMS, type Cat, type Family, type Like, type Room } from './data.ts'
import { inRoom, stageOf, truth, upset, type Spring } from './engine.ts'

const At = ({ x, y, z = 0, k = 1, children }: { x: number; y: number; z?: number; k?: number; children: ReactNode }) => { const [a, b] = iso(x, y, z); return <g transform={`translate(${a.toFixed(1)} ${b.toFixed(1)}) scale(${k})`}>{children}</g> }
const poly = (...p: [number, number, number][]) => p.map((q) => iso(...q).map((n) => n.toFixed(1)).join(',')).join(' ')
export type Pose = 'normal' | 'relaxed' | 'asleep' | 'wary' | 'reach' | 'rub' | 'stretch'
const MOVES: Partial<Record<Pose, string>> = { reach: 'mv mv-bat', rub: 'mv mv-nuzzle', stretch: 'mv mv-wiggle' }
/** 好きなことをしている時の姿 */
export const LIKE_POSE: Record<Like, Pose> = { play: 'reach', side: 'rub', high: 'normal', nap: 'asleep' }
const Puss = ({ cat, pose, k = .2 }: { cat: Cat; pose: Pose; k?: number }) => (
  <g transform={`scale(${k}) translate(-120 -162)`}><g className={MOVES[pose]}>{pose === 'reach' || pose === 'rub' || pose === 'stretch' ? <g transform="translate(120 162) scale(.82)"><Art name={`${cat}-${pose}`} /></g> : <CatFigure cat={cat as string as Look} mood={pose} />}</g></g>
)
const Waves = ({ x, y, z }: { x: number; y: number; z: number }) => <At x={x} y={y} z={z}><g className="waves" fill="none" stroke="#b5502f" strokeWidth="1.800" strokeLinecap="round"><path d="M0-4a5 5 0 0 1 0 8" /><path d="M4-8a11 11 0 0 1 0 16" /><path d="M8-12a17 17 0 0 1 0 24" /></g></At>
/** 顔の丸い絵 */
export const Face = ({ cat }: { cat: Cat }) => <svg className="face" viewBox="-28 -122 80 80" aria-hidden="true"><Art name={`${cat}-normal`} /></svg>
export const People = ({ family }: { family: Family }) => <svg className="face" viewBox={HOMES[family].looks.length > 1 ? '-34 -66 82 64' : '-27 -64 54 54'} aria-hidden="true">{HOMES[family].looks.map((l, i) => <g key={l} transform={`translate(${i * 26} 0)`}><Art name={l} /></g>)}</svg>

/** 部屋の一つ。あるもの（人、音、ほかの猫）は、絵でも見せる */
export function RoomView({ s, room, close, pose }: { s: Spring; room: Room; /** この猫を大きく見せる */ close?: Cat; pose?: Pose }) {
  const has = ROOMS[room].has, cats = inRoom(s, room), W = 76, wall = { desk: '#f3dfc0', hall: '#dfe9d6', window: '#dbe6ee', back: '#eee3ec' }[room]
  const spots: [number, number][] = room === 'hall' ? [[26, 54], [58, 34]] : [[34, 48]]
  return (
    <svg className="room-art" viewBox={close ? '-58 -30 116 84' : '-84 -50 168 122'} aria-hidden="true">
      <polygon points={poly([0, 0, 0], [W, 0, 0], [W, 0, 44], [0, 0, 44])} fill={wall} /><polygon points={poly([0, 0, 0], [0, W, 0], [0, W, 44], [0, 0, 44])} fill={wall} style={{ filter: 'brightness(.94)' }} />
      <polygon points={poly([0, 0, 0], [W, 0, 0], [W, W, 0], [0, W, 0])} fill="#e7c795" /><polygon points={poly([10, 10, 0], [66, 10, 0], [66, 66, 0], [10, 66, 0])} fill="#fff" opacity=".28" />
      {room === 'window' && <><polygon points={poly([16, 0, 12], [62, 0, 12], [62, 0, 38], [16, 0, 38])} fill="#a9d3e6" stroke="#fff" strokeWidth="3" /><At x={30} y={0} z={12} k={.15}><g transform="translate(-120 -162)"><Art name="town-1" /></g></At><Waves x={52} y={0} z={26} /></>}
      {room === 'back' && <polygon points={poly([22, 0, 18], [44, 0, 18], [44, 0, 36], [22, 0, 36])} fill="#d8c6da" stroke="#fff" strokeWidth="2" />}
      {room === 'desk' && <><At x={58} y={14} k={.72}><Art name="counter" /></At><Waves x={60} y={8} z={34} /><At x={18} y={18} k={.42}><Art name="p-guest2" /></At></>}
      {room === 'hall' && <><At x={34} y={12} k={.42}><Art name="p-guest1" /></At><At x={62} y={62} k={.6}><Art name="cushion" /></At><At x={63} y={63} z={2} k={.17}><g transform="translate(-120 -162)"><g transform="translate(120 162) scale(.82)"><Art name="kijishiro-relaxed" /></g></g></At></>}
      {cats.map((c, i) => {
        const [x, y] = spots[i], hid = !!upset(s, c), st = stageOf(s.cats[c]), big = close === c, p: Pose = big && pose ? pose : st > 1 ? (st === 3 ? 'normal' : 'relaxed') : 'wary'
        const shut = big ? pose === 'wary' : hid || st === 0
        return <g key={c} opacity={close && !big ? .35 : 1}>
          <At x={x - 6} y={y - 8} k={1.25}><Art name="loop-den" /></At>
          {shut ? <At x={x - 5} y={y + 2} z={7}><g className="peek">{[-3.400, 3.400].map((d) => <g key={d} transform={`translate(${d} ${d * .5})`}><ellipse rx="2" ry="2.500" fill={CATS[c].eye} /><ellipse rx=".9" ry="2" fill="#16110d" /></g>)}</g></At> : <At x={x + 9} y={y + 9}><Puss cat={c} pose={p} /></At>}
          {!close && Object.entries(s.help).map(([h, who]) => who === c && s.phase === 'day' && <At key={h} x={x + 24} y={y - 10} k={.42}><Art name={`p-${h}`} /></At>)}
        </g>
      })}
      {has.length === 0 && !cats.length && <At x={34} y={44} k={.5}><Art name="blanket" /></At>}
    </svg>
  )
}

/** 家族の家 */
export function HouseView({ family, cat, pose }: { family: Family; cat?: Cat; pose?: Pose }) {
  return (
    <svg className="house-art" viewBox="-94 -48 206 146" aria-hidden="true">
      <Art name={FAMILY_IDS.indexOf(family) % 2 ? 'loop-house2' : 'loop-house'} />
      {HOMES[family].looks.map((l, i) => <At key={l} x={52 - i * 4} y={24 + i * 22} k={.4}><Art name={l} /></At>)}
      {cat && (pose === 'wary' ? <At x={30} y={66}><Art name="loop-den" /><g transform="translate(1 0)">{[-2.600, 2.600].map((d) => <g key={d} transform={`translate(${d} ${d * .5})`}><ellipse rx="1.500" ry="1.900" fill={CATS[cat].eye} /><ellipse rx=".7" ry="1.500" fill="#16110d" /></g>)}</g></At> : <At x={50} y={66}><Puss cat={cat} pose={pose ?? 'normal'} k={.17} /></At>)}
    </svg>
  )
}
export const likePose = (s: Spring, c: Cat) => LIKE_POSE[truth(s.seed)[c].like]
