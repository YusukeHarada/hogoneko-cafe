import { ASKS } from './visit.ts'
import { AIM } from './aims.ts'
import { CAT_IDS, FAMILIES, FINALE, LAST, SHOP, SHOP_IDS, SLOTS, WAYS } from './data.ts'
import { lentPay, nextPrep, noBooks, noCivic, noFunds, noSite, noTeam, type Letter, type Life, type Loop } from './engine.ts'
import { TOPICS } from './more.ts'
import { ACT_IDS, ROUNDS } from './civic.ts'
import { isExtra } from './near.ts'
import { WARE } from './funds.ts'
import { PLAN_COST, PLAN_IDS } from './plans.ts'
import { BUILD, BUILD_IDS, JOBS, MINE, STAFF, STAFF_IDS, type Job } from './staff.ts'

const PLACES = ['wait', 'foster', 'cell', 'hall', 'branch', 'trial', 'home'], PHASES = ['day', 'evening', 'end'], KINDS = ['stay', 'fetch', 'vet', 'meet', 'cafe', 'fair', 'civic', 'visit', 'send']
/** 前の版の記録に、手伝う人と、敷地のことを足す。すでに来ている人は、そのまま働く */
export const withTeam = (was: Loop): Loop => { const s = filled(was); return s && !was.book && Number.isInteger(s.season) && Array.isArray(s.starts) ? welcome(s) : s }
/** お金と腕前の決まりができる前の記録。次の季節の支度は、町の人が一度だけ用意してくれる。覚えた仕事は、前と同じだけできる */
function welcome(s: Loop): Loop {
  const lent = s.phase === 'end' ? lentPay(s) : 0, gift = nextPrep(s)
  const staff = Object.fromEntries(Object.entries(s.team.staff).map(([w, h]) => [w, { ...h, done: Object.fromEntries((Object.entries(h.done) as [Job, number][]).map(([j, n]) => { const { can, learn, wage } = STAFF[w as keyof typeof STAFF], alone = wage ? 2 : 3; return [j, can.includes(j) || !learn.includes(j) ? n : n >= alone + 6 ? Math.max(n, 11) : n >= alone ? Math.max(n, 5) : n] })) }]))
  return { ...s, coins: s.coins + lent + gift, book: { ...(lent ? { lent } : {}), ...(gift ? { gift } : {}) }, team: { ...s.team, staff } }
}
const filled = (s: Loop): Loop => (s && typeof s === 'object' ? { ...s, me: { ...noBooks().me, ...s.me }, debt: s.debt ?? 0, today: s.today ?? {}, book: s.book ?? {}, team: { ...noTeam(), ...s.team, picked: s.team?.picked ?? true }, site: { ...noSite(), ...s.site, built: { ...noSite().built, ...s.site?.built } }, civic: s.civic ?? noCivic(), did: { ...s.did, civic: s.did?.civic ?? 0, visit: s.did?.visit ?? 0 }, chill: s.chill ?? -1, goods: { ...s.goods, town: s.goods?.town ?? 0, stock: s.goods?.stock ?? 0, seat: s.goods?.seat ?? 0 }, ware: s.ware ?? null, grant: s.grant ?? null, aid: s.aid ?? [], bank: s.bank ?? null, folk: s.folk ?? noFunds().folk, far: s.far ?? [], tally: s.tally ?? noFunds().tally, aim: s.aim ?? null, wins: s.wins ?? [] } : s)
const validSite = (x: Loop['site']) => !!x && BUILD_IDS.every((b) => Number.isInteger(x.built?.[b]) && x.built[b] >= 0 && x.built[b] <= BUILD[b].prices.length) && PLAN_IDS.every((p) => { const q = x.plan?.[p]; return !!q && Number.isInteger(q.n) && q.n >= 0 && q.n <= PLAN_COST.length && (q.way === null ? q.n < 2 : q.way === 0 || q.way === 1) }) && (x.now === null || (([...BUILD_IDS, ...PLAN_IDS] as string[]).includes(x.now.what) && Number.isInteger(x.now.until)))
const validCivic = (x: Loop['civic']) => !!x && ACT_IDS.every((a) => Array.isArray(x.chose?.[a]) && x.chose[a].length <= ROUNDS && x.chose[a].every((p) => p === 0 || p === 1) && Number.isInteger(x.last?.[a])) && (x.echo === null || (ACT_IDS.includes(x.echo.act) && x.echo.round < x.chose[x.echo.act].length && Number.isInteger(x.echo.day))) && (x.news === null || typeof x.news === 'string')
const validTeam = (t: Loop['team']) => !!t && Number.isInteger(t.paid) && Array.isArray(t.report) && Array.isArray(t.mine) && Array.isArray(t.asked)
  && Object.entries(t.staff).every(([k, h]) => (STAFF_IDS as string[]).includes(k) && [h.duty, h.today ?? 'off'].every((j) => j === 'off' || JOBS.includes(j)) && Object.entries(h.done).every(([j, n]) => (JOBS as string[]).includes(j) && Number.isInteger(n)))
