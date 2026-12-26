import { CAT_IDS, FAMILIES, LAST, SHOP_IDS } from './data.ts'
import { noSite, noTeam, type Letter, type Life, type Loop } from './engine.ts'
import { BUILD, BUILD_IDS, JOBS, STAFF_IDS } from './staff.ts'

const PLACES = ['wait', 'foster', 'cell', 'hall', 'trial', 'home'], PHASES = ['day', 'evening', 'end'], KINDS = ['stay', 'fetch', 'vet', 'meet', 'cafe', 'fair']
/** 前の版の記録に、手伝う人と、敷地のことを足す。すでに来ている人は、そのまま働く */
export const withTeam = (s: Loop): Loop => (s && typeof s === 'object' ? { ...s, team: { ...noTeam(), ...s.team, picked: s.team?.picked ?? true }, site: s.site ?? noSite(), chill: s.chill ?? -1, goods: { ...s.goods, town: s.goods?.town ?? 0 } } : s)
const validSite = (x: Loop['site']) => !!x && BUILD_IDS.every((b) => Number.isInteger(x.built?.[b]) && x.built[b] >= 0 && x.built[b] <= BUILD[b].prices.length) && (x.now === null || (BUILD_IDS.includes(x.now.what) && Number.isInteger(x.now.until)))
const validTeam = (t: Loop['team']) => !!t && Number.isInteger(t.paid) && Array.isArray(t.report) && Array.isArray(t.mine) && Array.isArray(t.asked)
  && Object.entries(t.staff).every(([k, h]) => (STAFF_IDS as string[]).includes(k) && [h.duty, h.today ?? 'off'].every((j) => j === 'off' || JOBS.includes(j)) && Object.entries(h.done).every(([j, n]) => (JOBS as string[]).includes(j) && Number.isInteger(n)))
/** 施設の一日の記録が、読めるものか */
export function validLoop(s: Loop | null | undefined): boolean {
  const int = (...x: unknown[]) => x.every(Number.isInteger)
  const letter = (l: Letter) => l.family in FAMILIES && CAT_IDS.includes(l.cat) && int(l.day)
  return !!s && s.v === 2 && int(s.seed, s.day, s.coins, s.used, s.calls, s.called, s.fairs, s.season, s.overs, s.chill) && s.season >= 0 && s.season <= LAST && s.starts.length === s.season + 1 && int(...s.starts)
    && (s.over === null || (CAT_IDS.includes(s.over.cat) && !!s.cats[s.over.cat]?.family && int(s.over.until))) && PHASES.includes(s.phase) && (s.scene === null || KINDS.includes(s.scene.k))
    && (Object.entries(s.cats) as [string, Life][]).every(([c, l]) => (CAT_IDS as string[]).includes(c) && PLACES.includes(l.at) && int(l.since, l.came, l.stage, l.grew, l.rest, l.spot) && l.stage >= 0 && l.stage <= 3 && Array.isArray(l.tried) && (!['trial', 'home'].includes(l.at) || l.family! in FAMILIES))
    && [s.letters, s.later].every((x) => x.every(letter)) && [s.guests, s.friends].every((x) => x.every((f) => f in FAMILIES))
    && SHOP_IDS.every((g) => int(s.goods[g])) && Array.isArray(s.notes) && Array.isArray(s.mail) && validTeam(s.team) && validSite(s.site)
}
