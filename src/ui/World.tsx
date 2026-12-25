import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { APPLICANT_IDS, APPLICANTS } from '../data/applicants.ts'
import { CATS } from '../data/cats.ts'
import { arrived, cellAt, CELLS, FURNITURE, type FurnitureId } from '../data/furniture.ts'
import { MOOD_LABELS } from '../data/reactions.ts'
import { MUTTERS } from '../data/texts.ts'
import type { ApplicantId } from '../data/types.ts'
import type { GameState } from '../game/state.ts'
import { CatFigure, Head, type Look } from './CatArt.tsx'
import { IconPath } from './Icon.tsx'
import { Person } from './Person.tsx'
import { HOUSE, houseStatus, iso, LOTS, shopStage, type PlacedCat, type PlacedNew, type Spot, type View } from './view.ts'

type P3 = [number, number, number]
const d = (points: P3[]) => points.map(([x, y, z]) => iso(x, y, z).map((n) => n.toFixed(1)).join(' ')).join(' ')
const Poly = ({ p, fill, o }: { p: P3[]; fill: string; o?: number }) => <polygon points={d(p)} fill={fill} opacity={o} />
/** 床。z の高さに置く */
const Flat = ({ x, y, w, h, z = 0, fill, o }: { x: number; y: number; w: number; h: number; z?: number; fill: string; o?: number }) => <Poly p={[[x, y, z], [x + w, y, z], [x + w, y + h, z], [x, y + h, z]]} fill={fill} o={o} />
/** 左奥の壁（x が一定）と、右奥の壁（y が一定）に付くもの */
const OnX = ({ x, y, w, z, h, fill }: { x: number; y: number; w: number; z: number; h: number; fill: string }) => <Poly p={[[x, y, z], [x, y + w, z], [x, y + w, z + h], [x, y, z + h]]} fill={fill} />
const OnY = ({ x, y, w, z, h, fill }: { x: number; y: number; w: number; z: number; h: number; fill: string }) => <Poly p={[[x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h]]} fill={fill} />
function Box({ x, y, z = 0, w, h, t, fill: [top, left, right] }: { x: number; y: number; z?: number; w: number; h: number; t: number; fill: [string, string, string] }) {
  return <><OnY x={x} y={y + h} w={w} z={z} h={t} fill={left} /><OnX x={x + w} y={y} w={h} z={z} h={t} fill={right} /><Flat x={x} y={y} w={w} h={h} z={z + t} fill={top} /></>
}
const At = ({ x, y, z = 0, children }: { x: number; y: number; z?: number; children: ReactNode }) => { const [a, b] = iso(x, y, z); return <g transform={`translate(${a.toFixed(1)} ${b.toFixed(1)})`}>{children}</g> }

const WOOD: [string, string, string] = ['#c08a5b', '#93603b', '#a4704a']
const PALE: [string, string, string] = ['#f1ddbb', '#cfae82', '#dcbf95']

function Hit({ label, onSelect, selected, children }: { label: string; onSelect?: () => void; selected: boolean; children: ReactNode }) {
  if (!onSelect) return <g>{children}</g>
  const key = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect() } }
  return <g className="hit" role="button" tabIndex={0} aria-label={label} aria-pressed={selected} onClick={(e) => { e.stopPropagation(); onSelect() }} onKeyDown={key}>{children}</g>
}

function Tree({ x, y, r = 13, tone = 0 }: { x: number; y: number; r?: number; tone?: number }) {
  const [dark, light] = [['#5b9069', '#79ab80'], ['#6d9a58', '#8db673'], ['#4f7f66', '#6b9a7d']][tone]
  return <At x={x} y={y}><ellipse rx={r} ry={r * 0.45} fill="#000" opacity=".12" /><path d={`M0 0V${-r}`} stroke="#7c5539" strokeWidth={r * 0.36} /><g className="sway"><circle cy={-r * 1.7} r={r} fill={dark} /><circle cx={-r * 0.3} cy={-r * 2} r={r * 0.62} fill={light} /></g></At>
}

