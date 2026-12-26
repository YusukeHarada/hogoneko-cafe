import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { cellAt, CELLS, type FurnitureId } from '../data/furniture.ts'
import { Art } from '../ui/Art.tsx'
import { CatFigure, Head } from '../ui/CatArt.tsx'
import { Person } from '../ui/Person.tsx'
import { iso, LOTS, type PersonId } from '../ui/view.ts'
import { At, Flat, Furniture, Ground, Hit, type Free } from '../ui/World.tsx'
import { IconPath } from '../ui/Icon.tsx'
import { CATS, GOODS, GUESTS, STATES, TOOLS, type Cat, type State } from './data.ts'
import { tuftArt } from './fur.ts'
import { catsOf, cellsOf, goodAt, goodsOf, happy, isCat, outOf, pairs, put, rankOf, shy, spots, stateOf, type Loop, type Seat, type Step } from './engine.ts'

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

/** 家具の上での、猫の足元のずれと高さ */
const ON: Partial<Record<FurnitureId, [number, number, number]>> = { box: [0, 1, 2], cushion: [0, 1, 3], tower: [0, 0, 31], plant: [8, 8, 0], books: [8, 8, 0], counter: [9, 9, 0], table1: [9, 9, 0], table2: [9, 9, 0] }
/** 奥で休む猫の場所 */
const BACK: [number, number][] = [[90, 62], [116, 86], [112, 62], [88, 38], [66, 74], [64, 50], [136, 100], [42, 62]]
const BOX: [number, number, number, number] = [-48, 95, 206, 176]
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
        p = [Math.min(Math.max(x + (next() - .5) * 62, 5), 165), Math.min(Math.max(y + (next() - .5) * 54, 117), 166)]
        if (laid.every(([u, v]) => Math.hypot(p[0] - u, p[1] - v) > 13)) break
      }
      const [a, b] = iso(...p)
      return { x: a, y: b, cat: t.cat, r: 2.5 + next() * 1.2, turn: next() * 360 }
    })
  })
}
/** ふた付きのごみ箱。集めた毛は、すぐ捨てる */
const BIN = iso(12, 178)
const Bin = () => <g transform={`translate(${BIN[0]} ${BIN[1]})`}><ellipse cy="1" rx="9" ry="4" fill="#26332f" opacity=".25" /><path d="M-7-14L-6 0Q0 3 6 0L7-14Z" fill="#7fa79a" /><ellipse cy="-14" rx="7.500" ry="3.500" fill="#245447" /><ellipse cy="-15.500" rx="7.500" ry="3.500" fill="#3f7565" /></g>
const Spark = ({ x, y }: { x: number; y: number }) => <path className="spark" d="M0-6Q1-1 6 0Q1 1 0 6Q-1 1-6 0Q-1-1 0-6Z" transform={`translate(${x} ${y})`} fill="#fff" />

