import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { APPLICANT_IDS, APPLICANTS } from '../data/applicants.ts'
import { CATS } from '../data/cats.ts'
import { arrived, cellAt, CELLS, FURNITURE, type FurnitureId } from '../data/furniture.ts'
import { GOODS, GOODS_IDS, ROOMS_OF, SPOT_IDS, type GoodsId, type SpotId } from '../data/rooms.ts'
import { MOOD_LABELS } from '../data/reactions.ts'
import { MUTTERS } from '../data/texts.ts'
import type { ApplicantId } from '../data/types.ts'
import type { GameState } from '../game/state.ts'
import { Art, preloadArt } from './Art.tsx'
import { CatFigure, Head, type Look } from './CatArt.tsx'
import { IconPath } from './Icon.tsx'
import { Person } from './Person.tsx'
import { HOUSE, houseStatus, iso, LOTS, shopStage, SPOT_AT, type PlacedCat, type PlacedNew, type Spot, type View } from './view.ts'

type P3 = [number, number, number]
const d = (points: P3[]) => points.map(([x, y, z]) => iso(x, y, z).map((n) => n.toFixed(1)).join(' ')).join(' ')
const Poly = ({ p, fill, o }: { p: P3[]; fill: string; o?: number }) => <polygon points={d(p)} fill={fill} opacity={o} />
/** 床。z の高さに置く */
export const Flat = ({ x, y, w, h, z = 0, fill, o }: { x: number; y: number; w: number; h: number; z?: number; fill: string; o?: number }) => <Poly p={[[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]]} fill={fill} o={o} />
export const At = ({ x, y, z = 0, children }: { x: number; y: number; z?: number; children: ReactNode }) => { const [a, b] = iso(x, y, z); return <g transform={`translate(${a.toFixed(1)} ${b.toFixed(1)})`}>{children}</g> }

export function Hit({ label, onSelect, selected, children }: { label: string; onSelect?: () => void; selected: boolean; children: ReactNode }) {
  if (!onSelect) return <g>{children}</g>
  const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect() } }
  return <g className="hit" role="button" tabIndex={0} aria-label={label} aria-pressed={selected} onClick={(e) => { e.stopPropagation(); onSelect() }} onKeyDown={key}>{children}</g>
}

/** 町。遠くは粗い絵、近くは細かい絵を重ねる */
export const Ground = () => <><rect x="-3000" y="-3000" width="6000" height="6000" fill="#6fa44e" /><Art name="far" /><Art name="ground" /></>

function House({ id, open, s }: { id: ApplicantId; open: boolean; s: GameState }) {
  const { x, y, base } = LOTS[id]
  const { trial } = houseStatus(s, id)
  const lit = trial !== null || s.rescue === id
  const [wx, wy] = iso(x + 18, y + HOUSE + 1, base + 23)
  const cats: readonly Look[] = open ? [] : s.rescue === id ? ['kiji'] : trial?.cats ?? []
  return (
    <>
      {/* 触れる範囲：床から壁と屋根まで */}
      <Poly p={[[x, y + HOUSE, 0], [x + HOUSE, y + HOUSE, 0], [x + HOUSE, y, 0], [x + HOUSE, y, base + 50], [x, y, base + 50], [x, y + HOUSE, base + 40]]} fill="transparent" />
      <At x={x} y={y}><Art name={`${id}-${open ? 'open' : lit ? 'lit' : 'dark'}`} /></At>
      {cats.map((k, i) => { const off = i - (cats.length - 1) / 2; return <g key={k} transform={`translate(${wx + off * 11} ${wy + off * 6}) scale(${cats.length > 1 ? 0.15 : 0.19})`}><Head cat={k} x={0} y={0} /></g> })}
    </>
  )
}

