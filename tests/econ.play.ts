// 本編の第2章から先を、遊び方を変えて自動で遊ばせ、お金と日数と施設の育ち方を測る。node tests/econ.play.ts [人数] [季節の数]
import { OUT, TURNS, WAY_IDS } from '../src/loop/data.ts'
import { likeOf } from '../src/loop/heart.ts'
import * as E from '../src/loop/engine.ts'
import { farHomes } from '../src/loop/near.ts'
import { PLAN_IDS } from '../src/loop/plans.ts'
import { BUILD_IDS, STAFF, type StaffId } from '../src/loop/staff.ts'

type L = E.Loop
type Bot = { think: boolean; spend: boolean; /** 次の季節の支度を、残しておく */ save?: boolean; /** 手元に、いつもこの額を残す。返済は、毎朝の分だけに任せる */ hold?: number; /** まだかかる医療費の分も、残す */ see?: boolean; /** 建物や計画のために、融資を頼む */ lend?: boolean; /** 季節の目当てを選んで、そのために動く */ aim?: boolean; hire: StaffId[] }
export const BOTS: Record<string, Bot> = {
  目当てを追う: { think: true, spend: true, aim: true, hire: ['ishii', 'miyamoto'] },
  目当てだけ選ぶ: { think: false, spend: true, aim: true, hire: ['ishii', 'hara'] },
  考えて残して使う: { think: true, spend: true, save: true, hire: ['ishii', 'hara'] },
  考えて使う: { think: true, spend: true, hire: ['ishii', 'miyamoto'] },
  考えて普通に使う: { think: true, spend: true, hold: 25, hire: ['ishii', 'miyamoto'] },
  適当に普通に使う: { think: false, spend: true, hold: 25, hire: ['ishii', 'hara'] },
  考えて見込みを残す: { think: true, spend: true, hold: 15, see: true, hire: ['ishii', 'miyamoto'] },
  適当に見込みを残す: { think: false, spend: true, hold: 15, see: true, hire: ['ishii', 'hara'] },
  考えて使わない: { think: true, spend: false, hire: [] },
  考えて融資も使う: { think: true, spend: true, lend: true, hire: ['ishii', 'miyamoto'] },
  適当に使う: { think: false, spend: true, hire: ['ishii', 'hara'] },
  適当に融資も使う: { think: false, spend: true, lend: true, hire: ['ishii', 'hara'] },
  適当で使わない: { think: false, spend: false, hire: [] },
}
/** 午前と午後の、どちらかですること */
function choose(s: L, b: Bot, r: (n: number) => number): E.Action {
  const all: E.Action[] = [
    ...E.stayCats(s).map((cat): E.Action => ({ type: 'stay', cat })),
    ...(E.spare(s).cell > 0 || E.spare(s).foster > 0 ? E.waiting(s).map((cat): E.Action => ({ type: 'fetch', cat })) : []),
    ...(E.vetCats(s).length ? [{ type: 'vet' } as E.Action] : []),
    ...s.letters.map((_, index): E.Action => ({ type: 'meet', index })),
    ...(!s.opened && E.cafeCats(s).length ? [{ type: 'cafe', cats: E.cafeCats(s).slice(0, OUT) } as E.Action] : []),
    ...(E.nearNext(s) ? [{ type: 'take' } as E.Action] : []), ...E.farReady(s).map((cat): E.Action => ({ type: 'send', cat, pick: b.think && farHomes(cat)[1].ok ? 1 : 0 })),
    ...(E.grantOf(s) ? [{ type: 'grant' } as E.Action] : []),
    ...(E.isFair(s) && s.fairs < s.day / 7 && E.readyCats(s).length ? [{ type: 'fair' } as E.Action] : []),
  ]
  if (!all.length) return { type: 'rest', all: true }
  if (!b.think) return all[r(all.length)]
  const aim = E.aimNow(s), goal = b.aim && aim && aim.n < aim.to[1] ? aim.k : null
  if (goal === 'visit' && E.onTrial(s).length) return { type: 'visit', cat: E.onTrial(s)[0] }
  if (goal === 'photo') { const c = E.stayCats(s).find((x) => s.cats[x]!.stage === 3 && s.cats[x]!.vet && !s.cats[x]!.photo); if (c) return { type: 'stay', cat: c } }
  if (goal === 'care') { const c = E.stayCats(s).find((x) => s.cats[x]!.stage < 3 && !s.cats[x]!.tried.length); if (c) return { type: 'stay', cat: c } }
  const good = s.letters.findIndex((l) => E.goes(s, l, !!E.partner(s, l.cat, l.family)))
  // カフェには、来る人の暮らしに合う猫だけを出す。元気な猫は、二組に会える
  const suit: ReturnType<typeof E.cafeCats> = []
  for (const f of s.guests) { const c = E.cafeCats(s).filter((x) => !suit.includes(x) && E.goes(s, { family: f, cat: x })).sort((x, y) => Number(E.lively(s, y)) - Number(E.lively(s, x)))[0]; if (!c) break; suit.push(c) }
  // 顔を出すようになった猫は、店で慣れてもらう
  const young = E.cafeCats(s).filter((c) => s.cats[c]!.stage < 3), open: E.Action | undefined = !s.opened && young.length ? { type: 'cafe', cats: [young[0], ...suit.filter((c) => c !== young[0])].slice(0, OUT) } : undefined
  const cafe: E.Action | undefined = !s.opened && suit.length ? { type: 'cafe', cats: suit.slice(0, OUT) } : undefined
  const has = (w: 'vet' | 'fetch' | 'cafe') => !!E.handed(s, w)
  const find = (f: (a: E.Action) => boolean) => all.find(f)
  const shy = E.stayCats(s).filter((c) => s.cats[c] && s.cats[c]!.stage < 3).sort((x, y) => s.cats[y]!.stage - s.cats[x]!.stage)
  return find((a) => a.type === 'fair') ?? find((a) => a.type === 'send') ?? (s.coins > 40 ? find((a) => a.type === 'take') : undefined) ?? (good >= 0 ? { type: 'meet', index: good } : undefined) ?? (has('fetch') ? undefined : find((a) => a.type === 'fetch')) ?? (has('vet') ? undefined : find((a) => a.type === 'vet'))
    ?? (E.grantOf(s) >= 30 && E.castOf(s).every((c) => s.cats[c]?.vet) ? { type: 'grant' } as E.Action : undefined) ?? (s.used === 1 ? cafe : undefined) ?? open ?? (shy.length ? { type: 'stay', cat: shy[0] } : undefined) ?? cafe ?? find((a) => a.type === 'meet') ?? find((a) => a.type === 'stay') ?? all[0]
}
function scene(s: L, b: Bot, r: (n: number) => number): L {
  const sc = s.scene
  if (sc?.k === 'stay' && !sc.way) { const l = s.cats[sc.cat]!, left = WAY_IDS.filter((w) => !l.tried.includes(w) && l.hint !== w); return E.step(s, { type: 'way', way: b.think ? TURNS[sc.cat][l.stage].way : left[r(left.length)] }) }
  if (sc?.k === 'meet' && !sc.said && sc.rival) {
    const fit = [sc.letter, sc.rival.letter].findIndex((l) => E.goes(s, l, !!E.partner(s, l.cat, l.family)))
    return E.step(s, { type: 'reply', yes: !b.think || fit >= 0, both: true, to: (b.think ? Math.max(fit, 0) : r(2)) as 0 | 1 })
  }
  if (sc?.k === 'meet' && !sc.said) return E.step(s, { type: 'reply', yes: !b.think || E.goes(s, sc.letter, !!E.partner(s, sc.letter.cat, sc.letter.family)), both: true })
  if (sc?.k === 'fair' && sc.said.length < sc.families.length && E.introCats(s).length) {
    const cats = E.introCats(s), family = sc.families[sc.said.length], fit = cats.find((c) => E.goes(s, { family, cat: c }, !!E.partner(s, c, family)))
    return E.step(s, { type: 'intro', cat: b.think ? fit ?? null : cats[r(cats.length)] })
  }
  if (sc?.k === 'cafe' && sc.ask && !sc.ask.way) { const { cat } = sc.ask, l = s.cats[cat]!, left = WAY_IDS.filter((w) => l.stage === 3 || (!l.tried.includes(w) && l.hint !== w)); return E.step(s, { type: 'host', way: b.think ? (l.stage < 3 ? TURNS[cat][2].way : likeOf(cat)) : left[r(left.length)] }) }
  if ((sc?.k === 'civic' || sc?.k === 'visit') && sc.pick === null) return E.step(s, { type: 'say', pick: 0 })
  return E.step(s, { type: 'close' })
}
export interface Row { days: number; coins: number; site: number; debt: number; care: number; staff: number; cafe: number; near: number; gift: number; thanks: number; lent: number; adopt: number; ware: number; make: number; grant: number; aid: number; folk: number; suits: number; backers: number; won: number; food: number; rent: number; wage: number; vet: number; made: number }
export function play(seed: number, b: Bot, seasons: number, watch?: (s: L) => void): { s: L; rows: Row[] } {
  const r = E.dice(seed, 7, 77), rows: Row[] = []
  // MIX=1 で、始めるたびに変わる猫の組で測る
  let s = E.newLoop(seed, undefined, process.env.MIX ? E.castFor(seed) : undefined)
  for (let i = 0; i < 40000; i++) {
    if (E.hiring(s)) s = E.step(s, { type: 'begin', who: b.hire })
    if (s.phase === 'end') {
      watch?.(s)
      rows.push({ days: s.day - s.starts[s.season] + 1, coins: s.coins, site: E.siteLevel(s), debt: s.debt, care: E.mySkill(s, 'care').lv, staff: Math.max(0, ...b.hire.map((w) => E.skillOf(s, w, 'fetch').lv)), folk: s.folk.all, suits: s.folk.suit, backers: E.backers(s), near: E.nearDone(s), won: s.wins.find((x) => x.season === s.season)?.n ?? 0, ...Object.fromEntries((['cafe', 'gift', 'thanks', 'lent', 'adopt', 'ware', 'make', 'grant', 'aid', 'food', 'rent', 'wage', 'vet', 'made'] as const).map((k) => [k, s.book[k] ?? 0])) } as Row )
      if (rows.length === seasons) break
      s = s.season === 0 ? E.openCafe(s, []) : E.step(s, { type: 'season' })
    } else if (s.scene) s = scene(s, b, r)
    else if (b.aim && E.canAim(s) && E.aimsOf(s.season).some((x) => !E.aimShut(s, x.k))) { const all = E.aimsOf(s.season).filter((x) => !E.aimShut(s, x.k)); s = E.step(s, { type: 'aim', k: (all.find((x) => !s.wins.some((w) => w.k === x.k && E.kindOf(w.season) === E.kindOf(s.season))) ?? all[r(all.length)]).k }) }
    else if (s.phase === 'day') { watch?.(s); s = E.step(s, choose(s, b, r)) }
    else if (E.formalOf(s)) s = E.step(s, { type: 'formal', yes: !E.unsettled(s.cats[E.formalOf(s)!]!) })
    else {
      for (const w of E.newFaces(s)) if (!STAFF[w].wage) s = E.step(s, { type: 'hire', who: w, yes: true })
      if (b.aim && E.nightOf(s)) s = E.step(s, { type: 'warm', yes: true })
      // 借りがある季節は、町の人の手伝いを使ってから、早めに返す
      if (s.debt && !b.hold && !(b.spend && E.handy(s))) s = E.step(s, { type: 'repay' })
      if (b.spend) {
        if (b.lend && [...BUILD_IDS.filter((x) => E.sites(s).includes(x)), ...PLAN_IDS.filter((x) => s.season >= 8 && E.planPrice(s, x) !== null)].length) for (const size of [2, 1, 0]) s = E.step(s, { type: 'lend', size })
        const w = b.think ? (['calendar', 'towel', 'card'] as const).filter((x) => E.canMake(s, x))[0] : (['card', 'towel'] as const)[seed % 2]; if (w && (!b.hold || s.coins >= 45)) s = E.step(s, { type: 'ware', what: w })
        if (E.siteLevel(s) === E.topOf(s) && s.coins - E.aidCost(s) > E.nextPrep(s)) s = E.step(s, { type: 'aid' })
        const save = b.save ? E.castOf(s).filter((c) => s.cats[c]?.at === 'home').length / 6 * E.needNext(s) : (b.hold ?? 0) + (b.see ? E.vetAhead(s) : 0), ok = (n: number) => s.coins - n >= save
        const b2 = BUILD_IDS.find((x) => E.canBuild(s, x) && ok(E.buildPrice(s, x)!)); if (b2) s = E.step(s, { type: 'build', what: b2 })
        const p = PLAN_IDS.find((x) => E.canPlan(s, x) && ok(E.planPrice(s, x)!)); if (p) s = E.step(s, { type: 'plan', what: p, way: (seed % 2) as 0 | 1 })
        const g = E.onSale(s).filter((x) => x !== 'town' && E.canBuy(s, x) && ok(E.priceOf(s, x)!)).sort((x, y) => E.priceOf(s, x)! - E.priceOf(s, y)!)[0]; if (g) s = E.step(s, { type: 'buy', what: g })
      }
      s = E.step(s, { type: 'next' })
    }
  }
  return { s, rows }
}
const [n = 60, seasons = 5] = process.argv.slice(2).map(Number)
if (process.argv[1]?.endsWith('econ.play.ts')) for (const [name, b] of Object.entries(BOTS)) {
  const all = Array.from({ length: n }, (_, i) => play(i + 1, b, seasons)), mean = (k: keyof Row, j: number) => (all.reduce((a, x) => a + (x.rows[j]?.[k] ?? NaN), 0) / n).toFixed(1)
  console.log(name, Array.from({ length: seasons }, (_, j) => `\n   ${j}: ${mean('days', j)}日 残り${mean('coins', j)}枚 借り${mean('debt', j)} 施設Lv${mean('site', j)} 支え手${mean('backers', j)} 隣の町${mean('near', j)} 印${mean('won', j)} 来店${mean('folk', j)}/${mean('suits', j)} | ${(['cafe', 'gift', 'thanks', 'lent', 'adopt', 'ware', 'make', 'grant', 'aid', 'food', 'rent', 'wage', 'vet', 'made'] as const).map((k) => `${k} ${mean(k, j)}`).join(' ')}`).join(''))
}
