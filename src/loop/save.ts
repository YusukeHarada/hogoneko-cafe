import { ASKS } from './visit.ts'
import { CAT_IDS, FAMILIES, LAST, SHOP_IDS } from './data.ts'
import { noBooks, noCivic, noSite, noTeam, type Letter, type Life, type Loop } from './engine.ts'
import { ACT_IDS, ROUNDS } from './civic.ts'
import { BUILD, BUILD_IDS, JOBS, MINE, STAFF_IDS } from './staff.ts'

const PLACES = ['wait', 'foster', 'cell', 'hall', 'branch', 'trial', 'home'], PHASES = ['day', 'evening', 'end'], KINDS = ['stay', 'fetch', 'vet', 'meet', 'cafe', 'fair', 'civic', 'visit']
/** 前の版の記録に、手伝う人と、敷地のことを足す。すでに来ている人は、そのまま働く */
export const withTeam = (s: Loop): Loop => (s && typeof s === 'object' ? { ...s, me: { ...noBooks().me, ...s.me }, debt: s.debt ?? 0, today: s.today ?? {}, book: s.book ?? {}, team: { ...noTeam(), ...s.team, picked: s.team?.picked ?? true }, site: { ...noSite(), ...s.site, built: { ...noSite().built, ...s.site?.built } }, civic: s.civic ?? noCivic(), did: { ...s.did, civic: s.did?.civic ?? 0, visit: s.did?.visit ?? 0 }, chill: s.chill ?? -1, goods: { ...s.goods, town: s.goods?.town ?? 0, stock: s.goods?.stock ?? 0, seat: s.goods?.seat ?? 0 } } : s)
const validSite = (x: Loop['site']) => !!x && BUILD_IDS.every((b) => Number.isInteger(x.built?.[b]) && x.built[b] >= 0 && x.built[b] <= BUILD[b].prices.length) && (x.now === null || (BUILD_IDS.includes(x.now.what) && Number.isInteger(x.now.until)))
const validCivic = (x: Loop['civic']) => !!x && ACT_IDS.every((a) => Array.isArray(x.chose?.[a]) && x.chose[a].length <= ROUNDS && x.chose[a].every((p) => p === 0 || p === 1) && Number.isInteger(x.last?.[a])) && (x.echo === null || (ACT_IDS.includes(x.echo.act) && x.echo.round < x.chose[x.echo.act].length && Number.isInteger(x.echo.day))) && (x.news === null || typeof x.news === 'string')
const validTeam = (t: Loop['team']) => !!t && Number.isInteger(t.paid) && Array.isArray(t.report) && Array.isArray(t.mine) && Array.isArray(t.asked)
  && Object.entries(t.staff).every(([k, h]) => (STAFF_IDS as string[]).includes(k) && [h.duty, h.today ?? 'off'].every((j) => j === 'off' || JOBS.includes(j)) && Object.entries(h.done).every(([j, n]) => (JOBS as string[]).includes(j) && Number.isInteger(n)))
/** 施設の一日の記録が、読めるものか */
export function validLoop(s: Loop | null | undefined): boolean {
  const int = (...x: unknown[]) => x.every(Number.isInteger)
  const letter = (l: Letter) => l.family in FAMILIES && CAT_IDS.includes(l.cat) && int(l.day)
  return !!s && s.v === 2 && int(s.seed, s.day, s.coins, s.used, s.calls, s.called, s.fairs, s.season, s.overs, s.chill, s.debt) && s.debt >= 0 && !!s.me && MINE.every((m) => int(s.me[m])) && !!s.today && !!s.book && s.season >= 0 && s.season <= LAST && s.starts.length === s.season + 1 && int(...s.starts)
    && (s.over === null || (CAT_IDS.includes(s.over.cat) && !!s.cats[s.over.cat]?.family && int(s.over.until))) && PHASES.includes(s.phase) && (s.scene === null || KINDS.includes(s.scene.k))
    && (Object.entries(s.cats) as [string, Life][]).every(([c, l]) => (CAT_IDS as string[]).includes(c) && PLACES.includes(l.at) && int(l.since, l.came, l.stage, l.grew, l.rest, l.spot) && l.stage >= 0 && l.stage <= 3 && Array.isArray(l.tried) && (!l.told || (!!ASKS[l.told.ask] && [0, 1].includes(l.told.pick))) && (!['trial', 'home'].includes(l.at) || l.family! in FAMILIES))
    && [s.letters, s.later].every((x) => x.every(letter)) && [s.guests, s.friends].every((x) => x.every((f) => f in FAMILIES))
    && SHOP_IDS.every((g) => int(s.goods[g])) && Array.isArray(s.notes) && Array.isArray(s.mail) && validTeam(s.team) && validSite(s.site) && validCivic(s.civic)
}
