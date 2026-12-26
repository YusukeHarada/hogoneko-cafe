import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from 'react'
import type { FurnitureId } from '../data/furniture.ts'
import { Art } from '../ui/Art.tsx'
import { CatFigure, Head } from '../ui/CatArt.tsx'
import { iso, LOTS } from '../ui/view.ts'
import { At, Flat, Furniture, Ground, Hit, type Free } from '../ui/World.tsx'
import { IconPath } from '../ui/Icon.tsx'
import { CATS, GOODS, GUESTS, poseOf, STATES, TOOLS, type Cat, type Move, type Shape, type State } from './data.ts'
import { tuftArt } from './fur.ts'
import { catsOf, COLS, FLOOR, goodAt, extraOf, goodsOf, happy, intake, isCat, lively, outOf, pairs, put, rankOf, shy, spots, stateOf, tired, type Loop, type Seat, type Step } from './engine.ts'

export type Held = Cat | FurnitureId | null
/** 様子の印。猫と客で同じ絵を使い、形・色・言葉で分ける。12×12 */
const Glyph = ({ kind }: { kind: State }) => <g className={`st st-${kind}`}><circle r="6.500" />{kind === 'play'
  ? <path d="M-3.600 0A3.600 3.600 0 1 1 3.600 0A3.600 3.600 0 1 1-3.600 0M-3-2Q0 0 3-2M-3 2Q0 0 3 2" />
  : <g transform="scale(.37) translate(-12 -12)"><IconPath name={kind === 'pet' ? 'hand' : kind === 'sleep' ? 'moon' : 'eye'} /></g>}</g>
export const StateTag = ({ kind, text }: { kind: State; text?: string }) => <span className="sttag"><svg viewBox="-7 -7 14 14" aria-hidden="true"><Glyph kind={kind} /></svg>{text ?? STATES[kind].cat}</span>
export const wishText = ({ wish: w }: Pick<Seat, 'wish'>): string => (w.k === 'state' ? STATES[w.state].guest : w.k === 'many' ? '大勢の猫' : w.k === 'cat' ? CATS[w.cat].name : 'どの猫でも')
const Smile = () => <g><circle r="9" fill="#ffd862" stroke="#fff" strokeWidth="1.500" /><path d="M-4.500-1.500Q-3-4-1.500-1.500M1.500-1.500Q3-4 4.500-1.500M-4 2Q0 6 4 2" fill="none" stroke="#5a4320" strokeWidth="1.500" strokeLinecap="round" /></g>
const WishMark = ({ w }: { w: Seat['wish'] }) => (w.k === 'state' ? <Glyph kind={w.state} /> : <>
  {w.k === 'many' && <g transform="translate(-3 -1.500) scale(.13)"><circle r="41" fill="#f1dcb4" /><Head cat="sumi" x={0} y={0} /></g>}
  <g transform={w.k === 'many' ? 'translate(2.500 1) scale(.13)' : 'scale(.16)'}><circle r="41" fill="#f1dcb4" /><Head cat={w.k === 'cat' ? w.cat : 'mugi'} x={0} y={0} /></g></>)
export const WishTag = ({ g }: { g: Pick<Seat, 'wish'> }) => <span className="sttag"><svg viewBox="-7 -7 14 14" aria-hidden="true"><WishMark w={g.wish} /></svg>{wishText(g)}</span>
/** 客の望み。合う猫がカフェに出ると、笑顔に変わる */
function Bubble({ g, glad }: { g: Seat; glad: boolean }) {
  if (glad) return <g key="glad" className="burst"><Smile /></g>
  const text = wishText(g), wide = text.length * 8 + 22
  return (
    <g className="burst">
      <path d={`M${-wide / 2 + 8}-9H${wide / 2 - 8}A8 8 0 0 1 ${wide / 2 - 8} 7H4L0 12L-4 7H${-wide / 2 + 8}A8 8 0 0 1 ${-wide / 2 + 8}-9Z`} className="bubble" />
      <g transform={`translate(${-wide / 2 + 9.500} -1)`}><WishMark w={g.wish} /></g>
      <text className="word" x="8" y="2">{text}</text>
    </g>
  )
}

