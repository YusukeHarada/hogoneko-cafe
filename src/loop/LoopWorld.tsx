import { useRef, useState, type MouseEvent, type PointerEvent } from 'react'
import { cellAt, CELLS, type FurnitureId } from '../data/furniture.ts'
import { Art } from '../ui/Art.tsx'
import { CatFigure, Head } from '../ui/CatArt.tsx'
import { Person } from '../ui/Person.tsx'
import { iso, LOTS, type PersonId } from '../ui/view.ts'
import { At, Flat, Furniture, Ground, Hit, type Free } from '../ui/World.tsx'
import { CATS, GOODS, GUESTS, MOODS, SIGNALS, type Cat, type Signal } from './data.ts'
import { catAt, catsOf, cellsOf, givesAt, goodAt, goodsOf, isCat, links, moodOf, noticesOf, put, shy, type Loop, type Step } from './engine.ts'

export type Held = Cat | FurnitureId | null
const GLYPHS: Record<Signal, string> = {
  move: 'M-6 3L-1-5L1 1L6-4M6-4L2.500-4.300M6-4L5.500-.5',
  sound: 'M-2.500 4V-5L4-6.500V2.500M-2.500 4A1.900 1.900 0 1 1-2.510 3.900M4 2.500A1.900 1.900 0 1 1 3.990 2.400',
  warm: 'M-4.500 5C-7 2-2 0-4.500-5M0 5C-2.500 2 2.500 0 0-5M4.500 5C2 2 7 0 4.500-5',
  smell: 'M0-1.500C-3-7 3-7 0-1.500C6-4 6 2 0-1.500C4 4-1 6 0-1.500C-4 5-7 0 0-1.500C-7-1-5-6 0-1.500',
}
/** 伝わるものの印。形と色と名前で分ける */
export const SignalMark = ({ kind, r = 9 }: { kind: Signal; r?: number }) => <g className={`sig sig-${kind}`}><circle r={r} /><path d={GLYPHS[kind]} transform={`scale(${r / 10})`} /></g>
export const SignalIcon = ({ kind }: { kind: Signal }) => <span className="sigtag"><svg viewBox="-11 -11 22 22" aria-hidden="true"><SignalMark kind={kind} r={10} /></svg>{SIGNALS[kind]}</span>

/** 家具の上での、猫の足元のずれと高さ */
const ON: Partial<Record<FurnitureId, [number, number, number]>> = { box: [0, 1, 2], cushion: [0, 1, 3], tower: [0, 0, 31], plant: [8, 8, 0], books: [8, 8, 0], counter: [1, 1, 20], table1: [0, 1, 16], table2: [0, 1, 16] }
/** 奥で休む猫の場所 */
const BACK: [number, number][] = [[92, 92], [58, 92], [26, 84], [150, 64], [120, 66], [84, 60], [146, 98], [52, 60]]
const BOX: [number, number, number, number] = [-48, 98, 206, 168]
const spotOf = (s: Loop, cat: Cat, cell: number): [number, number, number] => { const [x, y] = cellAt(cell); const g = goodAt(s, cell); const o = g ? ON[g]! : [0, 2, 0]; void cat; return [x + o[0], y + o[1], o[2]] }

