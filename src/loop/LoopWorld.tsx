import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import type { FurnitureId } from '../data/furniture.ts'
import { Art } from '../ui/Art.tsx'
import { CatFigure, Head, lookOf, sizeOf } from '../ui/CatArt.tsx'
import { Bunting } from './Aims.tsx'
import { iso, LOTS } from '../ui/view.ts'
import { At, Furniture, Ground, Hit, type Free } from '../ui/World.tsx'
import { IconPath, type IconName } from '../ui/Icon.tsx'
import { CATS, FAMILIES, FAMILY_IDS, poseOf, STAGE_SHORT, type Cat, type FamilyId, type Move, type Shape } from './data.ts'
import { tuftArt } from './fur.ts'
import { NEW, NEW_IDS } from './more.ts'
import { BUILD_IDS, type Build } from './staff.ts'
import { rowOf } from './civic.ts'
import { PLAN_IDS, type Plan } from './plans.ts'
import { byPhoto, cafeCats, catsAt, civics, vetCats, cellSpots, COLS, goodAt, hasCafe, inHall as hallCats, introCats, kindOf, waiting, LAID, lively, mateOf, pairOf, partner, readyCats, SEATS, WING, dutyOf, onDuty, spots, stateOf, tired, type CafeStep, type Loop } from './engine.ts'

// 1m = 20。戸は 2m、人は約 1.55m。人・猫・家具をこの縮尺にそろえる（猫だけは、表情が見えるように少し大きい）
const PERSON = .36, CAT = .128
const SIZE: Partial<Record<FurnitureId, number>> = { box: .48, cushion: .48, tower: .72, plant: .58, books: .66 }
/** 建物は 10m 四方。奥の 5m がカフェ、手前の 5m が保護施設。art/props.py の loop_room と同じ */
const CELL_Y = [0, 1, 2, 3].map((k) => 101 + k * 24.5)
/** 道の向かいの空き地。建物が増えると、カメラが少し引く */
type Yard = Exclude<Build, 'branch'> | Plan
const PLOTS: Yard[] = [...BUILD_IDS.filter((b) => b !== 'branch'), ...PLAN_IDS]
const levelOf = (s: Loop, b: Yard): number => (b in s.site.plan ? s.site.plan[b as Plan].n : s.site.built[b as Build])
const YARD: Record<Yard, [number, number]> = { cells: [46, 258], clinic: [262, 138], staff: [162, 262], annex: [262, 74], desk: [262, 12], garden: [256, 262] }
/** 計画の仕上げで、同じ形をもう一つ置く所 */
const MORE_AT: Record<Plan, [number, number]> = { garden: [19, 18], annex: [0, 15], desk: [15, 0] }
/** 庭に出る猫の居場所。渡り板があれば、一匹は台の上 */
const GARDEN: [number, number, number][] = [[12, 34, 0], [40, 12, 0]], PERCH: [number, number, number] = [25, 7, 20]
/** 個室の、奥の角。四つ目までは建物の中、その先は個室の棟 */
const cellAtSpot = (k: number): [number, number] => (k < WING ? [0, CELL_Y[k]] : [YARD.cells[0], YARD.cells[1] + (k - WING) * 24.5])
const BEDS: [number, number][] = [[64, 130], [90, 130], [64, 155], [90, 155], [116, 130], [116, 155]]
/** 慣れた猫が、寝床のほかに居たがる所 */
const ROAM: [number, number][] = [[77, 143], [104, 142], [54, 172], [90, 172], [131, 118], [130, 176]]
/** カフェのマスの中心 */
const cellAt = (cell: number): [number, number] => [30 + (cell % COLS) * 28, 26 + Math.floor(cell / COLS) * 19]
const ON: Partial<Record<FurnitureId, [number, number, number]>> = { box: [0, 1, 1], cushion: [0, 1, 2], tower: [0, 0, 22], plant: [-8, 8, 0], books: [-8, 8, 0] }
/** 猫の通る戸の、カフェ側と施設側 */
const DOOR: [number, number][] = [[112, 92], [112, 108]]
/** 集会所は、別の場所。カメラだけを移す */
/** トライアル中の家。猫のいる所は、慣れ方といつもの様子で変わる */
const HOUSE_CATS: Record<string, [number, number, number, Shape]> = { shy: [27, 24, 0, 'wary'], play: [50, 74, 0, 'reach'], pet: [56, 68, .4, 'relaxed'], sleep: [16, 66, 1.5, 'asleep'], calm: [46, 70, .4, 'normal'] }
const FAIR_AT: [number, number] = [1400, 0]
/** 駅前の部屋の、猫の寝床と、客の座る所と、担当の立つ所 */
const ROOM_CATS: [number, number, number][] = [[18, 41, 1.5], [18, 67, 1.5]], ROOM_NEAR: [number, number][] = [[52, 66], [62, 84]], ROOM_WHO: [number, number] = [82, 56], ROOM_NEXT: [number, number] = [84, 78], ROOM_STAFF: [number, number] = [38, 24]
/** 手術を済ませた、町の猫の居場所。使った回数だけ増える */
const TOWN_CATS: [string, number, number][] = [['town-1', 153, 327], ['town-2', 157, -87], ['town-2', -34, 176], ['town-3', 94, 336], ['town-1', 218, 306], ['town-3', 114, -98]]
/** 買い足した物の置き場所。絵、場所、大きさ */
const SEAT_AT: [string, number, number, number][] = [['table1', 56, 28, .5], ['table2', 92, 28, .5], ['cushion', 28, 86, .42], ['table1', 142, 80, .5], ['cushion', 60, 90, .42]]
const HALL_AT: { of: 'stock' | 'den' | 'fund'; n: number; name: string; x: number; y: number; k: number }[] = [
  { of: 'den', n: 1, name: 'g-den', x: 140, y: 150, k: .5 }, { of: 'den', n: 2, name: 'g-bed', x: 118, y: 188, k: .5 },
  { of: 'stock', n: 1, name: 'boxback', x: 34, y: 196, k: .4 }, { of: 'stock', n: 2, name: 'boxback', x: 48, y: 197, k: .4 }, { of: 'stock', n: 3, name: 'g-bowl', x: 100, y: 190, k: .5 }, { of: 'stock', n: 4, name: 'boxback', x: 62, y: 198, k: .4 },
  { of: 'fund', n: 1, name: 'carrier', x: 150, y: 190, k: .4 },
]
const EXAM: [number, number] = [174, 125], MEET = { one: [179, 168] as [number, number], next: [208, 170] as [number, number], cat: [173, 190] as [number, number], who: [186, 170] as [number, number], staff: [153, 172] as [number, number] }