const TREES: [number, number, number, number][] = [
  [-80, -92, 12, 0], [-92, -78, 9, 1], [-176, -60, 14, 2], [-60, -176, 13, 0], [-210, -30, 12, 1], [-30, -212, 14, 2], [-230, -230, 15, 0], [-90, -240, 12, 1], [-240, -90, 13, 0],
  [-180, 90, 15, 2], [-150, 120, 11, 1], [-90, 160, 14, 0], [-100, 230, 12, 2], [90, -180, 15, 0], [120, -150, 11, 1], [160, -90, 14, 2], [230, -100, 12, 0], [-20, 268, 13, 1], [30, 300, 14, 0], [268, -20, 13, 1], [300, 30, 14, 2],
  [250, 250, 15, 0], [276, 262, 11, 1], [262, 284, 13, 2], [96, 330, 12, 0], [330, 96, 12, 1], [200, 340, 14, 2], [340, 200, 14, 0], [-300, 40, 14, 0], [40, -300, 14, 1], [-280, 160, 13, 2], [160, -280, 13, 0], [-200, 260, 14, 1], [260, -200, 14, 2], [360, 340, 14, 1], [400, -60, 14, 0], [-60, 400, 14, 2],
]

function Ground() {
  const road = (x: number, y: number, w: number, h: number) => <Flat x={x} y={y} w={w} h={h} fill="#eadcbd" />
  return (
    <>
      <rect x="-3000" y="-3000" width="6000" height="6000" fill="#aed0a0" />
      {[-1400, -1080, -760, -440, 410, 730, 1050].map((n) => <g key={n}><Flat x={n} y={-1500} w={140} h={3000} fill="#a5c996" /><Flat x={-1500} y={n} w={3000} h={140} fill="#a5c996" /></g>)}
      {road(-68, -1500, 34, 3000)}{road(-1500, -68, 3000, 34)}{road(196, -1500, 34, 3000)}{road(-1500, 196, 3000, 34)}
      {[-1300, -1050, -800, -550, -300, -50, 0, 60, 120, 300, 550, 800, 1050].map((n) => <g key={n}><Flat x={-52} y={n} w={2} h={18} fill="#fffaf0" /><Flat x={n} y={-52} w={18} h={2} fill="#fffaf0" /><Flat x={212} y={n} w={2} h={18} fill="#fffaf0" /><Flat x={n} y={212} w={18} h={2} fill="#fffaf0" /></g>)}
      <Flat x={-22} y={-22} w={214} h={214} fill="#c9deb0" />
    </>
  )
}

const STYLE: Record<ApplicantId, { wall: [string, string, string]; roof: [string, string]; floor: string; rug: string }> = {
  miura: { wall: ['#fbe9cf', '#ecd6b3', '#fff6e6'], roof: ['#cf6a52', '#b95843'], floor: '#d8a877', rug: '#e9b7a2' },
  saeki: { wall: ['#e6ecee', '#cbd6da', '#f8fbfb'], roof: ['#8d9ba4', '#74838c'], floor: '#cdb79c', rug: '#8fb0b9' },
  mizuno: { wall: ['#eaf0f3', '#cfdbe2', '#fafcfd'], roof: ['#5a81a3', '#486d8d'], floor: '#d9c9b0', rug: '#b9c9cf' },
  noda: { wall: ['#f1e2c6', '#dcc7a1', '#fbf1dc'], roof: ['#686d76', '#555a62'], floor: '#cfc07f', rug: '#b98a5a' },
  kataoka: { wall: ['#f5e6d8', '#e0cbb6', '#fff5ec'], roof: ['#5b9274', '#497c61'], floor: '#c99a6d', rug: '#a9c0a2' },
}
const TOP = 38