/** 施設の一日の記録が、読めるものか */
export function validLoop(s: Loop | null | undefined): boolean {
  const int = (...x: unknown[]) => x.every(Number.isInteger)
  const letter = (l: Letter) => l.family in FAMILIES && CAT_IDS.includes(l.cat) && int(l.day)
  return !!s && s.v === 2 && (s.cast === undefined || (Array.isArray(s.cast) && s.cast.length === FINALE + 1 && s.cast.every((x) => Array.isArray(x) && x.length > 0 && x.every((c) => CAT_IDS.includes(c))))) && int(s.seed, s.day, s.coins, s.used, s.calls, s.called, s.fairs, s.season, s.overs, s.chill, s.debt) && s.debt >= 0 && (s.hand === undefined || int(s.hand)) && !!s.me && MINE.every((m) => int(s.me[m]) && s.me[m] >= 0) && !!s.today && !!s.book && (s.ware === null || (s.ware.k in WARE && int(s.ware.left))) && (s.grant === null || int(s.grant.season, s.grant.day, s.grant.coins)) && (s.bank === null || (int(s.bank.day, s.bank.coins, s.bank.per, s.bank.left) && s.bank.left > 0)) && Array.isArray(s.far) && s.far.every((x) => isExtra(x.cat) && [0, 1].includes(x.pick) && int(x.day, x.season)) && !!s.tally && int(s.tally.care, s.tally.photo) && (s.aim === null || (s.aim.k in AIM && int(s.aim.season, s.aim.base, s.aim.won))) && Array.isArray(s.wins) && s.wins.every((x) => x.k in AIM && int(x.season, x.n) && x.n > 0 && x.n <= 2 && x.season > FINALE && x.season <= LAST) && Array.isArray(s.aid) && int(...s.aid) && !!s.folk && int(s.folk.all, s.folk.suit) && (s.folk.was === null || (Array.isArray(s.folk.was) && int(...s.folk.was))) && s.season >= 0 && s.season <= LAST && s.starts.length === s.season + 1 && int(...s.starts) && s.day >= s.starts[s.season] && s.used >= 0 && s.used <= SLOTS && s.coins >= 0
    && (s.over === null || (CAT_IDS.includes(s.over.cat) && !!s.cats[s.over.cat]?.family && int(s.over.until))) && PHASES.includes(s.phase) && (s.scene === null || KINDS.includes(s.scene.k))
    && (Object.entries(s.cats) as [string, Life][]).every(([c, l]) => (CAT_IDS as string[]).includes(c) && PLACES.includes(l.at) && int(l.since, l.came, l.stage, l.grew, l.rest, l.spot) && l.stage >= 0 && l.stage <= 3 && Array.isArray(l.tried) && (l.gap === undefined || l.gap in TOPICS) && (l.taught === undefined || l.taught in WAYS) && (!l.told || (!!ASKS[l.told.ask] && [0, 1].includes(l.told.pick))) && (!['trial', 'home'].includes(l.at) || l.family! in FAMILIES))
    && [s.letters, s.later].every((x) => x.every(letter)) && [s.guests, s.friends].every((x) => x.every((f) => f in FAMILIES))
    && SHOP_IDS.every((g) => int(s.goods[g]) && s.goods[g] >= 0 && s.goods[g] <= SHOP[g].prices.length) && [s.notes, s.mail].every((x) => Array.isArray(x) && x.every((m) => CAT_IDS.includes(m.cat) && typeof m.text === 'string')) && validTeam(s.team) && validSite(s.site) && validCivic(s.civic)
}