export function LoopCat({ cat, shape, move = 'still' }: { cat: Cat; shape: Shape; move?: Move }) {
  if (shape === 'normal' || shape === 'relaxed' || shape === 'asleep' || shape === 'wary') return <g className={`mv mv-${move}`}><CatFigure cat={cat} mood={shape} /></g>
  return <g className={`mv mv-${move}`}><g transform={`translate(120 162) scale(${.82 * sizeOf(cat)})`}><g className="breathe"><Art name={`${lookOf(cat)}-${shape}`} /></g></g></g>
}
const Puss = ({ cat, shape, move, size = 1 }: { cat: Cat; shape: Shape; move?: Move; size?: number }) => <g transform={`scale(${CAT * size}) translate(-120 -162)`}><LoopCat cat={cat} shape={shape} move={move} /></g>
const Folk = ({ look, x, y, glad = false }: { look: string; x: number; y: number; glad?: boolean }) => <At x={x} y={y}><g className={glad ? 'glad' : ''}><g transform={`scale(${PERSON})`}><g className={glad ? 'talking' : 'standing'}><Art name={look} /></g></g></g></At>
const Group = ({ family, x, y, glad }: { family: FamilyId; x: number; y: number; glad?: boolean }) => <>{FAMILIES[family].looks.map((k, i, all) => <Folk key={k} look={k} x={x - (all.length > 1 ? 5 - i * 12 : 0)} y={y + (all.length > 1 ? 4 - i * 6 : 0)} glad={glad} />)}</>
const EYES: Record<string, string> = { ...Object.fromEntries(NEW_IDS.map((c) => [c, NEW[c].eye])), mugi: '#e6b84a', kohaku: '#d9b25a', sumi: '#e8c84a', kiji: '#b9c25a', azuki: '#d8a844', shiratama: '#8cc4dc', hachi: '#c9c65a', maru: '#d9a94a' }
/** 個室の、隠れる寝床と猫。暗がりの目だけ → 入口から様子を見る → 前に出る */
function Hidden({ cat, stage, x, y, act, pair = 0 }: { cat: Cat; stage: number; x: number; y: number; act: [Shape, Move] | null; /** きょうだいで一つの寝床にいる時の、左右 */ pair?: number }) {
  const at = (u: number, z: number) => iso(x + u, y + 6, z).map((n) => n.toFixed(1)).join(' ')
  const [ex, ey] = iso(x, y + 5, 6.4)
  return (
    <>
      {pair < 1 && <At x={x} y={y}><Art name="loop-den" /></At>}
      <clipPath id={`den-${cat}`}><path d={`M${at(-7.3, .4)}L${at(7.3, .4)}L${at(7.3, 13.4)}L${at(-7.3, 13.4)}Z`} /></clipPath>
      {stage < 2 && pair < 1 && <path d={`M${at(-7.3, .4)}L${at(7.3, .4)}L${at(7.3, 13.4)}L${at(-7.3, 13.4)}Z`} fill="#2b221b" opacity={stage === 0 ? .82 : .5} />}
      {stage === 0 ? <g className="peek" transform={`translate(${ex + pair * 3.2} ${ey + pair * 1.8 + (pair > 0 ? 1 : pair < 0 ? -.5 : 0)}) scale(${pair ? .62 : 1})`}>{[-2.6, 2.6].map((d) => <g key={d} transform={`translate(${d} ${d * .55})`}><ellipse rx="1.500" ry="1.900" fill={EYES[cat]} /><ellipse rx=".7" ry="1.500" fill="#16110d" /><circle cx=".5" cy="-.7" r=".4" fill="#fff" /></g>)}</g>
        : stage === 1 ? <g clipPath={`url(#den-${cat})`}><At x={x + 1 + pair * 3.4} y={y + 4}><Puss cat={cat} shape="wary" size={pair ? .7 : .86} /></At></g>
          : <At x={x + (pair ? pair * 7 : stage === 2 ? 0 : 4)} y={y + 10}><Puss cat={cat} shape={act?.[0] ?? (stage === 2 ? 'wary' : 'normal')} move={act?.[1]} size={.95} /></At>}
      {stage < 2 && pair < 1 && <At x={x - 13} y={y + 11}><ellipse rx="4" ry="2.300" fill="#dc9a86" /><ellipse cy="-.7" rx="3.300" ry="1.700" fill="#fff6ea" />{stage === 0 && <ellipse cy="-.9" rx="2.500" ry="1.200" fill="#a8703f" />}</At>}
    </>
  )
}

