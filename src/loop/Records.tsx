import { CatFigure, sizeOf } from '../ui/CatArt.tsx'
import { CAT_IDS, CATS, FAMILIES, FINALE, SEASONS, type Cat, type FamilyId } from './data.ts'
import { farHomes } from './near.ts'
import { afterOf, catsAt, dayOf, fromBefore, known, seasonIn, type Loop } from './engine.ts'
import type { StaffId } from './staff.ts'
import { Art } from '../ui/Art.tsx'
import './loop.css'

export const Face = ({ cat }: { cat: Cat }) => <svg className="face" viewBox={cat === 'kohaku' || cat === 'hachi' || cat === 'yuzu' || sizeOf(cat) < 1 ? '86 56 82 82' : '80 36 98 98'} aria-hidden="true"><CatFigure cat={cat} mood="normal" /></svg>
export const Who = ({ who }: { who: StaffId }) => <svg className="face" viewBox="-23 -76 46 46" aria-hidden="true"><Art name={`p-${who}`} /></svg>
/** 「夏3日目」 */
export const YEAR = ['', '', '二年目', '三年目', '四年目', '五年目']
export const dated = (s: Loop, day = s.day) => { const { season, year, n } = dayOf(s, day); return `${year > 1 ? `${YEAR[year]}の` : ''}${season}${n}日目` }
/** 上の帯では、二段に分ける */
export const Dated = ({ s }: { s: Loop }) => { const { season, year, n } = dayOf(s); return <strong>{year > 1 && <small className="year">{YEAR[year]}<span className="hide">の</span></small>}{season}{n}日目</strong> }
const seasonName = (season: number) => `${season > 3 ? `${YEAR[Math.floor(season / 4) + 1]}の` : ''}${SEASONS[season % 4]}`
export const nameOf = (f: FamilyId) => FAMILIES[f].name

const whereOf = (s: Loop, c: Cat): string => { const l = s.cats[c]!; return l.at === 'wait' ? '迎えを待っている' : l.at === 'foster' ? '預かりさんの家' : l.at === 'cell' ? '個室' : l.at === 'hall' ? '大部屋' : l.at === 'branch' ? '駅前の部屋' : l.at === 'trial' ? `${nameOf(l.family!)}の家で、トライアル中` : `${nameOf(l.family!)}の${l.lent ? '家で、預かってもらっている' : '家族'}${s.over?.cat === c ? '。しばらく、施設で預かっている' : ''}` }
const Book = ({ s, c }: { s: Loop; c: Cat }) => <section>
  <div className="cathead"><Face cat={c} /><div><h3>{CATS[c].name}</h3><small>{whereOf(s, c)}</small></div></div>
  {known(s, c).length > 0 && <ul className="knows">{known(s, c).map((k) => <li key={k}>{k}</li>)}</ul>}
  <ol className="diary">{s.notes.filter((n) => n.cat === c).map((n) => <li key={n.day + n.text} className={n.rank >= 5 ? 'big' : ''}><small>{dated(s, n.day)}</small>{n.text}</li>)}</ol>
</section>
/** 季節ごとにまとめて、新しい季節から並べる */
const bySeason = (s: Loop, cats: Cat[]): [number, Cat[]][] => Array.from({ length: s.season + 1 }, (_, i) => s.season - i).map((n): [number, Cat[]] => [n, cats.filter((c) => seasonIn(s, c) === n)]).filter(([, x]) => x.length)
/** 猫ごとの記録。今の季節は開いておき、前の季節は、見出しだけにする */
export const Records = ({ s }: { s: Loop }) => <>{bySeason(s, CAT_IDS.filter((c) => s.cats[c])).map(([n, cats]) => {
  const list = cats.sort((a, b) => Number(s.cats[a]!.at === 'home') - Number(s.cats[b]!.at === 'home')).map((c) => <Book key={c} s={s} c={c} />)
  return n === s.season ? <div key={n}>{list}</div> : <details key={n}><summary>{seasonName(n)}の猫<small>{cats.length}匹</small></summary>{list}</details>
})}<FarList s={s} /></>
/** 隣の町の家族へ、送り出した猫 */
export const FarList = ({ s }: { s: Loop }) => s.far.length ? <details><summary>隣の町へ行った猫<small>{s.far.length}匹</small></summary>{s.far.map(({ cat, pick, season }) => <section key={cat}>
  <div className="cathead"><Face cat={cat} /><div><h3>{CATS[cat].name}</h3><small>{seasonName(season)}。{farHomes(cat)[pick].name}の家族</small></div></div>
  <ol className="diary">{s.notes.filter((n) => n.cat === cat).map((n) => <li key={n.day + n.text} className={n.rank >= 5 ? 'big' : ''}><small>{dated(s, n.day)}</small>{n.text}</li>)}</ol>
</section>)}</details> : null
/** 施設で家族ができた猫と、その後 */
export const Families = ({ s }: { s: Loop }) => <>{bySeason(s, catsAt(s, 'home').filter((c) => !fromBefore(s, c))).map(([n, cats], i) => {
  const list = <ul className="mail">{cats.map((c) => <li key={c}><Face cat={c} /><p>{afterOf(s, s.cats[c]!.family!, c)}</p></li>)}</ul>
  return s.season <= FINALE ? <div key={n}>{list}</div> : <details key={n} open={i === 0}><summary>{seasonName(n)}<small>{cats.length}匹</small></summary>{list}</details>
})}<FarList s={s} /></>