export function LoopWorld({ s, free, ready, held, setHeld, onPut, onShow, step, playing, beat, sweeping, swept, setSwept }: { beat: number; sweeping: boolean; swept: ReadonlySet<number>; setSwept: (f: (s: ReadonlySet<number>) => ReadonlySet<number>) => void; s: Loop; free: Free; ready: boolean; held: Held; setHeld: (h: Held) => void; onPut: (what: FurnitureId, cell: number | null) => void; onShow: (cat: Cat) => void; step: Step | null; playing: boolean }) {
  const svg = useRef<SVGSVGElement>(null)
  const camera = useRef<SVGGElement>(null)
  const drag = useRef<{ what: Cat | FurnitureId; x: number; y: number; moved: boolean } | null>(null)
  const swallow = useRef(false)
  const [ghost, setGhost] = useState<[number, number] | null>(null)
  const [cx, cy, w, h] = BOX
  const zoom = Math.min(Math.max(Math.min((free.right - free.left) / w, (free.bottom - free.top) / h), 0.6), 3.4)
  const tx = (free.left + free.right) / 2 - cx * zoom, ty = (free.top + free.bottom) / 2 - cy * zoom
  const edit = s.phase === 'morning' && !playing

  const at = (e: PointerEvent): [number, number] => { const m = camera.current!.getScreenCTM()!.inverse(); const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [p.x, p.y] }
  const cellFrom = ([a, b]: [number, number]): number | null => {
    const x = b + a / 1.732, y = b - a / 1.732
    const col = Math.round((x - 15) / 28), row = y < 140.5 ? 0 : 1
    return col >= 0 && col < 6 && y > 108 && y < 176 ? col + row * 6 : null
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
  const withWhom = (c: Cat) => s.today.guests.find((g) => (edit ? who[g.id] === c : past.some((x) => x.kind === 'come' && x.cat === c && x.guest === g.id)))
  /** カフェでの居場所と、重なりの順。施設にいれば null */
  const place = (c: Cat): { p: [number, number, number]; depth: number } | null => {
    if (!open || !s.cats[c]) return null
    const g = withWhom(c)
    if (g) { const [x, y] = cellAt(g.cell); return { p: [x + 13, y + 9, 0], depth: x + y + 8 } }
    const cell = seats[c]
    if (cell === undefined) return null
    const [x, y, z] = spotOf(s, cell), [a, b] = cellAt(cell)
    return { p: [x, y, z], depth: a + b + (x >= a + 8 ? 6 : 2) }
  }
  const moodArt = (c: Cat, on: boolean): 'normal' | 'relaxed' | 'asleep' | 'wary' => {
    if (now && 'cat' in now && now.cat === c) return stateOf(s, c) === 'sleep' && now.kind === 'come' ? 'asleep' : 'normal'
    if (!open) return 'asleep'
    return on && shy(s, c) ? 'wary' : stateOf(s, c) === 'sleep' ? 'asleep' : !on || stateOf(s, c) === 'calm' ? 'relaxed' : 'normal'
  }
  // カフェと施設の間を、歩いて移る
  const steps = useRef(new Map<Cat, { el: Element; to: string }>())
  useLayoutEffect(() => {
    for (const el of svg.current!.querySelectorAll<SVGGElement>('.actor[data-what]')) {
      const c = el.dataset.what as Cat, was = steps.current.get(c), to = el.style.transform
      if (was && was.el !== el && was.to !== to && !matchMedia('(prefers-reduced-motion: reduce)').matches) el.animate([{ transform: was.to }, { transform: to }], { duration: 800, easing: 'ease-in-out' })
      steps.current.set(c, { el, to })
    }
  })
  const figure = (c: Cat, x: number, y: number, z: number, on: boolean) => {
    const [a, b] = iso(x, y, z)
    const acts = !!now && 'cat' in now && now.cat === c
    const label = `${CATS[c].name}。${STATES[stateOf(s, c)].cat}。${on ? 'カフェにいる' : '保護施設にいる'}`
    return (
      <g key={c} className="actor" data-what={c} style={{ transform: `translate(${a.toFixed(1)}px, ${b.toFixed(1)}px)`, opacity: ghost && held === c ? .35 : 1 }} pointerEvents={held && edit ? 'none' : undefined}>
        <Hit label={label} selected={held === c} onSelect={() => { if (edit) onShow(c) }}>
          <rect x="-15" y="-34" width="30" height="38" fill="transparent" />
          <g key={acts ? beat : ''} className={acts ? 'leap' : ''} pointerEvents="none"><g transform="scale(.27) translate(-120 -162)"><CatFigure cat={c} mood={moodArt(c, on)} /></g></g>
        </Hit>
      </g>
    )
  }
  const laid = goodsOf(s).filter((f) => s.goods[f] !== null)
  const items = [
    ...laid.map((f) => {
      const [x, y] = cellAt(s.goods[f]!)
      return { depth: x + y, node: <g key={f} data-what={f} pointerEvents={held && edit ? 'none' : undefined} opacity={ghost && held === f ? .35 : 1}>{edit ? <Hit label={GOODS[f].name} selected={held === f} onSelect={() => setHeld(f)}><Furniture id={f} x={x} y={y} opened /></Hit> : <Furniture id={f} x={x} y={y} opened />}</g> }
    }),
    ...(s.goods.box != null ? [{ depth: cellAt(s.goods.box)[0] + cellAt(s.goods.box)[1] + 2.5, node: <g key="boxfront" pointerEvents="none"><At x={cellAt(s.goods.box)[0]} y={cellAt(s.goods.box)[1]}><Art name="boxfront" /></At></g> }] : []),
    ...catsOf(s).flatMap((c) => { const at = place(c); return at ? [{ depth: at.depth, node: figure(c, ...at.p, true) }] : [] }),
    // 閉店したら、客は帰る
    ...(sweeping || cleaned ? [] : s.today.guests).map((g) => {
      const [x, y] = cellAt(g.cell), looks = GUESTS[g.id].looks
      const glad = !!now && now.kind === 'smile' && now.guest === g.id
      return { depth: x + y, node: <g key={g.id} pointerEvents="none">{looks.map((k, i) => <At key={k} x={x - (looks.length > 1 ? 6 - i * 13 : 0)} y={y + (looks.length > 1 ? 4 - i * 6 : 0)}><g key={glad ? beat : ''} className={glad ? 'glad' : ''}><g transform="scale(.7)"><Person who={k as PersonId} talk={glad} /></g></g></At>)}</g> }
    }),
  ].sort((a, b) => a.depth - b.depth)

  const lockedFrom = cellsOf(s)
  const cells = edit && held && !isCat(held) ? Array.from({ length: CELLS }, (_, i) => i).filter((i) => s.goods[held] === i || put(s, held, i)) : []
  const press = (i: number) => { if (s.goods[held as FurnitureId] !== i) onPut(held as FurnitureId, i); setHeld(null) }
  // 吹き出しが隣と重なる時は、片方を上げる
  const bubbles: Record<string, [number, number]> = {}
  for (const { id, at: [a, b] } of s.today.guests.map((g) => ({ id: g.id, at: iso(...cellAt(g.cell), 53) })).sort((p, q) => q.at[1] - p.at[1])) {
    let y = b
    while (Object.values(bubbles).some(([u, v]) => Math.abs(u - a) < 60 && Math.abs(v - y) < 18)) y -= 6
    bubbles[id] = [a, y]
  }
  const back = catsOf(s).filter((c) => !place(c))
  return (
    <svg ref={svg} className={`world day${ready ? ' ready' : ''}${ghost ? ' moving' : ''}`} role="group" aria-label="保護猫カフェ" onClick={() => setHeld(null)}
      onClickCapture={(e: MouseEvent) => { if (swallow.current) { e.stopPropagation(); swallow.current = false } }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}>
      <g ref={camera} className="camera" style={{ transform: `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${zoom.toFixed(3)})` }}>
        <g pointerEvents="none">
          <Ground />
          {(['saeki', 'miura', 'noda'] as const).map((a) => <At key={a} x={LOTS[a].x} y={LOTS[a].y}><Art name={`${a}-lit`} /></At>)}
          <Art name="home" />
          {s.homes.slice(-5).map((m, i) => <At key={m.cat} x={34 + i * 15} y={1.6} z={53.5}><g transform="scale(.125)"><circle r="46" fill="#fff" /><Head cat={m.cat} x={0} y={0} /></g></At>)}
          <Art name="shelf" />
        </g>
        {back.map((c, i) => ({ c, p: BACK[i % BACK.length] })).sort((a, b) => a.p[0] + a.p[1] - b.p[0] - b.p[1]).map(({ c, p }) => figure(c, p[0], p[1], 0, false))}
        <g pointerEvents="none"><Art name="shopfloor" /><Art name="lowwall" /></g>
        {Array.from({ length: CELLS }, (_, i) => { const [x, y] = cellAt(i); return lockedFrom.includes(i) ? edit && <Flat key={i} x={x - 12.5} y={y - 12.5} w={25} h={25} fill="#fff" o={ghost && held && isCat(held) ? .7 : .16} /> : <Flat key={i} x={x - 14} y={y - 13.5} w={28} h={27} fill="#40362a" o={.42} /> })}
        {cells.map((i) => { const [x, y] = cellAt(i); return <Hit key={i} label={`${i < 6 ? '奥' : '手前'}の、左から${(i % 6) + 1}番目に置く`} selected={false} onSelect={() => press(i)}><g className="cell"><Flat x={x - 12.5} y={y - 12.5} w={25} h={25} fill="#fff" o={.8} /></g></Hit> })}
        {s.clean > 0 && <g pointerEvents="none" className="gloss">{[24, 78, 132].map((x) => <Flat key={x} x={x} y={114} w={9} h={54} fill="#fff" o={.035 * rankOf(s.clean)} />)}</g>}
        {(sweeping || cleaned) && <g pointerEvents="none"><Bin /></g>}
        {sweeping && <g pointerEvents="none" className="dust">
          {dust.map((f, i) => <g key={i} className={swept.has(i) ? 'gone' : ''} style={{ transform: swept.has(i) ? `translate(${BIN[0]}px, ${BIN[1] - 14}px) scale(.3)` : `translate(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px)` }}><image href={tuftArt(f.cat, i % 4)} x="-12" y="-12" width="24" height="24" transform={`rotate(${f.turn.toFixed(0)}) scale(${(f.r / 5).toFixed(2)})`} /></g>)}
          {robot && <g transform={`translate(${bot[0]} ${bot[1]})`}><ellipse cy="2" rx="13" ry="7.500" fill="#26332f" opacity=".3" /><ellipse rx="12" ry="7" fill="#dfe6e2" /><ellipse cy="-3" rx="12" ry="7" fill="#fff" stroke="#788a82" strokeWidth=".8" /><circle cy="-4" r="2" fill="#245447" /></g>}
        </g>}
        {/* 物が多い店では、陰の床が見えるように透かす */}
        <g className={sweeping && laid.length > 4 ? 'see' : ''}>{items.map((x) => x.node)}</g>
        {sweeping && brush && <circle className="brush" pointerEvents="none" cx={brush[0]} cy={brush[1]} r={reach} />}
        {cleaned && <g pointerEvents="none">{[[22, 150], [60, 122], [88, 160], [126, 138], [150, 156]].map(([x, y]) => <Spark key={x} x={iso(x, y)[0]} y={iso(x, y)[1]} />)}</g>}
        {(edit || playing) && <g pointerEvents="none" opacity={ghost ? .55 : 1}>
          {edit && catsOf(s).map((c) => {
            const at = place(c), rest = shy(s, c)
            if (!at) return null
            const [a, b] = iso(...at.p)
            // 札が重ならないように、猫が増えたら絵だけにする。言葉は下の一覧にある
            const text = rest ? '猫が多い' : s.treated === c ? 'だれとでも' : outOf(s).length > 2 ? '' : STATES[stateOf(s, c)].cat, wide = text.length * 7.200 + (rest ? 8 : 17)
            return <g key={c} className="actor tag" style={{ transform: `translate(${a.toFixed(1)}px, ${(b + 3).toFixed(1)}px)` }}>
              {!text ? <><circle r="7.500" fill="#fff" /><Glyph kind={stateOf(s, c)} /></> : <><rect x={-wide / 2} y="-6" width={wide} height="12" rx="6" fill="#fff" />{!rest && <g transform={`translate(${-wide / 2 + 6.500} 0) scale(.8)`}><Glyph kind={stateOf(s, c)} /></g>}<text className="tiny" x={rest ? 0 : 5} y="2.600">{text}</text></>}</g>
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
        {ghost && held && <g pointerEvents="none" transform={`translate(${ghost[0]} ${ghost[1] + 8})`} opacity=".9">{isCat(held) ? <g transform="scale(.3) translate(-120 -162)"><CatFigure cat={held} mood="wary" /></g> : <Art name={held === 'box' ? 'boxback' : held} />}</g>}
      </g>
    </svg>
  )
}