function CatActor({ c, name, selected, onSelect }: { c: PlacedCat; name: string; selected: boolean; onSelect?: () => void }) {
  const [x, y] = iso(...c.at)
  return (
    <g className="actor" style={{ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` }}>
      <Hit label={`${name}。${MOOD_LABELS[c.mood]}`} onSelect={onSelect} selected={selected}>
        <g className={c.roam ? `roam roam-${c.cat}${selected ? ' stay' : ''}` : ''}>
          {onSelect && <rect x="-28" y="-50" width="56" height="62" fill="transparent" />}
          <g transform={`scale(${c.size}) translate(-120 -162)`}>
            {c.prop === 'blanket' && <g transform={`translate(120 160) scale(${(1 / c.size).toFixed(2)})`}><Art name="blanket" /></g>}
            <CatFigure key={c.stamp} cat={c.cat} mood={c.mood} gesture={c.gesture} />
            {c.prop === 'cord' && <path className="cord" d="M206 66C224 88 196 106 204 126S180 154 160 148" fill="none" stroke="#b8453a" strokeWidth="5" strokeLinecap="round" />}
          </g>
        </g>
      </Hit>
    </g>
  )
}

const W = 170
const SPLIT = 112

/** 自分の家。手前の壁と屋根は描かない。家族になった猫の写真を、壁に飾る */
function HomeBack({ s }: { s: GameState }) {
  const kept = s.trials.filter((t) => t.status === 'formal').flatMap((t) => t.cats)
  return <><Art name="home" />{kept.slice(0, 3).map((c, i) => <At key={c} x={43 + i * 18} y={1.6} z={53.5}><g transform="scale(.125)"><Head cat={c} x={0} y={0} /></g></At>)}</>
}

/** 店の床と、境の低い壁 */
function Shop({ opened, stage }: { opened: boolean; stage: number }) {
  return <><Flat x={0} y={SPLIT} w={W} h={W - SPLIT} fill="transparent" />{(opened || stage > 0) && <Art name="shopfloor" />}<Art name="lowwall" /><At x={W + 13} y={W + 15}><Art name={opened ? 'signopen' : 'sign'} />{opened && <g transform="translate(.6 -12.5) scale(.15)"><Head cat="mugi" x={0} y={0} /></g>}</At></>
}

const TALL: FurnitureId[] = ['tower', 'books', 'plant']
/** 店に置く物。マスの中心が (0, 0)。開店すると、机にカップが並ぶ */
export function Furniture({ id, x, y, opened }: { id: FurnitureId; x: number; y: number; opened: boolean }) {
  const cups: P3[] = !opened ? [] : id === 'counter' ? [[-3, 6, 21], [7, 4, 21]] : id === 'table1' || id === 'table2' ? [[-3, 4, 17], [5, -4, 17]] : []
  return <><Flat x={x - 13} y={y - 13} w={26} h={26} fill="transparent" /><At x={x} y={y}><rect x="-15" y={TALL.includes(id) ? -38 : -16} width="30" height={TALL.includes(id) ? 38 : 16} fill="transparent" /><Art name={id === 'box' ? 'boxback' : id} /></At>{cups.map((c) => <At key={c.join()} x={x + c[0]} y={y + c[1]} z={c[2]}><Art name="cup" /></At>)}</>
}

export interface Free { left: number; top: number; right: number; bottom: number }

export function World({ held = null, onPut, s, view, free, ready, selected = null, onSelect, onPlace }: { held?: GoodsId | null; onPut?: (goods: GoodsId, spot: SpotId) => void; onPlace?: (item: FurnitureId, cell: number) => void; s: GameState; view: View; free: Free; ready: boolean; selected?: Spot | null; onSelect?: (spot: Spot | null) => void }) {
  const [cx, cy, w, h] = view.box
  // 家では、指で動かしたり広げたりして街を見て回れる
  const [look, setLook] = useState({ x: 0, y: 0, k: 1 })
  const [dragging, setDragging] = useState(false)
  const fingers = useRef(new Map<number, [number, number]>())
  const moved = useRef(false)
  const roaming = onSelect && !selected
  useEffect(() => { setLook({ x: 0, y: 0, k: 1 }); fingers.current.clear(); setDragging(false) }, [roaming])
  const fit = Math.min(Math.max(Math.min((free.right - free.left) / w, (free.bottom - free.top) / h), 0.55), 3.4)
  const zoom = fit * look.k
  const tx = (free.left + free.right) / 2 - (cx + look.x) * zoom
  const ty = (free.top + free.bottom) / 2 - (cy + look.y) * zoom
  const clamp = (n: number, m: number) => Math.min(m, Math.max(-m, n))
  const shift = (dx: number, dy: number, k = 1) => setLook((l) => {
    const next = Math.min(2.6, Math.max(0.8, l.k * k))
    return { x: clamp(l.x - dx / (fit * next), 260), y: clamp(l.y - dy / (fit * next), 260), k: next }
  })
  const down = (e: PointerEvent) => { if (fingers.current.size === 0) moved.current = false; fingers.current.set(e.pointerId, [e.clientX, e.clientY]) }
  const up = (e: PointerEvent) => { fingers.current.delete(e.pointerId); if (fingers.current.size === 0) setDragging(false) }
  const move = (e: PointerEvent) => {
    const before = fingers.current.get(e.pointerId)
    if (!before) return
    const [dx, dy] = [e.clientX - before[0], e.clientY - before[1]]
    if (!moved.current && Math.hypot(dx, dy) < 8) return
    if (!moved.current) { moved.current = true; setDragging(true) }
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1]
    fingers.current.set(e.pointerId, [e.clientX, e.clientY])
    if (!other) return shift(dx, dy)
    const span = (p: [number, number]) => Math.max(20, Math.hypot(p[0] - other[0], p[1] - other[1]))
    shift(dx / 2, dy / 2, span([e.clientX, e.clientY]) / span(before))
  }
  // 場面が変わった時に絵が遅れて出ないよう、先に読んでおく
  useEffect(() => { const t = setTimeout(preloadArt, 1200); return () => clearTimeout(t) }, [])
  const glow = useId()
  const is = (spot: Spot) => selected?.kind === spot.kind && ('id' in spot ? 'id' in selected && selected.id === spot.id : true)
  const decor = selected?.kind === 'decor' ? selected : null
  const touch = (f: FurnitureId) => {
    if (!decor || !onSelect) return
    if (decor.held && decor.held !== f) onPlace?.(decor.held, s.decor[f])
    else onSelect({ ...decor, held: decor.held === f ? null : f })
  }
  const pick = (spot: Spot) => (onSelect && !decor ? () => onSelect(is(spot) ? null : spot) : undefined)
  const inHome = view.cats.filter((c) => c.at[0] > -20 && c.at[0] < W && c.at[1] > -20 && c.at[1] < W)
  const away = view.cats.filter((c) => !inHome.includes(c))
  const actor = (c: PlacedCat) => <CatActor key={c.cat} c={c} name={CATS[c.cat].name} selected={is({ kind: 'cat', id: c.cat })} onSelect={pick({ kind: 'cat', id: c.cat })} />
  /** 屋根を外した家の中。物と猫を、奥から順に描く */
  const indoors = (far: boolean) => {
    const cats = away.filter((c) => behind([c.at[0], c.at[1]]) === far).map((c) => ({ key: c.cat as string, depth: c.at[0] + c.at[1], node: actor(c) }))
    if (!view.open) return cats.map((c) => c.node)
    const { x, y, base } = LOTS[view.open]
    if (behind([x, y]) !== far) return cats.map((c) => c.node)
    const things = GOODS_IDS.flatMap((g) => { const at = view.goods[g]; if (!at) return []; const [a, b] = SPOT_AT[at]; return [{ key: g as string, depth: x + a + y + b - .5, node: <g key={g} pointerEvents="none"><At x={x + a} y={y + b} z={base}><Art name={`g-${g}`} /></At></g> }] })
    const cells = view.placing && held ? SPOT_IDS.map((q) => { const [a, b] = SPOT_AT[q]; return <Hit key={q} label={`${ROOMS_OF[view.open!].spots[q].name}に、${GOODS[held].name}を置く`} selected={false} onSelect={() => onPut?.(held, q)}><g className="cell"><Flat x={x + a - 8.5} y={y + b - 8.5} w={17} h={17} z={base + .5} fill="#fff" /></g></Hit> }) : []
    return [...cells, ...[...things, ...cats].sort((a, b) => a.depth - b.depth).map((q) => q.node)]
  }
  const inYard = (at: [number, number]) => at[0] > -20 && at[0] < W && at[1] > -20 && at[1] < W
  /** 自分の家より奥か。奥の人と猫は、家の壁より先に描く */
  const behind = (at: [number, number]) => !inYard(at) && (at[0] <= -20 || at[1] <= -20)
  const people = (where: 'behind' | 'inside' | 'front') => view.people.filter((p) => (behind(p.at) ? 'behind' : inYard(p.at) ? 'inside' : 'front') === where).map((p) => <At key={p.who} x={p.at[0]} y={p.at[1]}><Person who={p.who} talk={p.talk} /></At>)
  const strays = (far: boolean) => view.strays.filter((c) => behind(c.at) === far).map((c) => <At key={c.at.join()} x={c.at[0]} y={c.at[1]}><g pointerEvents="none" transform="scale(.24) translate(-120 -162)"><CatFigure cat={c.cat} mood={c.mood} /></g></At>)
  const low = inHome.filter((c) => c.prop === 'under')
  const shelf = inHome.filter((c) => c.at[2] > 0 && c.at[1] < SPLIT)
  const floor = inHome.filter((c) => (c.at[2] === 0 || c.at[1] >= SPLIT) && c.prop !== 'under').sort((a, b) => a.at[0] + a.at[1] - b.at[0] - b.at[1])
  // 店の物、客、猫を、奥から順に描く
  const shopOpen = s.scene?.type === 'ending' || s.scene?.type === 'preview' || (view.cafe && view.people.length > 0)
  const newcomer = (c: PlacedNew) => <At key={c.cat} x={c.at[0]} y={c.at[1]} z={c.at[2]}><g pointerEvents="none" transform={`scale(${c.size}) translate(-120 -162)`}><CatFigure cat={c.cat} mood={c.mood} /></g></At>
  const roomed = (from: number, to: number) => view.newcomers.filter((c) => c.at[1] < SPLIT && c.at[0] >= from && c.at[0] < to).map(newcomer)
  const goods = [
    ...arrived(s.day).map((f) => {
      const [x, y] = cellAt(s.decor[f])
      const art = <Furniture id={f} x={x} y={y} opened={s.opened === true && (!s.later || view.cafe)} />
      return { depth: x + y, node: decor
        ? <Hit key={f} label={FURNITURE[f].name} selected={decor.held === f} onSelect={() => touch(f)}>{art}</Hit>
        : <g key={f} pointerEvents="none">{art}</g> }
    }),
    { depth: cellAt(s.decor.box)[0] + cellAt(s.decor.box)[1] + 2, node: <g key="boxfront" pointerEvents="none"><At x={cellAt(s.decor.box)[0]} y={cellAt(s.decor.box)[1]}><Art name="boxfront" /></At></g> },
    ...floor.filter((c) => c.at[1] >= SPLIT).map((c) => ({ depth: c.at[0] + c.at[1], node: decor ? <g key={c.cat} pointerEvents="none">{actor(c)}</g> : actor(c) })),
    ...view.newcomers.filter((c) => c.at[1] >= SPLIT).map((c) => ({ depth: c.at[0] + c.at[1], node: newcomer(c) })),
    ...(shopOpen ? view.people.map((p) => ({ depth: p.at[0] + p.at[1], node: <At key={p.who} x={p.at[0]} y={p.at[1]}><Person who={p.who} talk={p.talk} /></At> })) : []),
  ].sort((a, b) => a.depth - b.depth)
  const kiji = view.kiji && <At x={view.kiji.at[0]} y={view.kiji.at[1]} z={view.kiji.at[2]}><g pointerEvents="none" transform={`scale(${view.kiji.size}) translate(-120 -162)`}><CatFigure cat="kiji" mood={view.kiji.mood} /></g></At>
  const kijiBehind = view.kiji !== null && behind([view.kiji.at[0], view.kiji.at[1]])
  const kijiAway = view.kiji !== null && (view.kiji.at[0] > W || view.kiji.at[1] < 0)
  const house = (id: ApplicantId) => {
    const met = s.interviews[id].status !== 'none'
    const { text, trial } = houseStatus(s, id)
    return (
      <Hit key={id} label={`${APPLICANTS[id].name}の家。${text}${trial ? trial.cats.map((c) => CATS[c].name).join('と') : ''}`} selected={is({ kind: 'house', id })} onSelect={met ? pick({ kind: 'house', id }) : undefined}>
        <House id={id} open={view.open === id} s={s} />
      </Hit>
    )
  }
  const lights = [...APPLICANT_IDS.filter((a) => houseStatus(s, a).trial).map((a) => iso(LOTS[a].x + 18, LOTS[a].y + HOUSE, LOTS[a].base + 20)), iso(90, 60, 24)]
  const lit = view.cats.at(-1)
  return (
    <svg className={`world ${view.time}${ready ? ' ready' : ''}${dragging ? ' dragging' : ''}`} role="group" aria-label="自分の家と、まわりの街" onClick={onSelect && !decor ? () => onSelect(null) : undefined}
      onClickCapture={(e) => { if (moved.current) { e.stopPropagation(); moved.current = false } }}
      {...(roaming ? { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up, onPointerLeave: up, onWheel: (e) => shift(0, 0, e.deltaY < 0 ? 1.12 : 0.89) } : {})}>
      <defs><radialGradient id={glow}><stop offset="0" stopColor="#ffd98a" stopOpacity=".75" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient></defs>
      <g className="camera" style={{ transform: `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) scale(${zoom.toFixed(3)})` }}>
        <Ground />
        {house('saeki')}{house('miura')}
        {view.strays.length === 0 && <g className="walker"><Person who="neighbor" talk={false} /></g>}
        {house('noda')}
        {strays(true)}{indoors(true)}{kijiAway && kijiBehind && kiji}{people('behind')}
        <HomeBack s={s} />
        {low.map(actor)}<Art name="shelf" />{shelf.map(actor)}
        {view.carrier && <At x={90} y={100}><Art name="carrier" /></At>}
        {floor.filter((c) => c.at[1] < SPLIT).map(actor)}
        {view.rooms ? <>{roomed(0, 66)}<At x={66} y={0}><Art name="partition" /></At>{roomed(66, 116)}<At x={116} y={0}><Art name="partition" /></At>{roomed(116, W)}</> : roomed(0, W)}
        {kiji && !kijiAway && kiji}{!shopOpen && people('inside')}
        <At x={140} y={96}><Art name="bowl" /></At>
        <Hit label="猫の部屋の予定地" selected={is({ kind: 'shop' })} onSelect={pick({ kind: 'shop' })}><Shop opened={view.cafe} stage={shopStage(s.day)} /></Hit>
        {goods.map((g) => g.node)}
        {decor?.held && Array.from({ length: CELLS }, (_, i) => {
          const [x, y] = cellAt(i)
          const there = arrived(s.day).find((f) => s.decor[f] === i)
          return there ? null : <Hit key={i} label={`${i < 6 ? '奥' : '手前'}の、左から${(i % 6) + 1}番目に置く`} selected={false} onSelect={() => onPlace?.(decor.held!, i)}><g className="cell"><Flat x={x - 12} y={y - 12} w={24} h={24} fill="#fff" /></g></Hit>
        })}
        {house('mizuno')}{house('kataoka')}
        {strays(false)}
        {indoors(false)}{kijiAway && !kijiBehind && kiji}{people('front')}
        <rect className="tint" x="-3000" y="-3000" width="6000" height="6000" />
        {view.time === 'night' && <g className="lights">{lights.map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx={i === lights.length - 1 ? 120 : 34} ry={i === lights.length - 1 ? 74 : 26} fill={`url(#${glow})`} />)}{!view.labels && lit && <At x={lit.at[0]} y={lit.at[1]} z={lit.at[2] + 18}><ellipse rx="56" ry="42" fill={`url(#${glow})`} /></At>}</g>}
        <g className={view.labels && zoom > 0.8 ? 'labels' : 'labels off'} aria-hidden="true">
          {APPLICANT_IDS.filter((a) => s.interviews[a].status !== 'none').map((a) => {
            const [x, y] = iso(LOTS[a].x + HOUSE, LOTS[a].y + HOUSE)
            const { text } = houseStatus(s, a)
            return <g key={a} transform={`translate(${x} ${y + 17})`}><text>{APPLICANTS[a].name}</text>{text && <text className="state" y="16">{text}</text>}</g>
          })}
          <g transform={`translate(${iso(W + 5, W + 5).join(' ')})`}><text className="state" y="16">{view.cafe ? '保護猫カフェ' : s.opened || s.later ? '保護施設' : '猫の部屋の予定地'}</text></g>
        </g>
        {view.labels && APPLICANT_IDS.filter((a) => s.interviews[a].status === 'held').map((a) => <Mark key={a} icon="phone" at={iso(LOTS[a].x + 28, LOTS[a].y + 28, LOTS[a].base + 66)} zoom={zoom} />)}
        {view.says.map((b, i) => <Say key={`${i}${b.text ?? b.cat}`} {...b} zoom={zoom} />)}
        {view.labels && view.time === 'day' && inHome.map((c) => { const [x, y] = iso(...c.at); return <g key={c.cat} className="actor" style={{ transform: `translate(${x}px, ${y}px)` }}><g className={c.roam ? `roam-${c.cat}` : ''}><g className={`mutter mutter-${c.cat}`}><Say text={MUTTERS.cats[c.cat]} at={[0, -46]} zoom={zoom} /></g></g></g> })}
        {view.mark && <Mark {...view.mark} zoom={zoom} />}
      </g>
      {view.dream && <rect className="dream" width="100%" height="100%" />}
    </svg>
  )
}

function Mark({ icon, at: [x, y], zoom }: { icon: NonNullable<View['mark']>['icon']; at: [number, number]; zoom: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${(1.15 / zoom).toFixed(3)})`} aria-hidden="true">
      <g className="mark"><path d="M-19-46H19A8 8 0 0 1 27-38V-14A8 8 0 0 1 19-6H7L0 3L-7-6H-19A8 8 0 0 1-27-14V-38A8 8 0 0 1-19-46Z" fill="#fff" stroke="#26332f" strokeOpacity=".2" /><g transform="translate(-13 -39) scale(1.08)" color="#245447"><IconPath name={icon} /></g></g>
    </g>
  )
}

/** 言葉か、思い浮かべている猫の顔が入る吹き出し */
function Say({ text, cat, at: [x, y], zoom }: View['says'][number] & { zoom: number }) {
  const w = text ? text.length * 14 + 18 : 46
  const h = text ? 28 : 42
  return (
    <g transform={`translate(${x} ${y}) scale(${(1.05 / zoom).toFixed(3)})`} aria-hidden="true" pointerEvents="none">
      <g className="mark">
        <rect x={-w / 2} y={-h - 7} width={w} height={h} rx="11" fill="#fff" stroke="#26332f" strokeOpacity=".25" /><path d="M-6-8L0 1L6-8Z" fill="#fff" />
        {text ? <text className="say" y="-16">{text}</text> : cat && <g transform="translate(0 -25) scale(.42)"><Head cat={cat} x={0} y={0} /></g>}
      </g>
    </g>
  )
}