// 1m = 20。戸は 2m、人は約 1.55m。人・猫・家具をこの縮尺にそろえる（猫だけは、表情が見えるように少し大きい）
const PERSON = .36, CAT = .128
const SIZE: Partial<Record<FurnitureId, number>> = { box: .48, cushion: .48, tower: .72, plant: .58, books: .66, counter: .68, table1: .62, table2: .62 }
const sizeOf = (f: FurnitureId) => SIZE[f] ?? .66
/** マスの中心。境の壁から手前だけがカフェ */
const cellAt = (cell: number): [number, number] => [32 + (cell % COLS) * 30, 59 + Math.floor(cell / COLS) * 31]
const Item = ({ id, x, y, children }: { id: FurnitureId; x: number; y: number; children: ReactNode }) => { const [a, b] = iso(x, y); return <g transform={`translate(${a} ${b}) scale(${sizeOf(id)}) translate(${-a} ${-b})`}>{children}</g> }
/** 家具の上での、猫の足元のずれと高さ */
const ON: Partial<Record<FurnitureId, [number, number, number]>> = { box: [0, 1, 1], cushion: [0, 1, 2], tower: [0, 0, 22], plant: [8, 8, 0], books: [8, 8, 0], counter: [9, 9, 0], table1: [9, 9, 0], table2: [9, 9, 0] }
/** 施設の寝床と、新しい猫の個室の寝床。art/props.py の LOOP_BEDS と同じ */
const BACK: [number, number][] = [14, 31].flatMap((y) => [0, 1, 2, 3].map((i): [number, number] => [50 + i * 17, y]))
const CELL: [number, number] = [21, 22]
/** 猫の通る戸の、施設側とカフェ側 */
const DOOR: [number, number][] = [[112, 34], [112, 52]]
/** 相手をしていない時の、好きな所。壁の段・高い通り道・ソファ。猫ごとに決まっていて、重ならない */
const PERCH: Record<Cat, [number, number, number]> = {
  kohaku: [4.5, 66, 42], hachi: [4.5, 84, 42], sumi: [4.5, 101, 42], shiratama: [4.5, 54, 21],
  mugi: [8.5, 94, 8.4], maru: [8.5, 69, 8.4], azuki: [8.5, 106, 8.4], kiji: [8.5, 81, 8.4],
}
/** 試作だけの、しぐさの姿も描ける猫。足元は CatFigure と同じ */
export function LoopCat({ cat, shape, move = 'still' }: { cat: Cat; shape: Shape; move?: Move }) {
  if (shape === 'normal' || shape === 'relaxed' || shape === 'asleep' || shape === 'wary') return <g className={`mv mv-${move}`}><CatFigure cat={cat} mood={shape} /></g>
  return <g className={`mv mv-${move}`}><g transform="translate(120 162) scale(.82)"><g className="breathe"><Art name={`${cat}-${shape}`} /></g></g></g>
}
/** 猫や客の前にあると、姿を隠してしまう背の高い家具 */
const TALL: FurnitureId[] = ['tower', 'books', 'plant', 'counter', 'table1', 'table2']
const BOX: [number, number, number, number] = [-12, 72, 272, 196]
const spotOf = (s: Loop, cell: number): [number, number, number] => { const [x, y] = cellAt(cell); const g = goodAt(s, cell); const o = g ? ON[g]! : [0, 2, 0]; return [x + o[0], y + o[1], o[2]] }

