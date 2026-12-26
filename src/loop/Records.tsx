import { CatFigure } from '../ui/CatArt.tsx'
import { CAT_IDS, CATS, FAMILIES, type Cat, type FamilyId } from './data.ts'
import { afterOf, catsAt, dayOf, fromBefore, known, type Loop } from './engine.ts'
import type { StaffId } from './staff.ts'
import { Art } from '../ui/Art.tsx'
import './loop.css'

export const Face = ({ cat }: { cat: Cat }) => <svg className="face" viewBox={cat === 'kohaku' || cat === 'hachi' || cat === 'yuzu' ? '86 56 82 82' : '80 36 98 98'} aria-hidden="true"><CatFigure cat={cat} mood="normal" /></svg>
export const Who = ({ who }: { who: StaffId }) => <svg className="face" viewBox="-23 -76 46 46" aria-hidden="true"><Art name={`p-${who}`} /></svg>
/** 「夏3日目」 */
export const dated = (s: Loop, day = s.day) => { const { season, n } = dayOf(s, day); return `${season}${n}日目` }
export const nameOf = (f: FamilyId) => FAMILIES[f].name

const whereOf = (s: Loop, c: Cat): string => { const l = s.cats[c]!; return l.at === 'wait' ? '迎えを待っている' : l.at === 'foster' ? '預かりさんの家' : l.at === 'cell' ? '個室' : l.at === 'hall' ? '大部屋' : l.at === 'trial' ? `${nameOf(l.family!)}の家で、トライアル中` : `${nameOf(l.family!)}の${l.lent ? '家で、預かってもらっている' : '家族'}${s.over?.cat === c ? '。しばらく、施設で預かっている' : ''}` }
/** 猫ごとの記録。行き先を探している猫から並べる */
export const Records = ({ s }: { s: Loop }) => <>{CAT_IDS.filter((c) => s.cats[c]).sort((a, b) => Number(s.cats[a]!.at === 'home') - Number(s.cats[b]!.at === 'home')).map((c) => <section key={c}>
  <div className="cathead"><Face cat={c} /><div><h3>{CATS[c].name}</h3><small>{whereOf(s, c)}</small></div></div>
  {known(s, c).length > 0 && <ul className="knows">{known(s, c).map((k) => <li key={k}>{k}</li>)}</ul>}
  <ol className="diary">{s.notes.filter((n) => n.cat === c).map((n) => <li key={n.day + n.text} className={n.rank >= 5 ? 'big' : ''}><small>{dated(s, n.day)}</small>{n.text}</li>)}</ol>
</section>)}</>
/** 施設で家族ができた猫と、その後 */
export const Families = ({ s }: { s: Loop }) => <ul className="mail">{catsAt(s, 'home').filter((c) => !fromBefore(s, c)).map((c) => <li key={c}><Face cat={c} /><p>{afterOf(s, s.cats[c]!.family!, c)}</p></li>)}</ul>
