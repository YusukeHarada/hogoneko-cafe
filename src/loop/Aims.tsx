import { IconPath, type IconName } from '../ui/Icon.tsx'
import { AIM, AIMS, type Aim } from './aims.ts'
import { SEASONS, yen } from './data.ts'
import { aimNow, aimShut, aimsOf, kindOf, type Action, type Loop } from './engine.ts'

const ICON: Record<Aim, IconName> = { care: 'hand', fit: 'home', near: 'phone', visit: 'door', grow: 'house', tea: 'people', photo: 'eye', ware: 'coin' }
const DYE = ['#d9808f', '#3f938b', '#c97b3a', '#6079ab']
/** その旗の、印の数。まだなら 0 */
const marksOf = (s: Loop, kind: number, k: Aim): number => Math.max(0, ...s.wins.filter((w) => kindOf(w.season) === kind && w.k === k).map((w) => w.n))
/** 縫った旗。季節で色が、目当てで絵が変わる。もう一歩先まで届くと、金の縁が付く */
const Cloth = ({ kind, k, n }: { kind: number; k: Aim; n: number }) => <>
  <path d="M1 0H21V20L11 27 1 20Z" fill={n ? DYE[kind] : 'none'} stroke={n ? 'none' : '#a9b5ae'} strokeWidth="1" strokeDasharray={n ? undefined : '2.500 2'} />
  {n > 1 && <path d="M1 20L11 27 21 20" fill="none" stroke="#f0c75e" strokeWidth="2.600" strokeLinejoin="round" />}
  <g transform="translate(5 4) scale(.5)" color={n ? '#fffaf0' : '#a9b5ae'}><IconPath name={ICON[k]} /></g>
</>
export const Flag = ({ kind, k, n }: { kind: number; k: Aim; n: number }) => <svg className="flag" viewBox="0 -1 22 30" aria-hidden="true"><Cloth kind={kind} k={k} n={n} /></svg>
/** 届いた目当ての旗。早く届いた順 */
const flagsOf = (s: Loop): { kind: number; k: Aim; n: number }[] => s.wins.flatMap((w, i) => (s.wins.findIndex((x) => x.k === w.k && kindOf(x.season) === kindOf(w.season)) === i ? [{ kind: kindOf(w.season), k: w.k, n: marksOf(s, kindOf(w.season), w.k) }] : []))
/** カフェの奥の壁に、ひもで下げる。壁に沿って傾ける */
export function Bunting({ s }: { s: Loop }) {
  const all = flagsOf(s), at = (f: (typeof all)[number]) => AIMS[f.kind].findIndex((x) => x.k === f.k)
  return all.length ? <g transform="matrix(.866 .5 0 1 0 0)">
    {[0, 1, 2].filter((row) => all.some((f) => at(f) === row)).map((row) => <path key={row} d={`M-2 ${row * 11 - 1}Q14 ${row * 11 + 1} 32 ${row * 11 - 1}`} fill="none" stroke="#f3ead6" strokeWidth=".6" />)}
    {all.map((f) => <g key={`${f.kind}${f.k}`} transform={`translate(${f.kind * 8} ${at(f) * 11 - .6}) scale(.32)`}><Cloth {...f} /></g>)}
  </g> : null
}

const count = (k: Aim, n: number): string => (k === 'ware' ? yen(n) : `${n}${AIM[k].unit}`)
/** 進み具合。二つの印の位置が、線で分かる */
function Bar({ k, n, to }: { k: Aim; n: number; to: [number, number] }) {
  return <>
    <span className="reach" aria-hidden="true"><i style={{ width: `${Math.min(100, n / to[1] * 100)}%` }} /><b style={{ left: `${to[0] / to[1] * 100}%` }} /></span>
    <small>今、{count(k, n)}。{n >= to[1] ? 'もう一歩先まで、届いた' : n >= to[0] ? `届いた。もう一歩先は、${count(k, to[1])}` : `${count(k, to[0])}で、旗が増える`}</small>
  </>
}
/** 朝の画面に出す、この季節の目当て */
export function AimCard({ s }: { s: Loop }) {
  const x = aimNow(s)
  return x && <div className="card row aim"><Flag kind={kindOf(s.season)} k={x.k} n={x.won} /><span><strong>{x.name}</strong><small>{AIM[x.k].how}</small><Bar k={x.k} n={x.n} to={x.to} /></span></div>
}
/** 三つから、一つ選ぶ */
export function AimPick({ s, act, back }: { s: Loop; act: (a: Action) => void; back: () => void }) {
  const kind = kindOf(s.season)
  return (
    <>
      <h1>{SEASONS[kind]}の、目当てを選ぶ</h1>
      <p className="note">季節に一つ。届くと、カフェの壁に旗が増えて、お祝いが届き、支え手も増える。選んだ時から数える。届かなくても、何も失わない。</p>
      {aimsOf(s.season).map((x) => {
        const shut = aimShut(s, x.k), n = marksOf(s, kind, x.k)
        return <button key={x.k} className="card row aim" disabled={!!shut} onClick={() => act({ type: 'aim', k: x.k })}><Flag kind={kind} k={x.k} n={n} /><span><strong>{x.name}</strong><small>{shut ?? AIM[x.k].how}</small><small>{count(x.k, x.to[0])}で、旗。もう一歩先は、{count(x.k, x.to[1])}{n > 0 && `。旗は、もうある${n > 1 ? '' : 'けれど、金の縁はまだ'}`}</small></span></button>
      })}
      <button className="link" onClick={back}>今は、選ばない</button>
    </>
  )
}
/** 昨日、目当てに届いた */
export function AimNews({ s }: { s: Loop }) {
  const x = aimNow(s)
  return x?.fresh ? <div className="learn caption"><Flag kind={kindOf(s.season)} k={x.k} n={x.won} /><p><strong>目当ての「{x.name}」に、{x.won > 1 ? 'もう一歩先まで届いた' : '届いた'}。</strong>{x.done}{x.won > 1 ? '旗に、金の縁が付いた。' : 'カフェの壁に、旗が増えた。'}</p></div> : null
}
/** 季節の終わり */
export function AimEnd({ s }: { s: Loop }) {
  const x = aimNow(s)
  if (!x) return null
  if (x.fresh) return <AimNews s={s} />
  return <div className="card row aim"><Flag kind={kindOf(s.season)} k={x.k} n={x.won} /><span><strong>{x.name}</strong><small>{count(x.k, x.n)}。{x.won ? '壁の旗が、一枚増えた季節だった。' : `旗までは、あと${count(x.k, x.to[0] - x.n)}。${SEASONS[kindOf(s.season)]}がまた来たら、続きから考えられる。`}</small></span></div>
}
/** 十二枚の旗。まだの物は、点線で見せる */
export function Flags({ s }: { s: Loop }) {
  const has = flagsOf(s).length
  return aimsOf(s.season).length || has ? <details className="flags"><summary>季節の旗<small>{has}／{AIMS.flat().length}枚</small></summary>
    <p className="note">季節の目当てに届くと、増える。もう一歩先まで届くと、金の縁が付く。届いた目当ては、一年のあいだ、支え手も増やす。</p>
    {AIMS.map((list, kind) => <div key={kind} className="flagrow"><strong>{SEASONS[kind]}</strong>{list.map((x) => { const n = marksOf(s, kind, x.k); return <span key={x.k}><Flag kind={kind} k={x.k} n={n} /><small>{x.name}{n > 0 ? `（${n > 1 ? '金の縁' : '届いた'}）` : ''}</small></span> })}</div>)}
  </details> : null
}