export interface Fluff { x: number; y: number; cat: Cat; r: number; turn: number }
/** 床に散らばった毛。同じ日なら、いつも同じ場所 */
export function fluffs(s: Loop): Fluff[] {
  const fur = s.result?.fur ?? []
  const laid = goodsOf(s).flatMap((f) => (s.goods[f] === null ? [] : [cellAt(s.goods[f]!)]))
  let k = s.day * 7
  const next = () => { k = (k * 1103515245 + 12345) % 2147483648; return k / 2147483648 }
  return fur.flatMap((t) => {
    const [x, y] = cellAt(t.cell)
    return Array.from({ length: t.n }, () => {
      // 家具の上には落とさない
      let p: [number, number] = [x, y]
      for (let i = 0; i < 9; i++) {
        p = [Math.min(Math.max(x + (next() - .5) * 62, 22), 165), Math.min(Math.max(y + (next() - .5) * 54, 50), 166)]
        if (p[0] < 38 && p[1] > 132) continue // 前室には猫が入らない
        if (laid.every(([u, v]) => Math.hypot(p[0] - u, p[1] - v) > 13)) break
      }
      const [a, b] = iso(...p)
      return { x: a, y: b, cat: t.cat, r: 2.5 + next() * 1.2, turn: next() * 360 }
    })
  })
}
/** ふた付きのごみ箱。集めた毛は、すぐ捨てる */
const BIN = iso(46, 178)
const Bin = () => <g transform={`translate(${BIN[0]} ${BIN[1]})`}><ellipse cy="1" rx="9" ry="4" fill="#26332f" opacity=".25" /><path d="M-7-14L-6 0Q0 3 6 0L7-14Z" fill="#7fa79a" /><ellipse cy="-14" rx="7.500" ry="3.500" fill="#245447" /><ellipse cy="-15.500" rx="7.500" ry="3.500" fill="#3f7565" /></g>
const Spark = ({ x, y }: { x: number; y: number }) => <path className="spark" d="M0-6Q1-1 6 0Q1 1 0 6Q-1 1-6 0Q-1-1 0-6Z" transform={`translate(${x} ${y})`} fill="#fff" />