export interface Fluff { x: number; y: number; cat: Cat; r: number; turn: number }
/** カフェの床に散らばった毛。同じ日なら、いつも同じ場所 */
export function fluffs(s: Loop): Fluff[] {
  if (s.scene?.k !== 'cafe') return []
  const laid = Object.values(LAID).map((c) => cellAt(c)), at = spots(s, s.scene.cats)
  let k = s.day * 7
  const next = () => { k = (k * 1103515245 + 12345) % 2147483648; return k / 2147483648 }
  return s.scene.cats.flatMap((cat) => {
    const [x, y] = cellAt(at[cat]!)
    return Array.from({ length: 4 }, () => {
      let p: [number, number] = [x, y]
      for (let i = 0; i < 9; i++) {
        p = [Math.min(Math.max(x + (next() - .5) * 62, 40), 150), Math.min(Math.max(y + (next() - .5) * 48, 22), 92)]
        if (laid.every(([u, v]) => Math.hypot(p[0] - u, p[1] - v) > 13)) break
      }
      const [a, b] = iso(...p)
      return { x: a, y: b, cat, r: 2.5 + next() * 1.2, turn: next() * 360 }
    })
  })
}
/** ふた付きのごみ箱。集めた毛は、すぐ捨てる */
const BIN = iso(151, 90)
const REACH = 17
const Bin = () => <g transform={`translate(${BIN[0]} ${BIN[1]})`}><ellipse cy="1" rx="7" ry="3" fill="#26332f" opacity=".25" /><path d="M-5-11L-4.500 0Q0 2 4.500 0L5-11Z" fill="#7fa79a" /><ellipse cy="-11" rx="5.500" ry="2.600" fill="#3f7565" /></g>
/** 触れると始まる札。絵が小さい時も、指で押せる大きさにする */
const Mark = ({ at, big, icon, text, label, onSelect }: { at: [number, number]; big: number; icon: IconName; text: string; label: string; onSelect: () => void }) => (
  <g transform={`translate(${at[0].toFixed(1)} ${at[1].toFixed(1)}) scale(${big.toFixed(2)})`}><Hit label={label} selected={false} onSelect={onSelect}><g className="bob"><rect x={-(text.length * 4 + 13)} y="-11" width={text.length * 8 + 26} height="19" rx="9.500" className="bubble" /><g transform={`translate(${-(text.length * 4 + 7)} -7.500) scale(.5)`} color="#245447"><IconPath name={icon} /></g><text className="word" x="7" y="1.500">{text}</text></g></Hit></g>
)