function House({ id, open, s }: { id: ApplicantId; open: boolean; s: GameState }) {
  const { x, y, base } = LOTS[id]
  const c = STYLE[id]
  const H = HOUSE
  const { trial } = houseStatus(s, id)
  const lit = trial !== null || s.rescue === id
  const pane = lit ? '#ffdc86' : '#9fc0c9'
  const wall = base + TOP
  const floors = base > 0 ? [0, 25] : []
  const [wx, wy] = iso(x + 18, y + H, base + 21)
  return (
    <>
      <Flat x={x - 12} y={y - 12} w={H + 28} h={H + 28} fill="#c3dbab" />
      <Flat x={x + 3} y={y + 4} w={H + 8} h={H + 8} fill="#000" o={0.1} />
      <OnY x={x} y={y + H} w={H} z={0} h={open ? base : wall} fill={c.wall[0]} />
      <OnX x={x + H} y={y} w={H} z={0} h={open ? base : wall} fill={c.wall[1]} />
      {floors.map((z) => <g key={z}><OnY x={x + 8} y={y + H} w={15} z={z + 8} h={11} fill="#9fc0c9" /><OnY x={x + 33} y={y + H} w={15} z={z + 8} h={11} fill="#9fc0c9" /><OnX x={x + H} y={y + 34} w={13} z={z + 8} h={11} fill="#8fb1bb" /></g>)}
      {(base > 0 || !open) && <><OnX x={x + H} y={y + 12} w={16} z={0} h={base > 0 ? 20 : 25} fill="#7c5539" /><OnX x={x + H} y={y + 14} w={12} z={2} h={base > 0 ? 16 : 21} fill="#96694a" /></>}
      {open ? (
        <>
          <Flat x={x} y={y} w={H} h={H} z={base} fill={c.floor} />
          {[1, 2, 3, 4].map((i) => <path key={i} d={`M${iso(x, y + i * 11.2, base)}L${iso(x + H, y + i * 11.2, base)}`} stroke="#000" opacity=".1" strokeWidth=".6" />)}
          <OnX x={x} y={y} w={H} z={base} h={TOP} fill={c.wall[2]} /><OnY x={x} y={y} w={H} z={base} h={TOP} fill={c.wall[0]} />
          <OnX x={x} y={y + 16} w={24} z={base + 14} h={17} fill="#fff" /><OnX x={x} y={y + 18} w={20} z={base + 16} h={13} fill="#bfe0ea" />
          <Box x={x + 24} y={y + 2} z={base} w={24} h={9} t={13} fill={PALE} />
          <At x={x + 30} y={y + 6} z={base + 13}><path d="M-3 0h6l1-6h-8Z" fill="#c8705c" /><circle cy="-9" r="5" fill="#6d9a58" /></At>
          <At x={x + 31} y={y + 31} z={base}><ellipse rx="27" ry="14" fill={c.rug} /><ellipse rx="21" ry="10.5" fill="#fff" opacity=".22" /></At>
          <Poly p={[[x - 2, y - 2, base + TOP], [x + H, y - 2, base + TOP], [x + H, y, base + TOP], [x, y, base + TOP], [x, y + H, base + TOP], [x - 2, y + H, base + TOP]]} fill="#fff8ea" />
        </>
      ) : (
        <>
          <OnY x={x + 6} y={y + H} w={24} z={base + 11} h={20} fill="#fff" /><OnY x={x + 8} y={y + H} w={20} z={base + 13} h={16} fill={pane} />
          {base === 0 && <><OnY x={x + 37} y={y + H} w={12} z={14} h={14} fill="#fff" /><OnY x={x + 39} y={y + H} w={8} z={16} h={10} fill={pane} /><OnX x={x + H} y={y + 37} w={11} z={14} h={13} fill={pane} /></>}
          {(s.rescue === id ? (['kiji'] as Look[]) : trial?.cats)?.map((k, i, all) => <g key={k} transform={`translate(${wx + (i - (all.length - 1) / 2) * 13} ${wy + (i - (all.length - 1) / 2) * 7}) scale(${all.length > 1 ? 0.18 : 0.22})`}><Head cat={k} mood="normal" gesture="still" x={0} y={0} /></g>)}
          {base > 0 ? <><Flat x={x - 2} y={y - 2} w={H + 4} h={H + 4} z={wall} fill={c.roof[0]} /><Flat x={x + 5} y={y + 5} w={H - 10} h={H - 10} z={wall} fill={c.roof[1]} /><Box x={x + 14} y={y + 12} z={wall} w={14} h={12} t={9} fill={['#cfd8dc', '#aab8be', '#bcc8cd']} /></> : <>
            <Poly p={[[x + H, y, TOP], [x + H, y + H, TOP], [x + H, y + H / 2, TOP + 22]]} fill={c.wall[1]} />
            <Poly p={[[x - 4, y - 4, TOP - 3], [x + H + 4, y - 4, TOP - 3], [x + H + 4, y + H / 2, TOP + 24], [x - 4, y + H / 2, TOP + 24]]} fill={c.roof[1]} />
            <Poly p={[[x - 4, y + H + 5, TOP - 4], [x + H + 4, y + H + 5, TOP - 4], [x + H + 4, y + H / 2, TOP + 24], [x - 4, y + H / 2, TOP + 24]]} fill={c.roof[0]} />
            {[0.3, 0.62].map((t) => { const yy = y + H / 2 + (H / 2 + 5) * t, zz = TOP + 24 - 28 * t; return <path key={t} d={`M${iso(x - 4, yy, zz)}L${iso(x + H + 4, yy, zz)}`} stroke="#000" opacity=".1" strokeWidth="1.2" /> })}
          </>}
        </>
      )}
      {id === 'miura' && <At x={x + H + 10} y={y + 46}><circle r="4.5" cy="-4" fill="#e9bf52" /><path d="M-4.5-4Q0-1 4.5-4" stroke="#c8705c" fill="none" strokeWidth="1.5" /></At>}
      {id === 'noda' && <Tree x={x + H + 10} y={y + 48} r={8} tone={2} />}
      {id === 'kataoka' && [10, 20, 30].map((n) => <At key={n} x={x + n} y={y + H + 9}><path d="M-3 0h6l1-5h-8Z" fill="#b8745a" /><circle cy="-8" r="3.5" fill={n === 20 ? '#e8a7a0' : '#efcf6d'} /></At>)}
      {id === 'mizuno' && <Tree x={x - 5} y={y + H + 6} r={7} tone={0} />}
      {id === 'saeki' && <At x={x + H + 10} y={y + 42}><path d="M-6 0h12v-9h-12Z" fill="#c8705c" /><path d="M-6-9l6-3 6 3Z" fill="#a85747" /></At>}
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
            {c.prop === 'blanket' && <ellipse cx="122" cy="160" rx="112" ry="34" fill="#5d8f89" />}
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
const WALL = 74

/** 自分の家。手前の壁と屋根は描かない */
function HomeBack({ s }: { s: GameState }) {
  const kept = s.trials.filter((t) => t.status === 'formal').flatMap((t) => t.cats)
  return (
    <>
      <Box x={-5} y={-5} z={-8} w={W + 10} h={W + 10} t={8} fill={['#f3e5ca', '#c39c74', '#ad8560']} />
      <Flat x={0} y={0} w={W} h={SPLIT} fill="#cd9868" />
      {[1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={`M${iso(0, i * 14)}L${iso(W, i * 14)}`} stroke="#a9754a" opacity=".55" strokeWidth=".8" />)}
      <OnX x={0} y={0} w={W} z={0} h={WALL} fill="#f8e0b4" /><OnY x={0} y={0} w={W} z={0} h={WALL} fill="#efcd94" />
      <OnX x={0} y={0} w={W} z={0} h={6} fill="#b98354" /><OnY x={0} y={0} w={W} z={0} h={6} fill="#a97448" />
      <Poly p={[[-5, -5, WALL], [W, -5, WALL], [W, 0, WALL], [0, 0, WALL], [0, W, WALL], [-5, W, WALL]]} fill="#fff4dc" />
      <OnX x={0} y={30} w={56} z={42} h={26} fill="#fff" />{[33, 60].map((y) => <OnX key={y} x={0} y={y} w={23} z={45} h={20} fill="#bfe0ea" />)}
      <Poly p={[[0, 24, 71], [0, 36, 71], [0, 31, 40], [0, 24, 40]]} fill="#e9a68f" /><Poly p={[[0, 80, 71], [0, 92, 71], [0, 92, 40], [0, 85, 40]]} fill="#e9a68f" />
      <OnY x={114} y={0} w={34} z={0} h={62} fill="#8c5836" /><OnY x={118} y={0} w={26} z={2} h={57} fill="#b27a4f" /><OnY x={122} y={0} w={18} z={32} h={20} fill="#c8925f" />
      <At x={140} y={0} z={28}><circle r="1.8" fill="#f3d98b" /></At>
      {[0, 1, 2].map((i) => <g key={i}><OnY x={36 + i * 18} y={0} w={14} z={46} h={15} fill="#fff" />{kept[i] ? <><OnY x={37.5 + i * 18} y={0} w={11} z={47.5} h={12} fill="#cfe3d0" /><At x={43 + i * 18} y={0} z={52}><g transform="scale(.1)"><Head cat={kept[i]} mood="relaxed" gesture="still" x={0} y={0} /></g></At></> : <OnY x={37.5 + i * 18} y={0} w={11} z={47.5} h={12} fill="#e9e1d2" />}</g>)}
      <Box x={36} y={4} w={48} h={22} t={22} fill={PALE} />
      <Flat x={41} y={8} w={12} h={14} z={22} fill="#fff" /><Flat x={44} y={11} w={12} h={14} z={22.5} fill="#eef4f0" />
      <At x={74} y={14} z={22}><path d="M-6 0h12l-2-6h-8Z" fill="#6f8f86" /><path d="M-7-7Q0-12 7-7" stroke="#4f6f66" strokeWidth="3" strokeLinecap="round" fill="none" /></At>
      <At x={160} y={10}><path d="M-5 0h10l2-9h-14Z" fill="#c8705c" /><g className="sway"><path d="M0-9C-14-16-12-30-4-32C-2-22 0-20 0-9C2-24 8-32 13-28C14-18 6-12 0-9Z" fill="#5f9470" /></g></At>
      <At x={94} y={64}><ellipse rx="58" ry="29" fill="#6b9c94" /><ellipse rx="50" ry="24.5" fill="#86b3aa" /><ellipse rx="34" ry="16" fill="none" stroke="#fff" strokeWidth="1.2" opacity=".45" /></At>
      {([[54, 82, '#d98473'], [156, 66, '#dcb05c']] as const).map(([x, y, f]) => <At key={x} x={x} y={y}><ellipse rx="22" ry="11.5" fill={f} /><ellipse cy="-1.5" rx="15" ry="7" fill="#fff" opacity=".45" /></At>)}
      <Flat x={3} y={14} w={25} h={76} fill="#000" o={0.16} />
    </>
  )
}
/** 棚。下に隠れた猫より手前に描く */
function Shelf() {
  return <>{[[27, 16], [27, 86], [5, 86]].map(([x, y]) => <path key={`${x}${y}`} d={`M${iso(x, y)}L${iso(x, y, 30)}`} stroke="#8a5735" strokeWidth="3.5" />)}<Box x={3} y={14} z={29} w={26} h={76} t={5} fill={WOOD} /></>
}

/** 猫の部屋の仕切り。中が見えるよう、低く描く */
const Partition = ({ x }: { x: number }) => <Box x={x} y={28} w={4} h={SPLIT - 34} t={13} fill={['#fff4dc', '#e7c892', '#d9b57c']} />

const Cup = ({ x, y, z }: P3Props) => <At x={x} y={y} z={z}><path d="M-3-4h6v3q0 1-1 1h-4q-1 0-1-1Z" fill="#fff" /></At>
interface P3Props { x: number; y: number; z: number }

function Shop({ opened, stage }: { opened: boolean; stage: number }) {
  const y = SPLIT
  return (
    <>
      <Flat x={0} y={y} w={W} h={W - y} fill={opened || stage > 0 ? '#dbb283' : '#d9d3c4'} />
      {opened || stage > 0 ? [1, 2, 3, 4].map((i) => <path key={i} d={`M${iso(0, y + i * 11.6)}L${iso(W, y + i * 11.6)}`} stroke="#b98a58" opacity=".6" strokeWidth=".8" />) : [1, 2, 3, 4, 5].map((i) => <path key={i} d={`M${iso(i * 28, y)}L${iso(i * 28, W)}`} stroke="#bfb8a6" strokeWidth=".7" />)}
      {(opened || stage > 0) && <>
        <OnX x={0} y={y + 8} w={44} z={34} h={3} fill="#8a5735" /><OnX x={0} y={y + 8} w={44} z={52} h={3} fill="#8a5735" />
        {[12, 21, 30, 40].map((n, i) => <At key={n} x={1} y={y + n + 4} z={i % 2 ? 37 : 55}><path d="M-3 0h6v-8h-6Z" fill={['#c8705c', '#6f9a94', '#dcb05c', '#8f86ad'][i]} /></At>)}
        {[16, 34].map((n) => <At key={n} x={1} y={y + n + 4} z={37}><path d="M-3 0h6l1-5h-8Z" fill="#b8745a" /><circle cy="-8" r="4" fill="#6d9a58" /></At>)}
      </>}
      {/* 店との境の低い壁 */}
      <Box x={0} y={y - 4} w={64} h={5} t={15} fill={['#fff4dc', '#e7c892', '#d9b57c']} /><Box x={104} y={y - 4} w={W - 104} h={5} t={15} fill={['#fff4dc', '#e7c892', '#d9b57c']} />
      <At x={W + 13} y={W + 15}><path d="M-9 0L-6-20H6L9 0" stroke="#8a5735" strokeWidth="2.5" fill="none" /><rect x="-10" y="-23" width="20" height="15" rx="2" fill={opened ? '#245447' : '#f7f0df'} stroke="#8a5735" />{opened ? <g transform="translate(0 -14.5) scale(.13)"><Head cat="mugi" mood="relaxed" gesture="still" x={0} y={0} /></g> : <path d="M-5-17h10M-5-13h6" stroke="#8a7a62" strokeWidth="1.5" />}</At>
    </>
  )
}

const BoxFront = ({ at: [x, y] }: { at: [number, number] }) => <><OnY x={x - 11} y={y + 10} w={22} z={0} h={9} fill="#d9b27e" /><OnX x={x + 11} y={y - 10} w={20} z={0} h={9} fill="#b98d58" /></>

/** 店に置く物。マスの中心が (0, 0) */
function Furniture({ id, x, y, opened }: { id: FurnitureId; x: number; y: number; opened: boolean }) {
  const shadow = <ellipse rx="17" ry="8.5" fill="#000" opacity=".13" />
  const leg = <path d="M0 0V-14" stroke="#8a5735" strokeWidth="4" />
  switch (id) {
    case 'box': return <><Flat x={x - 11} y={y - 10} w={22} h={20} fill="#a97f4e" /><OnX x={x - 11} y={y - 10} w={20} z={0} h={11} fill="#d9b27e" /><OnY x={x - 11} y={y - 10} w={22} z={0} h={11} fill="#c79c67" /></>
    case 'cushion': return <At x={x} y={y}><ellipse rx="19" ry="9.5" fill="#b98436" /><ellipse cy="-3" rx="19" ry="9.5" fill="#e0b25c" /><ellipse cy="-3.5" rx="11" ry="5" fill="#f3d9a0" /></At>
    case 'tower': return <><Box x={x - 11} y={y - 11} w={22} h={22} t={3} fill={WOOD} /><At x={x} y={y}><path d="M0-2V-34" stroke="#e3cfa6" strokeWidth="8" /><path d="M-4-8h8M-4-13h8M-4-18h8M-4-23h8" stroke="#c9b083" /></At><Box x={x - 11} y={y - 11} z={27} w={22} h={22} t={4} fill={['#8fb8ae', '#6b9c94', '#7aa9a0']} /></>
    case 'plant': return <At x={x} y={y}>{shadow}<path d="M-8 2h16l2-14h-20Z" fill="#c8705c" /><g className="sway"><path d="M0-12C-18-18-18-36-8-40C-4-30 0-26 0-12C2-28 10-38 17-34C18-22 10-14 0-12Z" fill="#5f9470" /><path d="M0-12C-6-30-2-42 3-46C8-36 6-24 0-12Z" fill="#79ab80" /></g></At>
    case 'books': return <><Box x={x - 11} y={y - 6} w={22} h={12} t={34} fill={WOOD} />{[4, 19].map((z) => <g key={z}><OnY x={x - 9} y={y + 6} w={18} z={z} h={12} fill="#5f3d27" />{['#c8705c', '#6f9a94', '#dcb05c', '#8f86ad'].map((f, i) => <OnY key={f} x={x - 8 + i * 4.2} y={y + 6} w={3.4} z={z} h={z > 9 ? 9 : 10 - (i % 2) * 2} fill={f} />)}</g>)}</>
    case 'counter': return <><Box x={x - 12} y={y - 11} w={24} h={22} t={21} fill={opened ? PALE : ['#f7faf7', '#dfe7e2', '#cfd9d3']} />{opened && <><Cup x={x - 4} y={y - 3} z={21} /><Cup x={x + 5} y={y + 4} z={21} /></>}</>
    case 'table1': return <><At x={x} y={y}>{shadow}{leg}<ellipse cy="-15" rx="17" ry="8.5" fill="#c08a5b" /><ellipse cy="-16.5" rx="17" ry="8.5" fill="#e3bd8e" /></At>{opened && <Cup x={x} y={y} z={17} />}</>
    case 'table2': return <><At x={x} y={y}>{shadow}{leg}</At><Box x={x - 11} y={y - 11} z={14} w={22} h={22} t={3} fill={PALE} />{opened && <Cup x={x} y={y} z={17} />}</>
  }
}

export interface Free { left: number; top: number; right: number; bottom: number }

export function World({ s, view, free, ready, selected = null, onSelect, onPlace }: { onPlace?: (item: FurnitureId, cell: number) => void; s: GameState; view: View; free: Free; ready: boolean; selected?: Spot | null; onSelect?: (spot: Spot | null) => void }) {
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
  const people = (inside: boolean) => view.people.filter((p) => (p.at[0] > -20 && p.at[0] < W && p.at[1] > -20 && p.at[1] < W) === inside).map((p) => <At key={p.who} x={p.at[0]} y={p.at[1]}><Person who={p.who} talk={p.talk} /></At>)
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
    { depth: cellAt(s.decor.box)[0] + cellAt(s.decor.box)[1] + 2, node: <g key="boxfront" pointerEvents="none"><BoxFront at={cellAt(s.decor.box)} /></g> },
    ...floor.filter((c) => c.at[1] >= SPLIT).map((c) => ({ depth: c.at[0] + c.at[1], node: decor ? <g key={c.cat} pointerEvents="none">{actor(c)}</g> : actor(c) })),
    ...view.newcomers.filter((c) => c.at[1] >= SPLIT).map((c) => ({ depth: c.at[0] + c.at[1], node: newcomer(c) })),
    ...(shopOpen ? view.people.map((p) => ({ depth: p.at[0] + p.at[1], node: <At key={p.who} x={p.at[0]} y={p.at[1]}><Person who={p.who} talk={p.talk} /></At> })) : []),
  ].sort((a, b) => a.depth - b.depth)
  const kiji = view.kiji && <At x={view.kiji.at[0]} y={view.kiji.at[1]} z={view.kiji.at[2]}><g pointerEvents="none" transform={`scale(${view.kiji.size}) translate(-120 -162)`}><CatFigure cat="kiji" mood={view.kiji.mood} /></g></At>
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
        {TREES.filter(([x, y]) => x + y < 60).map(([x, y, r, t]) => <Tree key={`${x},${y}`} x={x} y={y} r={r} tone={t} />)}
        {house('saeki')}{house('miura')}
        {view.strays.length === 0 && <g className="walker"><Person who="neighbor" talk={false} /></g>}
        {house('noda')}
        <HomeBack s={s} />
        {low.map(actor)}<Shelf />{shelf.map(actor)}
        {view.carrier && <At x={90} y={100}><Box x={-9} y={-7} w={20} h={14} t={15} fill={['#e6ebe8', '#8fb0b9', '#a5c1c8']} /><g transform="translate(-8 0)"><path d="M0-1v-9M4 1v-9M-4-3v-9" stroke="#5f7f88" strokeWidth="1.5" /></g></At>}
        {floor.filter((c) => c.at[1] < SPLIT).map(actor)}
        {view.rooms ? <>{roomed(0, 66)}<Partition x={66} />{roomed(66, 116)}<Partition x={116} />{roomed(116, W)}</> : roomed(0, W)}
        {kiji && !kijiAway && kiji}{!shopOpen && people(true)}
        <At x={140} y={96}><ellipse cx="2" cy="2" rx="13" ry="5" fill="#000" opacity=".12" /><path d="M-11-4H9L6 3H-8Z" fill="#6f9a94" /><ellipse cx="-1" cy="-4" rx="10" ry="3.5" fill="#8a5a3a" /></At>
        <Hit label="猫の部屋の予定地" selected={is({ kind: 'shop' })} onSelect={pick({ kind: 'shop' })}><Shop opened={view.cafe} stage={shopStage(s.day)} /></Hit>
        {goods.map((g) => g.node)}
        {decor?.held && Array.from({ length: CELLS }, (_, i) => {
          const [x, y] = cellAt(i)
          const there = arrived(s.day).find((f) => s.decor[f] === i)
          return there ? null : <Hit key={i} label={`${i < 6 ? '奥' : '手前'}の、左から${(i % 6) + 1}番目に置く`} selected={false} onSelect={() => onPlace?.(decor.held!, i)}><g className="cell"><Flat x={x - 12} y={y - 12} w={24} h={24} fill="#fff" /></g></Hit>
        })}
        {TREES.filter(([x, y]) => x + y >= 60).map(([x, y, r, t]) => <Tree key={`${x},${y}`} x={x} y={y} r={r} tone={t} />)}
        {house('mizuno')}{house('kataoka')}
        {view.strays.map((c) => <At key={c.at.join()} x={c.at[0]} y={c.at[1]}><g pointerEvents="none" transform="scale(.24) translate(-120 -162)"><CatFigure cat={c.cat} mood={c.mood} /></g></At>)}
        {away.map(actor)}{kijiAway && kiji}{people(false)}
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
        {text ? <text className="say" y="-16">{text}</text> : cat && <g transform="translate(0 -25) scale(.42)"><Head cat={cat} mood="normal" gesture="still" x={0} y={0} /></g>}
      </g>
    </g>
  )
}