export function LoopWorld({ s, free, ready, held, setHeld, onPut, step, playing, tell }: { s: Loop; free: Free; ready: boolean; held: Held; setHeld: (h: Held) => void; onPut: (what: Cat | FurnitureId, cell: number | null) => void; step: Step | null; playing: boolean; tell: (cat: Cat) => void }) {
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
  const down = (e: PointerEvent) => {
    swallow.current = false
    const what = edit && (e.target as Element).closest<SVGElement>('[data-what]')?.dataset.what
    if (what) drag.current = { what: what as Cat, x: e.clientX, y: e.clientY, moved: false }
  }
  const move = (e: PointerEvent) => {
    const d = drag.current
    if (!d || (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 9)) return
    if (!d.moved) { d.moved = true; setHeld(d.what) }
    setGhost(at(e))
  }
  const up = (e: PointerEvent) => {
    const d = drag.current
    drag.current = null
    if (!d?.moved) return
    swallow.current = true
    setGhost(null)
    const p = at(e), cell = cellFrom(p)
    // 店の外で放すと、奥へ戻す
    if (cell !== null || p[1] < 70 || !isCat(d.what)) onPut(d.what, cell)
    else if (isCat(d.what)) onPut(d.what, null)
    setHeld(null)
  }
  const cancel = () => { drag.current = null; setGhost(null); setHeld(null) }

  const now = step && step.kind !== 'open' ? step : null
  const moodArt = (c: Cat, on: boolean): 'normal' | 'relaxed' | 'asleep' | 'wary' => {
    if (now?.kind === 'cat' && now.cat === c) return 'normal'
    if (s.phase === 'evening' && !playing) return s.result?.rests.includes(c) || !on ? 'asleep' : 'relaxed'
    return !on ? 'relaxed' : shy(s, c) ? 'wary' : moodOf(s, c) === 'sleepy' ? 'relaxed' : 'normal'
  }
  const figure = (c: Cat, x: number, y: number, z: number, on: boolean) => {
    const [a, b] = iso(x, y, z)
    const acts = now?.kind === 'cat' && now.cat === c
    const label = `${CATS[c].name}。${MOODS[moodOf(s, c)].name}。${on ? '店に出ている' : '奥で休んでいる'}`
    return (
      <g key={c} className="actor" data-what={c} style={{ transform: `translate(${a.toFixed(1)}px, ${b.toFixed(1)}px)`, opacity: ghost && held === c ? .35 : 1 }} pointerEvents={held && edit ? 'none' : undefined}>
        <Hit label={label} selected={held === c} onSelect={edit ? () => setHeld(c) : () => tell(c)}>
          <rect x="-15" y="-34" width="30" height="38" fill="transparent" />
          <g key={acts ? `${step!.chain}-${step!.n}` : ''} className={acts ? 'leap' : ''} pointerEvents="none"><g transform="scale(.27) translate(-120 -162)"><CatFigure cat={c} mood={moodArt(c, on)} /></g></g>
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
    ...catsOf(s).filter((c) => s.cats[c] !== null).map((c) => { const [x, y, z] = spotOf(s, c, s.cats[c]!); const [a, b] = cellAt(s.cats[c]!); return { depth: a + b + (x === a + 8 ? 6 : 2), node: figure(c, x, y, z, true) } }),
    ...s.today.guests.map((g) => {
      const [x, y] = cellAt(g.cell), looks = GUESTS[g.id].looks
      const glad = now?.kind === 'smile' && now.guest === g.id
      return { depth: x + y, node: <g key={g.id} pointerEvents="none">{looks.map((k, i) => <At key={k} x={x - (looks.length > 1 ? 6 - i * 13 : 0)} y={y + (looks.length > 1 ? 4 - i * 6 : 0)}><g key={glad ? `${step!.chain}-${step!.n}` : ''} className={glad ? 'glad' : ''}><g transform="scale(.7)"><Person who={k as PersonId} talk={glad} /></g></g></At>)}</g> }
    }),
  ].sort((a, b) => a.depth - b.depth)

  const head = (cell: number): [number, number] => {
    const c = catAt(s, cell)
    if (!c) return iso(...cellAt(cell), 47)
    const [x, y, z] = spotOf(s, c, cell)
    return iso(x, y, z + 37)
  }
  const heart = (cell: number): [number, number] => { const [a, b] = head(cell); return [a, b + 24] }
  const arc = (from: number, to: number) => { const [a, b] = heart(from), [c, d] = heart(to); const mx = (a + c) / 2 + (d - b) * .16, my = (b + d) / 2 - 13 - (c - a) * .1; return { d: `M${a} ${b}Q${mx} ${my} ${c} ${d}`, mid: [(a + c) / 4 + mx / 2, (b + d) / 4 + my / 2] as const } }
  const lines = edit ? links(s) : []
  const heldAt = held ? (isCat(held) ? s.cats[held] : s.goods[held]) ?? null : null
  // 線が多い時は、触れているものの線だけを濃く見せる
  const busy = lines.length > 7
  const lockedFrom = cellsOf(s)
  const mark = (cell: number, gives: Signal, wants: Signal[], key: string) => {
    const [a, b] = head(cell)
    return <g key={key} transform={`translate(${a} ${b})`}><SignalMark kind={gives} r={busy ? 6 : 7.5} />{(!busy || held) && wants.map((x, i) => <g key={x} transform={`translate(${(i - (wants.length - 1) / 2) * 9.5} 12)`} className="want"><SignalMark kind={x} r={4.6} /></g>)}</g>
  }
  const cells = edit && held ? Array.from({ length: CELLS }, (_, i) => i).filter((i) => (isCat(held) ? s.cats[held] : s.goods[held]) === i || put(s, held, i)) : []
  const press = (i: number) => {
    const mine = (isCat(held!) ? s.cats[held] : s.goods[held as FurnitureId]) === i
    // 同じマスにもう一度触れると、下の家具に持ち替える
    if (mine) setHeld(isCat(held!) ? goodAt(s, i) : null)
    else { onPut(held!, i); setHeld(null) }
  }
  const back = catsOf(s).filter((c) => s.cats[c] === null)
  const [sa, sb] = step ? head(step.cell) : [0, 0]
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
        {Array.from({ length: CELLS }, (_, i) => { const [x, y] = cellAt(i); return lockedFrom.includes(i) ? edit && <Flat key={i} x={x - 12.5} y={y - 12.5} w={25} h={25} fill="#fff" o={.16} /> : <Flat key={i} x={x - 14} y={y - 13.5} w={28} h={27} fill="#40362a" o={.42} /> })}
        {cells.map((i) => { const [x, y] = cellAt(i); return <Hit key={i} label={`${i < 6 ? '奥' : '手前'}の、左から${(i % 6) + 1}番目に置く`} selected={false} onSelect={() => press(i)}><g className="cell"><Flat x={x - 12.5} y={y - 12.5} w={25} h={25} fill="#fff" o={.8} /></g></Hit> })}
        {items.map((x) => x.node)}
        {edit && <g pointerEvents="none" className="wires" opacity={ghost ? .3 : 1}>
          {lines.map((l) => { const a = arc(l.from, l.to); return <g key={`${l.from}-${l.to}-${l.signal}`} className={`sig-${l.signal}${heldAt === l.from || heldAt === l.to ? '' : heldAt !== null ? ' faint' : busy ? ' thin' : ''}`}><path className="under" d={a.d} /><path className="wire" d={a.d} /><g transform={`translate(${heart(l.to).join(' ')})`}><circle className="tip" r="2.6" /></g></g> })}
          {s.today.guests.map((g) => mark(g.cell, GUESTS[g.id].gives, [GUESTS[g.id].likes], g.id))}
          {catsOf(s).filter((c) => s.cats[c] !== null).map((c) => (shy(s, c) ? <g key={c} transform={`translate(${head(s.cats[c]!).join(' ')})`}><rect x="-13" y="-7" width="26" height="13" rx="6.500" fill="#fff" /><text className="tiny" y="3">休む</text></g> : mark(s.cats[c]!, givesAt(s, c, s.cats[c]!), noticesOf(s, c), c)))}
        </g>}
        {step && playing && <g pointerEvents="none" key={`${step.chain}-${step.n}`}>
          {step.kind !== 'open' && (() => { const a = arc(step.from, step.cell); return <g className={`sig-${step.heard}`}><path className="under" d={a.d} /><path className="wire run" d={a.d} pathLength={1} /></g> })()}
          <g transform={`translate(${sa} ${sb})`}><g className="burst">
            {step.kind === 'smile' ? <><path d="M0 9C-14 0-12-10-5-10C-2-10 0-7 0-6C0-7 2-10 5-10C12-10 14 0 0 9Z" fill="#d9534f" stroke="#fff" strokeWidth="1.500" /><text className="plus" y="2">+{step.n}</text></> : <SignalMark kind={step.signal} r={10} />}
          </g></g>
        </g>}
        {ghost && held && <g pointerEvents="none" transform={`translate(${ghost[0]} ${ghost[1] + 8})`} opacity=".9">{isCat(held) ? <g transform="scale(.3) translate(-120 -162)"><CatFigure cat={held} mood="wary" /></g> : <Art name={held === 'box' ? 'boxback' : held} />}</g>}
      </g>
    </svg>
  )
}