export type Spot = { k: 'cat'; cat: Cat } | { k: 'calls' | 'letters' | 'vet' | 'cafe' | 'out' }
export function LoopWorld({ s, free, ready, room, focus, onSpot, step, beat, sweeping, swept, setSwept, dusk }: { s: Loop; /** 夜は、部屋の明かりだけになる */ dusk: boolean; free: Free; ready: boolean; /** 駅前の部屋を見ている */ room: boolean; focus: Cat | null; onSpot: ((x: Spot) => void) | null; step: CafeStep | null; beat: number; sweeping: boolean; swept: ReadonlySet<number>; setSwept: (f: (s: ReadonlySet<number>) => ReadonlySet<number>) => void }) {
  const svg = useRef<SVGSVGElement>(null)
  const camera = useRef<SVGGElement>(null)
  const door = useRef<SVGGElement>(null)
  const sc = s.scene, cafe = sc?.k === 'cafe' ? sc : null, meet = sc?.k === 'meet' ? sc : null, fair = sc?.k === 'fair' ? sc : null, civic = sc?.k === 'civic' ? sc : null, visit = sc?.k === 'visit' ? sc : null
  const inRoom = room || !!(meet && s.cats[meet.letter.cat]!.away), aside = fair || civic || inRoom || visit
  const mate = meet ? mateOf(s, meet.letter.cat) : null, duo = meet && (meet.said ? meet.both && mate : partner(s, meet.letter.cat, meet.letter.family)) || null
  const near = sc?.k === 'stay' || (sc?.k === 'fetch' && sc.to === 'cell') ? sc.cat : focus
  const homeOf = (c: Cat): [number, number] => { const l = s.cats[c]!; return l.at === 'cell' ? [cellAtSpot(l.spot)[0] + 24, cellAtSpot(l.spot)[1] + 14] : BEDS[l.spot] ?? BEDS[0] }
  const arrived = cafe && step ? cafe.steps.slice(0, beat + 1).flatMap((x) => (x.kind === 'open' ? [x.family] : [])) : []
  const guest = arrived.at(-1)
  const clinic = s.site.built.clinic > 0, exam: [number, number] = clinic ? [YARD.clinic[0] + 30, YARD.clinic[1] + 28] : EXAM, by: [number, number] = clinic ? [YARD.clinic[0] + 9, YARD.clinic[1] + 32] : [190, 137]
  // 建っている物と、工事中の物が、みな入る広さ
  const plots = PLOTS.filter((b) => levelOf(s, b) > 0 || s.site.now?.what === b)
  const [l0, t0, r0, b0] = plots.reduce(([l, t, r, b], p) => { const [x, y] = YARD[p]; return [Math.min(l, iso(x, y + 54)[0] - 12), t, Math.max(r, iso(x + 54, y)[0] + 10), Math.max(b, iso(x + 52, y + 50)[1] + 8)] }, [-170, 31, 94, 213])
  const whole: [number, number, number, number] = [(l0 + r0) / 2, (t0 + b0) / 2, r0 - l0, b0 - t0]
  const eye = ([x, y]: [number, number], w: number, h: number): [number, number, number, number] => [...iso(x, y, 10), w, h]
  const [cx, cy, w, h] = visit ? [FAIR_AT[0] + 8, FAIR_AT[1] + 36, 204, 156] : inRoom ? [FAIR_AT[0] + 11, FAIR_AT[1] + 38, 212, 158] : civic?.act === 'school' ? [FAIR_AT[0] + 12, FAIR_AT[1] + 44, 226, 166] : fair || civic ? [FAIR_AT[0] + 19, FAIR_AT[1] + 52, 262, 190] : cafe ? (guest && !sweeping ? eye(cellAt(SEATS[s.guests.indexOf(guest)]), 176, 124) : [38, 62, 250, 176])
    : meet ? eye([170, 168], 150, 110) : sc?.k === 'vet' ? eye(clinic ? [YARD.clinic[0] + 26, YARD.clinic[1] + 24] : [172, 122], 160, 110) : near && (['cell', 'hall'].includes(s.cats[near]!.at) || s.over?.cat === near) ? eye(homeOf(near), 112, 88) : whole
  const zoom = Math.min(Math.max(Math.min((free.right - free.left) / w, (free.bottom - free.top) / h), .6), 3.4)
  const big = Math.max(1, 1.6 / zoom)
  const tx = (free.left + free.right) / 2 - cx * zoom, ty = (free.top + free.bottom) / 2 - cy * zoom

  // 閉店後の掃除
  const dust = useMemo(() => (sweeping ? fluffs(s) : []), [sweeping, s])
  const [brush, setBrush] = useState<[number, number] | null>(null)
  const last = useRef<[number, number] | null>(null)
  const rub = (e: PointerEvent) => {
    const m = camera.current!.getScreenCTM()!.inverse(), d = new DOMPoint(e.clientX, e.clientY).matrixTransform(m), p: [number, number] = [d.x, d.y], q = last.current ?? p
    last.current = p
    setBrush(p)
    const dx = p[0] - q[0], dy = p[1] - q[1], len = dx * dx + dy * dy
    const hit = dust.flatMap((f, i) => { const t = len ? Math.min(1, Math.max(0, ((f.x - q[0]) * dx + (f.y - q[1]) * dy) / len)) : 0; return Math.hypot(f.x - q[0] - dx * t, f.y - q[1] - dy * t) <= REACH ? [i] : [] })
    setSwept((was) => (hit.some((i) => !was.has(i)) ? new Set([...was, ...hit]) : was))
  }
  const stop = () => { last.current = null; setBrush(null) }

  // 慣れた猫は、ときどき居場所を変える
  const [turn, setTurn] = useState(0)
  useEffect(() => {
    if (sc || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setTurn((x) => x + 1), 4200)
    return () => clearInterval(t)
  }, [sc])
  // カフェと施設の間は、戸を通って歩く。戸は、通る時だけ開く
  const steps = useRef(new Map<string, { el: Element; to: string; on: string }>())
  useLayoutEffect(() => {
    let through = false
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    for (const el of svg.current!.querySelectorAll<SVGGElement>('.actor[data-cat]')) {
      const c = el.dataset.cat!, was = steps.current.get(c), to = el.style.transform, on = el.dataset.on!
      if (was && was.to !== to && !still) {
        const cross = was.on !== on && was.on !== 'x' && on !== 'x', way = cross ? (on === 'cafe' ? [...DOOR].reverse() : DOOR).map((p) => { const [a, b] = iso(...p); return { transform: `translate(${a}px, ${b}px)` } }) : []
        through ||= cross
        if (was.on !== 'x' && on !== 'x') el.animate([{ transform: was.to }, ...way, { transform: to }], { duration: cross ? 1200 : 900, easing: 'ease-in-out' })
      }
      steps.current.set(c, { el, to, on })
    }
    if (through) door.current?.animate([{ transform: 'none' }, { transform: 'translate(-15px, -8.7px)', offset: .25 }, { transform: 'translate(-15px, -8.7px)', offset: .75 }, { transform: 'none' }], { duration: 1300 })
  })

  const said = sc?.k === 'stay' && sc.way ? sc : null
  const figure = (c: Cat, p: [number, number, number], on: string, [shape, move]: [Shape, Move], hit = true) => {
    const [a, b] = iso(...p), l = s.cats[c]!
    const body = <g key={shape + move} pointerEvents="none"><Puss cat={c} shape={shape} move={move} /></g>
    return (
      <g key={c} className="actor" data-cat={c} data-on={on} style={{ transform: `translate(${a.toFixed(1)}px, ${b.toFixed(1)}px)` }}>
        {hit && onSpot ? <Hit label={`${CATS[c].name}。${STAGE_SHORT[l.stage]}`} selected={focus === c} onSelect={() => onSpot({ k: 'cat', cat: c })}><rect x="-14" y="-24" width="28" height="30" fill="transparent" />{body}</Hit> : body}
      </g>
    )
  }
  // 施設の中。個室は奥から順に描く
  // 庭ができると、慣れて元気な猫が、二匹まで交代で外に出る。見ている猫は、大部屋に戻る
  const outside = s.site.plan.garden.n && !sc && s.phase === 'day' ? catsAt(s, 'hall').filter((c) => s.cats[c]!.stage === 3 && !tired(s, c) && c !== focus).sort((a, b) => (s.cats[a]!.spot + s.day) % 6 - (s.cats[b]!.spot + s.day) % 6).slice(0, 2) : []
  const gardenAt = (i: number): [number, number, number] => { const [x, y, z] = i === 1 && s.site.plan.garden.way === 0 && s.site.plan.garden.n > 1 ? PERCH : GARDEN[i]; return [YARD.garden[0] + x, YARD.garden[1] + y, z] }
  const cellCats = catsAt(s, 'cell'), hall = hallCats(s).filter((c) => !outside.includes(c) && !(cafe?.cats.includes(c) && !sweeping) && meet?.letter.cat !== c && duo !== c && !(sc?.k === 'vet' && sc.cats.includes(c)))
  // 手伝う人は、その日の仕事場所に立つ。施設の中は、いちどに一人だけ増やす
  const team = sc || !s.day || s.phase !== 'day' ? [] : onDuty(s).map((w) => ({ w, job: dutyOf(s, w) }))
  const at = (job: string) => team.find((x) => x.job === job)?.w, bar = hasCafe(s) ? at('cafe') : undefined, vet = at('vet'), nurse = vet && !clinic ? undefined : at('care'), driver = at('fetch')
  const helper: [number, number] | null = sc?.k === 'stay' ? (() => { const [x, y] = homeOf(sc.cat); return s.cats[sc.cat]!.at === 'cell' ? [x + 30, y - 4] : [x + 20, y + 4] })() : sc?.k === 'vet' ? by : meet ? MEET.staff : cafe || fair ? null : [126, 168]
  const place = (c: Cat): { p: [number, number, number]; look: [Shape, Move]; den: boolean } => {
    const l = s.cats[c]!, bed = BEDS[l.spot] ?? BEDS[0], i = l.spot
    if (sc?.k === 'stay' && sc.cat === c) return { p: [bed[0], bed[1] + 2, 1.5], look: l.stage === 3 ? (said && !said.text.includes('座って') ? poseOf(`${c}:night`) : ['rub', 'nuzzle']) : ['relaxed', 'still'], den: l.stage < 2 }
    if (l.stage < 2) return { p: [bed[0], bed[1], 0], look: ['wary', 'still'], den: true }
    if (l.stage === 2 || tired(s, c)) return { p: [bed[0], bed[1] + 1, 1.5], look: [l.stage === 2 ? 'relaxed' : 'asleep', 'still'], den: false }
    const out = (turn + i * 2) % 5 < (lively(s, c) ? 3 : 2) && focus !== c, [x, y] = out ? ROAM[i] : bed, state = stateOf(s, c)
    return { p: [x, y + 1, out ? 0 : 1.5], look: out ? (state === 'play' || lively(s, c) ? ['stretch', 'still'] : state === 'calm' ? ['normal', 'still'] : ['relaxed', 'still']) : state === 'sleep' ? ['asleep', 'still'] : ['relaxed', 'still'], den: false }
  }
  const inHall: { depth: number; node: ReactNode }[] = [
    ...hall.map((c) => { const { p, look, den } = place(c); return { depth: p[0] + p[1], node: den ? <g key={c}><Hidden cat={c} stage={s.cats[c]!.stage} x={p[0]} y={p[1] - 5} act={null} />{onSpot && <Hit label={`${CATS[c].name}。${STAGE_SHORT[s.cats[c]!.stage]}`} selected={focus === c} onSelect={() => onSpot({ k: 'cat', cat: c })}><At x={p[0]} y={p[1]}><rect x="-15" y="-24" width="30" height="32" fill="transparent" /></At></Hit>}</g> : figure(c, p, 'hall', look) } }),
    ...HALL_AT.filter((g) => s.goods[g.of] >= g.n).map((g) => ({ depth: g.x + g.y, node: <At key={`${g.of}${g.n}`} x={g.x} y={g.y}><g transform={`scale(${g.k})`} pointerEvents="none"><Art name={g.name} /></g></At> })),
    ...(s.goods.tower ? [{ depth: 170, node: <At key="tower" x={56} y={114}><g transform={`scale(${SIZE.tower})`}><Art name="tower" /></g></At> }] : []),
    ...(helper && helper[0] < 144 && helper[1] < 205 ? [{ depth: helper[0] + helper[1], node: <Folk key="staff" look="p-staff" x={helper[0]} y={helper[1]} /> }] : []),
    ...(nurse ? [{ depth: 258, node: <Folk key={nurse} look={`p-${nurse}`} x={138} y={120} /> }] : []),
    ...(sc || !s.day ? [] : [{ depth: 236, node: <Folk key="friend" look="p-friend" x={52} y={184} /> }]),
  ].sort((a, b) => a.depth - b.depth)

  const cells = (at: number[]) => at.map((k) => {
    const [x0, y] = cellAtSpot(k)
    const room = cellCats.filter((x) => s.cats[x]!.spot === k), c = (near && room.includes(near) ? near : room[0]) as Cat | undefined, away = c && sc?.k === 'vet' && sc.cats.includes(c)
    if (!cellSpots(s).includes(k)) return <g key={k} pointerEvents="none"><At x={x0} y={y}><Art name="loop-store" /></At></g>
    const act = (x: Cat): [Shape, Move] | null => said && x === said.cat && said.ok ? (said.way === 'toy' ? ['reach', 'bat'] : s.cats[x]!.stage === 3 ? ['rub', 'nuzzle'] : ['relaxed', 'still']) : null
    return <g key={k}>
      <g pointerEvents="none"><At x={x0} y={y}><Art name="loop-nest" /></At></g>
      {!away && <g pointerEvents="none">{room.map((x, i) => <Hidden key={x} cat={x} stage={s.cats[x]!.stage} x={x0 + 25} y={y + 8} act={act(x)} pair={room.length > 1 ? (i ? 1 : -1) : 0} />)}</g>}
      <g pointerEvents="none" className="front" opacity={near && near === c ? .3 : 1}><At x={x0} y={y}><Art name="loop-cell" /></At></g>
      {onSpot && room.map((x, i) => <Hit key={x} label={`個室の${CATS[x].name}。${STAGE_SHORT[s.cats[x]!.stage]}`} selected={focus === x} onSelect={() => onSpot({ k: 'cat', cat: x })}><At x={x0 + 22} y={y + 12}><rect x={i ? 1 : -19} y="-24" width={room.length > 1 ? 20 : 40} height="36" fill="transparent" /></At></Hit>)}
    </g>
  })
  const onTable = sc?.k === 'vet' ? sc.cats.map((c, i) => <At key={c} x={exam[0] - 5 + (i - (clinic ? .5 : 0)) * (sc.cats.length > 2 ? 8 : 13)} y={exam[1] + 1} z={16.4}><Puss cat={c} shape="wary" size={sc.cats.length > 2 ? .7 : .9} /></At>) : null
  const yard = (b: Yard) => {
    const [x, y] = YARD[b], now = s.site.now?.what === b
    const n = levelOf(s, b), way = b in s.site.plan ? s.site.plan[b as Plan].way : null
    if (!n && !now) return null
    return <g key={b}>
      <At x={x} y={y}><Art name={n ? `loop-${b}` : 'loop-site'} />{n > 1 && way === null && <Art name="loop-staff2" />}</At>
      {way !== null && n > 1 && <At x={x} y={y}><Art name={`loop-${b}-${way}`} /></At>}
      {b === 'garden' && outside.map((c, i) => figure(c, gardenAt(i), 'x', ['relaxed', 'still']))}
      {way !== null && n > 2 && <At x={x + MORE_AT[b as Plan][0]} y={y + MORE_AT[b as Plan][1]}><Art name={`loop-${b}-${way}`} /></At>}
    </g>
  }
  // カフェの中
  const past = cafe && step ? cafe.steps.slice(0, beat + 1) : []
  const inCafe: { depth: number; node: ReactNode }[] = [
    ...(!hasCafe(s) ? [] : Object.keys(LAID) as FurnitureId[]).map((f) => { const [x, y] = cellAt(LAID[f]!), [a, b] = iso(x, y); return { depth: x + y, node: <g key={f} transform={`translate(${a} ${b}) scale(${SIZE[f]}) translate(${-a} ${-b})`}><Furniture id={f} x={x} y={y} opened />{f === 'box' && <At x={x} y={y}><Art name="boxfront" /></At>}</g> } }),
    ...(cafe && !sweeping ? cafe.cats.map((c) => {
      const at = spots(s, cafe.cats)[c]!, g = goodAt(at), o = g ? ON[g]! : [0, 2, 0], [x, y] = cellAt(at)
      const now = step && 'cat' in step && step.cat === c, by = past.findLast((q) => q.kind === 'come' && q.cat === c)
      const seat = by && s.guests.indexOf((by as { family: FamilyId }).family)
      const p: [number, number, number] = seat !== undefined && seat >= 0 ? [cellAt(SEATS[seat])[0] + 13, cellAt(SEATS[seat])[1] + 7, 0] : [x + o[0], y + o[1], o[2]]
      return { depth: p[0] + p[1] + (p[2] ? 6 : 0), node: figure(c, p, 'cafe', now ? poseOf(step.pose) : stateOf(s, c) === 'sleep' ? ['asleep', 'still'] : stateOf(s, c) === 'calm' ? ['relaxed', 'still'] : ['normal', 'still'], false) }
    }) : []),
    ...(cafe && !sweeping ? s.guests.flatMap((f, i) => { if (step && !arrived.includes(f)) return []; const [x, y] = cellAt(SEATS[i]); return [{ depth: x + y, node: <Group key={f} family={f} x={x} y={y} glad={step?.kind === 'glad' && step.family === f} /> }] }) : []),
    ...(bar ? [{ depth: 118, node: <Folk key={bar} look={`p-${bar}`} x={175} y={51} /> }] : []),
    { depth: 116, node: <Art key="lobby" name="loop-lobby" /> },
    // カフェの席は、段階ごとに増える
    ...SEAT_AT.slice(0, s.goods.seat).map(([name, x, y, k]) => ({ depth: x + y, node: <At key={`${x}`} x={x} y={y}><g transform={`scale(${k})`} pointerEvents="none"><Art name={name} /></g></At> })),
  ].sort((a, b) => a.depth - b.depth)
  const waits = waiting(s).length
  // 集会所
  const there = fair ? readyCats(s).filter((c) => !byPhoto(s, c)).concat(fair.said.flatMap((x) => (x.cat && x.go ? [x.cat] : []))) : [], photos = fair ? introCats(s).filter((c) => byPhoto(s, c)) : []
  // 駅前の部屋。会う人がいる時は、猫が一匹、そばへ来る
  const roomCats = catsAt(s, 'branch'), host = !sc && s.phase === 'day' ? at('branch') : undefined, sent = meet && inRoom ? [meet.letter.cat, ...(duo ? [duo] : [])] : []
  const inRoomNow: { depth: number; node: ReactNode }[] = [
    ...roomCats.filter((c) => !sent.includes(c)).map((c, i) => { const [x, y, z] = ROOM_CATS[(i + sent.length) % 2], state = stateOf({ ...s, cats: { ...s.cats, [c]: { ...s.cats[c]!, rest: 1 } } }, c); return { depth: x + y, node: <At key={c} x={x} y={y} z={z}><Puss cat={c} shape={state === 'sleep' ? 'asleep' : state === 'play' ? 'normal' : 'relaxed'} /></At> } }),
    ...sent.map((c, i) => { const [x, y] = ROOM_NEAR[i]; return { depth: x + y, node: <At key={c} x={x} y={y}><Puss cat={c} shape={meet!.said === 'go' ? 'rub' : CATS[c].shy ? 'relaxed' : 'normal'} move={meet!.said === 'go' ? 'nuzzle' : 'still'} /></At> } }),
    ...(meet ? [{ depth: ROOM_WHO[0] + ROOM_WHO[1], node: <g key="who" className="arrive"><Group family={meet.letter.family} x={ROOM_WHO[0]} y={ROOM_WHO[1]} glad={meet.said === 'go'} /></g> }] : []),
    ...(meet?.rival ? [{ depth: ROOM_NEXT[0] + ROOM_NEXT[1], node: <g key="next" className="arrive"><Group family={meet.rival.letter.family} x={ROOM_NEXT[0]} y={ROOM_NEXT[1]} /></g> }] : []),
    ...(meet || host ? [{ depth: ROOM_STAFF[0] + ROOM_STAFF[1], node: <Folk key="host" look={meet ? 'p-staff' : `p-${host}`} x={ROOM_STAFF[0]} y={ROOM_STAFF[1]} /> }] : []),
  ].sort((a, b) => a.depth - b.depth)
  // トライアル中の家。二匹で行った時は、二匹とも
  const went = visit ? pairOf(s, visit.cat) : [], timid = went.some((c) => s.cats[c]!.stage < 3)
  const athome: { depth: number; node: ReactNode }[] = visit ? [
    ...went.map((c, i) => { const [x, y, z, shape] = HOUSE_CATS[timid ? 'shy' : CATS[visit.cat].usual], a = x + i * 14, b = y + i * 6; return { depth: a + b, node: <At key={c} x={a} y={b} z={i ? .4 : z}><Puss cat={c} shape={i && shape === 'asleep' ? 'relaxed' : shape} /></At> } }),
    { depth: 128, node: <Group key="who" family={s.cats[visit.cat]!.family!} x={76} y={52} glad={visit.pick !== null} /> },
    { depth: 88, node: <Folk key="me" look="p-staff" x={64} y={24} /> },
  ].sort((a, b) => a.depth - b.depth) : []
  const queue: [number, number][] = [[30, 66], [28, 98], [112, 106]]
  const turnNow = fair ? fair.families[Math.min(fair.said.length, fair.families.length - 1)] : null

  return (
    <svg ref={svg} className={`world day${ready ? ' ready' : ''}`} role="group" aria-label={visit ? `${FAMILIES[s.cats[visit.cat]!.family!].name}の家` : inRoom ? '駅前の小さな部屋' : civic ? (civic.act === 'school' ? '学校の図書室' : '町の集会所') : fair ? '町の集会所。譲渡会' : hasCafe(s) ? '保護施設と、奥に猫カフェ' : '保護施設。奥の部屋は、準備中'} onPointerDown={(e) => { if (sweeping) { last.current = null; rub(e) } }} onPointerMove={(e) => { if (sweeping && (e.buttons || e.pointerType === 'touch')) rub(e) }} onPointerUp={stop} onPointerCancel={stop}>
      <g ref={camera} className={aside ? '' : 'camera'} style={{ transform: `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${zoom.toFixed(3)})` }}>
        {visit ? <g transform={`translate(${FAIR_AT.join(' ')})`} pointerEvents="none">
          <rect x="-3000" y="-3000" width="6000" height="6000" fill="#d6d3c4" />
          <Art name={FAMILY_IDS.indexOf(s.cats[visit.cat]!.family!) % 2 ? 'loop-house2' : 'loop-house'} />
          {athome.map((x) => x.node)}
        </g> : inRoom ? <g transform={`translate(${FAIR_AT.join(' ')})`} pointerEvents="none">
          <rect x="-3000" y="-3000" width="6000" height="6000" fill="#cdd8c6" />
          <Art name="loop-branch" />
          {inRoomNow.map((x) => x.node)}
        </g> : civic ? <g transform={`translate(${FAIR_AT.join(' ')})`} pointerEvents="none">
          <rect x="-3000" y="-3000" width="6000" height="6000" fill="#c9d8bd" />
          <Art name={civic.act === 'school' ? 'loop-class' : 'loop-fair'} />
          {rowOf(civic.act, civic.round).map(([look, x, y]) => (look === 'carrier' ? <At key={`${x}-${y}`} x={x} y={y}><g transform="scale(.52)"><Art name="carrier" /></g></At> : <Folk key={look} look={look} x={x} y={y} glad={civic.pick !== null && look[0] === 's'} />))}
        </g> : fair ? <g transform={`translate(${FAIR_AT.join(' ')})`}>
          <rect x="-3000" y="-3000" width="6000" height="6000" fill="#c9d8bd" />
          <Art name="loop-fair" />
          {photos.map((c, i) => <At key={c} x={52 + i * 26} y={1} z={27}><g transform="scale(.18)"><rect x="-52" y="-52" width="104" height="112" rx="6" fill="#fff" /><Head cat={c} x={0} y={0} /></g></At>)}
          {[0, 1, 2, 3].map((i) => <g key={i}>{there[i] && <At x={34 + i * 34} y={39}><Puss cat={there[i]} shape={fair.said.at(-1)?.cat === there[i] ? 'rub' : i % 2 ? 'relaxed' : 'normal'} /></At>}{there[i] && <At x={20 + i * 34} y={24}><Art name="loop-pen" /></At>}</g>)}
          <Folk look="p-staff" x={106} y={76} />
          {fair.families.filter((f) => f !== turnNow).map((f, i) => ({ f, at: queue[i] })).filter((q) => q.at[0] + q.at[1] < 154).map(({ f, at }) => <Group key={f} family={f} x={at[0]} y={at[1]} />)}
          {turnNow && <g key={turnNow} className="arrive"><Group family={turnNow} x={70} y={84} glad={!!fair.said.at(-1)?.go && fair.said.at(-1)!.family === turnNow} /></g>}
          {fair.families.filter((f) => f !== turnNow)[2] && <Group family={fair.families.filter((f) => f !== turnNow)[2]} x={queue[2][0]} y={queue[2][1]} />}
        </g> : <>
          <g pointerEvents="none">
            <g transform="translate(0 20)" className={kindOf(s.season) === 3 ? 'winter' : ''}><Ground />{(['saeki', 'miura', 'noda'] as const).map((a) => <At key={a} x={LOTS[a].x} y={LOTS[a].y}><Art name={`${a}-lit`} /></At>)}{TOWN_CATS.slice(0, s.goods.town * 2).map(([look, x, y]) => <At key={`${x}${y}`} x={x} y={y}><g transform={`scale(${CAT}) translate(-120 -162)`}><Art name={look} /></g></At>)}</g>
            <Art name="loop-room" />
            {catsAt(s, 'home').sort((a, b) => s.cats[a]!.since - s.cats[b]!.since).slice(-20).map((c, i) => <At key={c} x={44 + (i % 10) * 6.5} y={1} z={42 + Math.floor(i / 10) * 8}><g transform="scale(.066)"><circle r="46" fill="#fff" /><Head cat={c} x={0} y={0} /></g></At>)}
            <At x={6} y={1} z={48}><Bunting s={s} /></At>
            <Art name="loop-bar" />
          </g>
          <g pointerEvents="none">
            {sweeping && <Bin />}
            {sweeping && <g className="dust">{dust.map((f, i) => <g key={i} className={swept.has(i) ? 'gone' : ''} style={{ transform: swept.has(i) ? `translate(${BIN[0]}px, ${BIN[1] - 11}px) scale(.3)` : `translate(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px)` }}><image href={tuftArt(f.cat, i % 4)} x="-12" y="-12" width="24" height="24" transform={`rotate(${f.turn.toFixed(0)}) scale(${(f.r / 5).toFixed(2)})`} /></g>)}</g>}
            {inCafe.map((x) => x.node)}
            <Art name="loop-wall" /><g ref={door}><Art name="loop-door" /></g>
            {!hasCafe(s) && !sc && !focus && <At x={62} y={46}><rect x="-34" y="-11" width="68" height="19" rx="4" fill="#245447" /><text className="word" y="1.500" style={{ fill: '#fff' }}>カフェ準備中</text></At>}
          </g>
          {cells([0, 1, 2, 3])}
          {s.goods.hall > 0 && <g pointerEvents="none"><Art name="loop-beds" /></g>}
          {inHall.map((x) => x.node)}
          <g pointerEvents="none">
            <Art name="loop-exam" />
            {!clinic && onTable}
            {vet && !clinic && <Folk look={`p-${vet}`} x={by[0]} y={by[1]} />}
            {driver && <Folk look={`p-${driver}`} x={150} y={228} />}
            {helper && helper[0] >= 144 && helper[0] < 205 && helper[1] < 144 && <Folk look="p-staff" x={helper[0]} y={helper[1]} />}
            <g opacity={sc?.k === 'vet' ? .25 : 1}><Art name="loop-meet" /></g>
            {meet && <><Folk look="p-staff" x={MEET.staff[0]} y={MEET.staff[1]} /><g className="arrive"><Group family={meet.letter.family} x={(meet.rival ? MEET.one : MEET.who)[0]} y={(meet.rival ? MEET.one : MEET.who)[1]} glad={meet.said === 'go'} /></g>{meet.rival && <g className="arrive"><Group family={meet.rival.letter.family} x={MEET.next[0]} y={MEET.next[1]} /></g>}<At x={MEET.cat[0]} y={MEET.cat[1]}><Puss cat={meet.letter.cat} shape={meet.said === 'go' ? 'rub' : CATS[meet.letter.cat].shy ? 'wary' : 'normal'} move={meet.said === 'go' ? 'nuzzle' : 'still'} /></At>{duo && <At x={MEET.cat[0] + 13} y={MEET.cat[1] + 5}><Puss cat={duo} shape={meet.said === 'go' ? 'relaxed' : 'normal'} /></At>}</>}
          </g>
          {/* 向かいの空き地に建った物 */}
          <g pointerEvents="none">{yard('cells')}</g>
          {s.site.built.cells > 0 && cells([WING, WING + 1])}
          <g pointerEvents="none">
            {helper && sc?.k === 'stay' && helper[1] >= 205 && <Folk look="p-staff" x={helper[0]} y={helper[1]} />}
            {yard('desk')}{yard('annex')}
            {yard('clinic')}{clinic && onTable}
            {clinic && (vet || sc?.k === 'vet') && <Folk look={vet ? `p-${vet}` : 'p-staff'} x={by[0]} y={by[1]} />}
            {yard('staff')}
            {yard('garden')}
          </g>
          {onSpot && <>
            {waits > 0 && <Mark big={big} at={iso(131, 106, 30)} icon="phone" text={`相談${waits}`} label={`相談の電話。${waits}件`} onSelect={() => onSpot({ k: 'calls' })} />}
            {vetCats(s).length > 0 && <Mark big={big} at={iso(exam[0] + 14, exam[1], 34)} icon="umbrella" text={`検査${vetCats(s).length}`} label={`検査を待つ猫。${vetCats(s).length}匹`} onSelect={() => onSpot({ k: 'vet' })} />}
            {!s.opened && cafeCats(s).length > 0 && <Mark big={big} at={iso(80, 40, 26)} icon="door" text="カフェ" label="カフェを開く" onSelect={() => onSpot({ k: 'cafe' })} />}
            {civics(s).length > 0 && <Mark big={big} at={iso(150, 236, 16)} icon="people" text="町へ" label="町へ出る" onSelect={() => onSpot({ k: 'out' })} />}
            {s.letters.length > 0 && <Mark big={big} at={iso(176, 172, 24)} icon="letter" text={`手紙${s.letters.length}`} label={`会いたいという手紙。${s.letters.length}通`} onSelect={() => onSpot({ k: 'letters' })} />}
          </>}
          <g className={`dusk${dusk ? ' on' : ''}`} pointerEvents="none" aria-hidden="true"><rect x="-3000" y="-3000" width="6000" height="6000" className="dim" />{([[70, 50, 110], [90, 150, 130], [178, 180, 80]] as const).map(([x, y, r]) => { const [a, b] = iso(x, y); return <ellipse key={x} cx={a} cy={b} rx={r} ry={r * .58} fill="url(#lamp)" className="lamp" /> })}<defs><radialGradient id="lamp"><stop offset="0" stopColor="#ffc56e" stopOpacity=".95" /><stop offset="1" stopColor="#ffb45a" stopOpacity="0" /></radialGradient></defs></g>
          {sweeping && brush && <circle className="brush" pointerEvents="none" cx={brush[0]} cy={brush[1]} r={REACH} />}
        </>}
      </g>
    </svg>
  )
}