export function LoopWorld({ s, free, ready, held, setHeld, onPut, onShow, step, playing, beat, sweeping, swept, setSwept }: { beat: number; sweeping: boolean; swept: ReadonlySet<number>; setSwept: (f: (s: ReadonlySet<number>) => ReadonlySet<number>) => void; s: Loop; free: Free; ready: boolean; held: Held; setHeld: (h: Held) => void; onPut: (what: FurnitureId, cell: number | null) => void; onShow: (cat: Cat) => void; step: Step | null; playing: boolean }) {
  const svg = useRef<SVGSVGElement>(null)
  const camera = useRef<SVGGElement>(null)
  const drag = useRef<{ what: Cat | FurnitureId; x: number; y: number; moved: boolean } | null>(null)
  const swallow = useRef(false)
  const [ghost, setGhost] = useState<[number, number] | null>(null)
  // 店を開けている間は、今来ている客に寄る
  const seat = playing ? s.today.guests.find((g) => g.id === s.result!.steps.slice(0, beat + 1).flatMap((x) => (x.kind === 'open' ? [x.guest] : [])).at(-1)) : undefined
  const near = seat && iso(...cellAt(seat.cell))
  const [cx, cy, w, h] = near ? [near[0] * .75 + BOX[0] * .25, near[1] - 8, 158, 118] : BOX
  const zoom = Math.min(Math.max(Math.min((free.right - free.left) / w, (free.bottom - free.top) / h), 0.6), 3.4)
  const tx = (free.left + free.right) / 2 - cx * zoom, ty = (free.top + free.bottom) / 2 - cy * zoom
  const edit = s.phase === 'morning' && !playing

  const at = (e: PointerEvent): [number, number] => { const m = camera.current!.getScreenCTM()!.inverse(); const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [p.x, p.y] }
  const cellFrom = ([a, b]: [number, number]): number | null => {
    const x = b + a / 1.732, y = b - a / 1.732
    const col = Math.round((x - 32) / 30), row = Math.min(3, Math.max(0, Math.round((y - 59) / 31)))
    return col >= 0 && col < COLS && y > 43 && y < 176 ? col + row * COLS : null
  }
  // 抜け毛を集める
  const cleaned = s.phase === 'evening' && !playing && !!s.result?.swept
  const dust = useMemo(() => (sweeping ? fluffs(s) : []), [sweeping, s])
  const [brush, setBrush] = useState<[number, number] | null>(null)
  const last = useRef<[number, number] | null>(null)
  const { r: reach } = TOOLS[s.tool]
  const rub = (p: [number, number]) => {
    const q = last.current ?? p
    last.current = p
    setBrush(p)
    const dx = p[0] - q[0], dy = p[1] - q[1], len = dx * dx + dy * dy
    const hit = dust.flatMap((f, i) => { const t = len ? Math.min(1, Math.max(0, ((f.x - q[0]) * dx + (f.y - q[1]) * dy) / len)) : 0; return Math.hypot(f.x - q[0] - dx * t, f.y - q[1] - dy * t) <= reach ? [i] : [] })
    setSwept((was) => (hit.some((i) => !was.has(i)) ? new Set([...was, ...hit]) : was))
  }
  // ロボットは、いちばん近い毛へ勝手に走る
  const robot = sweeping && s.tool === TOOLS.length - 1
  const at0 = useRef<[number, number]>([-20, 130])
  const [bot, setBot] = useState<[number, number]>([-20, 130])
  const sweptRef = useRef(swept)
  sweptRef.current = swept
  useEffect(() => {
    if (!robot) return
    // 動きを減らす設定では、走らずに集め終える
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { const t = setTimeout(() => setSwept(() => new Set(dust.keys())), 600); return () => clearTimeout(t) }
    const t = setInterval(() => {
      const [x, y] = at0.current
      const near = dust.map((f, i) => ({ f, i, d: Math.hypot(f.x - x, f.y - y) })).filter((o) => !sweptRef.current.has(o.i)).sort((a, b) => a.d - b.d)
      if (!near.length) return
      const { f, d } = near[0], go = Math.min(1, 5 / Math.max(d, .1))
      at0.current = [x + (f.x - x) * go, y + (f.y - y) * go]
      setBot(at0.current)
      const got = near.filter((o) => o.d < 13).map((o) => o.i)
      if (got.length) setSwept((was) => new Set([...was, ...got]))
    }, 60)
    return () => clearInterval(t)
  }, [robot, dust, setSwept])
  const down = (e: PointerEvent) => {
    swallow.current = false
    if (sweeping) { last.current = null; rub(at(e)); return }
    const what = edit && (e.target as Element).closest<SVGElement>('[data-what]')?.dataset.what
    if (what) drag.current = { what: what as Cat, x: e.clientX, y: e.clientY, moved: false }
  }
  const move = (e: PointerEvent) => {
    if (sweeping) { if (e.buttons || e.pointerType === 'touch') rub(at(e)); return }
    const d = drag.current
    if (!d || (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 9)) return
    if (!d.moved) { d.moved = true; setHeld(d.what) }
    setGhost(at(e))
  }
  const up = (e: PointerEvent) => {
    last.current = null
    setBrush(null)
    const d = drag.current
    drag.current = null
    if (!d?.moved) return
    swallow.current = true
    setGhost(null)
    const p = at(e), cell = cellFrom(p)
    // 猫は、カフェの床で放すと出て、ほかで放すと施設へ戻る。居場所は猫が決める
    if (!isCat(d.what)) onPut(d.what, cell)
    else if ((cell !== null) !== s.cats[d.what]) onShow(d.what)
    setHeld(null)
  }
  const cancel = () => { last.current = null; setBrush(null); drag.current = null; setGhost(null); setHeld(null) }

  const now = step && step.kind !== 'open' ? step : null
  /** ここまでに起きた出来事 */
  const past = playing ? s.result!.steps.slice(0, beat + 1) : []
  const arrivedAt = past.flatMap((x) => (x.kind === 'open' ? [x.guest] : [])).at(-1) ?? null
  // 相手をしていない猫は、ときどき好きな所へ移る
  const [turn, setTurn] = useState<Partial<Record<Cat, number>>>({})
  const who = pairs(s)
  const idle = edit ? outOf(s).filter((c) => !Object.values(who).includes(c)).join() : ''
  useEffect(() => {
    if (!idle || held || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let i = 0
    const list = idle.split(',') as Cat[]
    const t = setInterval(() => { const c = list[i++ % list.length]; setTurn((x) => ({ ...x, [c]: (x[c] ?? 0) + 1 })) }, 3500)
    return () => clearInterval(t)
  }, [idle, held])
  const open = edit || playing
  const seats = open ? spots(s, edit ? turn : {}) : {}
  /** 猫がそばにいる客 */
  const withWhom = (c: Cat) => s.today.guests.filter((g) => (edit ? who[g.id] === c : past.some((x) => x.kind === 'come' && x.cat === c && x.guest === g.id))).at(edit ? 0 : -1)
  /** カフェでの居場所と、重なりの順。施設にいれば null */
  const place = (c: Cat): { p: [number, number, number]; depth: number } | null => {
    if (!open || !s.cats[c]) return null
    // 元気いっぱいのしぐさは、来ている客の近くで見せる
    if (seat && now && 'cat' in now && now.cat === c && now.ids[0].endsWith(':fresh')) { const [x, y] = cellAt(seat.cell), p: [number, number, number] = [Math.min(x + 24, 160), Math.min(y + 12, 162), 0]; return { p, depth: p[0] + p[1] } }
    const g = withWhom(c)
    if (g) { const [x, y] = cellAt(g.cell); return { p: [x + 12, y + 5, 0], depth: x + y + 8 } }
    const cell = seats[c]
    if (cell === undefined) return null
    // 朝は三回に一回、開店中は床でしぐさを見せる時のほか、壁の段やソファで過ごす
    if (edit ? ((turn[c] ?? 0) + catsOf(s).indexOf(c)) % 3 === 1 : !goodAt(s, cell) && !(now && 'cat' in now && now.cat === c)) return { p: PERCH[c], depth: PERCH[c][0] + PERCH[c][1] }
    const [x, y, z] = spotOf(s, cell), [a, b] = cellAt(cell)
    return { p: [x, y, z], depth: a + b + (x >= a + 8 ? 6 : 2) }
  }
  /** 猫の姿と動き。しぐさの文がある時は、それに合わせる */
  const look = (c: Cat, on: boolean): [Shape, Move] => {
    if (now && 'cat' in now && now.cat === c) return poseOf(now.ids[0])
    if (!open) return s.night === c ? poseOf(`${c}:night`) : ['asleep', 'still']
    if (!on) return [stateOf(s, c) === 'sleep' ? 'asleep' : 'relaxed', 'still']
    if (shy(s, c)) return ['wary', 'still']
    const state = stateOf(s, c)
    if (withWhom(c)) return state === 'play' ? ['reach', 'bat'] : state === 'pet' ? ['rub', 'nuzzle'] : [state === 'sleep' ? 'asleep' : 'relaxed', 'still']
    return [state === 'sleep' ? 'asleep' : state === 'calm' ? 'relaxed' : lively(s, c) && ((turn[c] ?? 0) & 1) === 0 ? 'stretch' : 'normal', 'still']
  }
  // カフェと施設の間は、戸を通って歩く。戸は、通る時だけ開く
  const steps = useRef(new Map<Cat, { el: Element; to: string; on: boolean }>())
  const door = useRef<SVGGElement>(null)
  useLayoutEffect(() => {
    let through = false
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    for (const el of svg.current!.querySelectorAll<SVGGElement>('.actor[data-what]')) {
      const c = el.dataset.what as Cat, was = steps.current.get(c), to = el.style.transform, on = el.dataset.on === '1'
      if (was && was.el !== el && was.to !== to && !still) {
        const cross = was.on !== on, way = cross ? (on ? DOOR : [...DOOR].reverse()).map((p) => { const [a, b] = iso(...p); return { transform: `translate(${a}px, ${b}px)` } }) : []
        through ||= cross
        el.animate([{ transform: was.to }, ...way, { transform: to }], { duration: cross ? 1100 : 800, easing: 'ease-in-out' })
      }
      steps.current.set(c, { el, to, on })
    }
    if (through) door.current?.animate([{ transform: 'none' }, { transform: 'translate(-15px, -8.7px)', offset: .25 }, { transform: 'translate(-15px, -8.7px)', offset: .75 }, { transform: 'none' }], { duration: 1200 })
  })
  const figure = (c: Cat, x: number, y: number, z: number, on: boolean) => {
    const [a, b] = iso(x, y, z)
    const acts = !!now && 'cat' in now && now.cat === c
    const label = `${CATS[c].name}。${tired(s, c) ? '今日はお休み' : STATES[stateOf(s, c)].cat}。${on ? 'カフェにいる' : '保護施設にいる'}`
    const [shape, mv] = look(c, on)
    return (
      <g key={c} className="actor" data-what={c} data-on={on ? 1 : 0} style={{ transform: `translate(${a.toFixed(1)}px, ${b.toFixed(1)}px)`, opacity: ghost && held === c ? .35 : 1 }} pointerEvents={held && edit ? 'none' : undefined}>
        <Hit label={label} selected={held === c} onSelect={() => { if (edit) onShow(c) }}>
          <rect x="-14" y="-24" width="28" height="30" fill="transparent" />
          <g key={acts ? beat : shape} pointerEvents="none"><g transform={`scale(${CAT}) translate(-120 -162)`}><LoopCat cat={c} shape={shape} move={mv} /></g></g>
        </Hit>
      </g>
    )
  }
  const laid = goodsOf(s).filter((f) => s.goods[f] !== null)
  // 陰に猫か客がいる家具は、透かす
  const seen = open ? [...catsOf(s).flatMap((c) => { const at = place(c); return at && at.p[0] > 14 ? [{ at: iso(...at.p), depth: at.depth }] : [] }), ...s.today.guests.map((g) => { const [x, y] = cellAt(g.cell); return { at: iso(x, y), depth: x + y } })] : []
  const veils = (f: FurnitureId, x: number, y: number) => { const [a, b] = iso(x, y); return TALL.includes(f) && seen.some((o) => o.depth < x + y && Math.abs(o.at[0] - a) < 17 && b - o.at[1] > 3 && b - o.at[1] < 24) }
  const items = [
    ...laid.map((f) => {
      const [x, y] = cellAt(s.goods[f]!)
      return { depth: x + y, node: <g key={f} data-what={f} pointerEvents={held && edit ? 'none' : undefined} opacity={ghost && held === f ? .35 : veils(f, x, y) ? .5 : 1}>{edit ? <Hit label={GOODS[f].name} selected={held === f} onSelect={() => setHeld(f)}><Item id={f} x={x} y={y}><Furniture id={f} x={x} y={y} opened /></Item></Hit> : <Item id={f} x={x} y={y}><Furniture id={f} x={x} y={y} opened /></Item>}</g> }
    }),
    ...(s.goods.box != null ? [{ depth: cellAt(s.goods.box)[0] + cellAt(s.goods.box)[1] + 2.5, node: <g key="boxfront" pointerEvents="none"><Item id="box" x={cellAt(s.goods.box)[0]} y={cellAt(s.goods.box)[1]}><At x={cellAt(s.goods.box)[0]} y={cellAt(s.goods.box)[1]}><Art name="boxfront" /></At></Item></g> }] : []),
    ...catsOf(s).flatMap((c) => { const at = place(c); return at ? [{ depth: at.depth, node: figure(c, ...at.p, true) }] : [] }),
    // 閉店したら、客は帰る
    ...(sweeping || cleaned ? [] : s.today.guests).map((g) => {
      const [x, y] = cellAt(g.cell), looks = GUESTS[g.id].looks
      const glad = !!now && now.kind === 'smile' && now.guest === g.id
      return { depth: x + y, node: <g key={g.id} pointerEvents="none">{looks.map((k, i) => <At key={k} x={x - (looks.length > 1 ? 4 - i * 9.5 : 0)} y={y + (looks.length > 1 ? 3 - i * 5 : 0)}><g key={glad ? beat : ''} className={glad ? 'glad' : ''}><g transform={`scale(${PERSON})`}><g className={glad ? 'talking' : 'standing'}><Art name={`s-${k}`} /></g></g></g></At>)}</g> }
    }),
  ].sort((a, b) => a.depth - b.depth)

  const cells = edit && held && !isCat(held) ? FLOOR.filter((i) => s.goods[held] === i || put(s, held, i)) : []
  const press = (i: number) => { if (s.goods[held as FurnitureId] !== i) onPut(held as FurnitureId, i); setHeld(null) }
  // 吹き出しが隣と重なる時は、片方を上げる
  const bubbles: Record<string, [number, number]> = {}
  for (const { id, at: [a, b] } of s.today.guests.map((g) => ({ id: g.id, at: iso(...cellAt(g.cell), 29) })).sort((p, q) => q.at[1] - p.at[1])) {
    let y = b
    while (Object.values(bubbles).some(([u, v]) => Math.abs(u - a) < 60 && Math.abs(v - y) < 18)) y -= 6
    bubbles[id] = [a, y]
  }
  const back = catsOf(s).filter((c) => !place(c)), fresh = intake(s)
  /** 施設で寝ている猫の寝顔を、だれかが見ているか */
  const watched = (c: Cat) => edit && Object.values(who).includes(c)
  return (
    <svg ref={svg} className={`world day${ready ? ' ready' : ''}${ghost ? ' moving' : ''}`} role="group" aria-label="保護猫カフェ" onClick={() => setHeld(null)}
      onClickCapture={(e: MouseEvent) => { if (swallow.current) { e.stopPropagation(); swallow.current = false } }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}>
      <g ref={camera} className="camera" style={{ transform: `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${zoom.toFixed(3)})` }}>
        <g pointerEvents="none">
          <Ground />
          {(['saeki', 'miura', 'noda'] as const).map((a) => <At key={a} x={LOTS[a].x} y={LOTS[a].y}><Art name={`${a}-lit`} /></At>)}
          <Art name="loop-room" />
          {s.homes.slice(-5).map((m, i) => <At key={m.cat} x={50 + i * 11} y={1} z={43}><g transform="scale(.085)"><circle r="46" fill="#fff" /><Head cat={m.cat} x={0} y={0} /></g></At>)}
        </g>
        <g pointerEvents="none">
          {fresh && <g role="img" aria-label="個室で過ごす、新しい猫" transform={`translate(${iso(...CELL).join(' ')}) scale(${CAT}) translate(-120 -162)`}><LoopCat cat={fresh.cat} shape={fresh.day - s.day > 1 ? 'wary' : 'relaxed'} /></g>}
          <Art name="loop-cell" />
        </g>
        {back.map((c) => ({ c, p: BACK[catsOf(s).indexOf(c) % BACK.length] })).sort((a, b) => a.p[0] + a.p[1] - b.p[0] - b.p[1]).map(({ c, p }) => figure(c, p[0], p[1], 0, false))}
        <g pointerEvents="none">
          <At x={146} y={28}><g transform={`scale(${PERSON})`}><g className="standing"><Art name="p-staff" /></g></g></At>
          <Art name="loop-wall" /><g ref={door}><Art name="loop-door" /></g>
        </g>
        {edit && held && FLOOR.map((i) => { const [x, y] = cellAt(i); return <Flat key={i} x={x - 14} y={y - 14} w={28} h={28} fill="#fff" o={ghost && isCat(held) ? .7 : .16} /> })}
        {cells.map((i) => { const [x, y] = cellAt(i); return <Hit key={i} label={`${`奥から${Math.floor(i / COLS) + 1}列目`}の、左から${(i % COLS) + 1}番目に置く`} selected={false} onSelect={() => press(i)}><g className="cell"><Flat x={x - 14} y={y - 14} w={28} h={28} fill="#fff" o={.8} /></g></Hit> })}
        {s.clean > 0 && <g pointerEvents="none" className="gloss">{[24, 78, 132].map((x) => <Flat key={x} x={x} y={46} w={9} h={122} fill="#fff" o={.035 * rankOf(s.clean)} />)}</g>}
        {(sweeping || cleaned) && <g pointerEvents="none"><Bin /></g>}
        {sweeping && <g pointerEvents="none" className="dust">
          {dust.map((f, i) => <g key={i} className={swept.has(i) ? 'gone' : ''} style={{ transform: swept.has(i) ? `translate(${BIN[0]}px, ${BIN[1] - 14}px) scale(.3)` : `translate(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px)` }}><image href={tuftArt(f.cat, i % 4)} x="-12" y="-12" width="24" height="24" transform={`rotate(${f.turn.toFixed(0)}) scale(${(f.r / 5).toFixed(2)})`} /></g>)}
          {robot && <g transform={`translate(${bot[0]} ${bot[1]})`}><ellipse cy="2" rx="13" ry="7.500" fill="#26332f" opacity=".3" /><ellipse rx="12" ry="7" fill="#dfe6e2" /><ellipse cy="-3" rx="12" ry="7" fill="#fff" stroke="#788a82" strokeWidth=".8" /><circle cy="-4" r="2" fill="#245447" /></g>}
        </g>}
        {/* 物が多い店では、陰の床が見えるように透かす */}
        <g className={sweeping && laid.length > 4 ? 'see' : ''}>{items.map((x) => x.node)}</g>
        <g pointerEvents="none"><Art name="loop-lobby" /></g>
        {sweeping && brush && <circle className="brush" pointerEvents="none" cx={brush[0]} cy={brush[1]} r={reach} />}
        {cleaned && <g pointerEvents="none">{[[26, 136], [60, 66], [88, 156], [126, 96], [150, 150]].map(([x, y]) => <Spark key={x} x={iso(x, y)[0]} y={iso(x, y)[1]} />)}</g>}
        {(edit || playing) && <g pointerEvents="none" opacity={ghost ? .55 : 1}>
          {edit && catsOf(s).map((c) => {
            const at = place(c), rest = shy(s, c)
            // 施設の猫は、寝顔が見られている時だけ印を出す
            if (!at) { if (!watched(c)) return null; const [a, b] = iso(...BACK[catsOf(s).indexOf(c) % BACK.length]); return <g key={c} className="tag" transform={`translate(${a} ${b + 7})`}><circle r="7.500" fill="#fff" /><Glyph kind="sleep" /></g> }
            const [a, b] = iso(...at.p), extra = extraOf(s, c)
            return <g key={c} className="actor tag" style={{ transform: `translate(${a.toFixed(1)}px, ${(b + 9).toFixed(1)}px)` }}>
              {rest ? <><rect x="-22" y="-6" width="44" height="12" rx="6" fill="#fff" /><text className="tiny" y="2.600">猫が多い</text></> : <>
                {extra && <g transform="translate(11 1) scale(.72)"><circle r="7.500" fill="#fff" /><Glyph kind={extra} /></g>}
                <circle r="7.500" fill="#fff" /><Glyph kind={stateOf(s, c)} />
                {lively(s, c) && <path d="M0-5Q.8-.8 5 0Q.8.8 0 5Q-.8.8-5 0Q-.8-.8 0-5Z" transform="translate(-7 -6)" fill="#ffc93c" stroke="#fff" strokeWidth="1" />}</>}</g>
          })}
          {s.today.guests.map((g, i) => {
            const [a, b] = bubbles[g.id]
            // 店を開けた後は、来た客から順に出す
            const turn = playing && step ? s.today.guests.findIndex((x) => x.id === arrivedAt) : s.today.guests.length
            if (i > turn) return null
            const done = playing && (i < turn || step?.kind === 'smile')
            if (playing && !happy(s, g) && (i < turn || step?.kind === 'idle')) return null
            return <g key={g.id} transform={`translate(${a} ${b})`}><Bubble key={String(edit ? happy(s, g) : done)} g={g} glad={edit ? happy(s, g) : done} /></g>
          })}
        </g>}
        {ghost && held && <g pointerEvents="none" transform={`translate(${ghost[0]} ${ghost[1] + 8})`} opacity=".9">{isCat(held) ? <g transform="scale(.2) translate(-120 -162)"><CatFigure cat={held} mood="wary" /></g> : <g transform={`scale(${sizeOf(held)})`}><Art name={held === 'box' ? 'boxback' : held} /></g>}</g>}
      </g>
    </svg>
  )
}
