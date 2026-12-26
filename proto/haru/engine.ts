// 試作「春だけの五匹」の決まり。画面から切り離してある。同じ春で同じ選び方なら、同じ結果になる
import { BACK, CALL, CAT_IDS, CATS, FAMILY_IDS, FEAR_IDS, FIXED, FOUND, HOMES, LIKE_IDS, NIGHT_OK, NIGHT_SHY, OPEN, ROOM_IDS, ROOMS, SHY, SHY_PLACE, type Cat, type Family, type Fear, type Helper, type Like, type Prep, type Room } from './data.ts'

export const DAYS = 10
/** 会いに来てもらえる慣れ方 */
export const READY = 4
export type Settle = 'ok' | 'soft' | 'hard'
export interface Trial { family: Family; prep: Prep | null; day: number; state: Settle; fixed: boolean; asked: boolean; end: 'fit' | 'prep' | 'slow' | null }
export interface Log { day: number; where: string; has: Fear[]; calm: boolean; text: string; near: boolean }
export interface Life { at: 'coming' | 'here' | 'trial' | 'home'; room: Room; since: number; trust: number; seen: number; guess: { fear: Fear | null; like: Like | null }; log: Log[]; trial: Trial | null; tried: Family[] }
export type Scene =
  | { k: 'sit'; cat: Cat; calm: boolean; text: string }
  | { k: 'talk'; family: Family }
  | { k: 'meet'; cat: Cat; family: Family; prep: Prep | null }
  | { k: 'visit'; cat: Cat; family: Family; how: Settle; text: string }
export interface Spring { v: 1; seed: number; day: number; slot: 0 | 1; phase: 'day' | 'night' | 'end'; cats: Record<Cat, Life>; talked: Family[]; help: Record<Helper, Cat | null>; scene: Scene | null; report: { cat: Cat; text: string; calm: boolean | null }[]; news: string[]; count: { sit: number; talk: number; meet: number; visit: number; skip: number } }
export type Act =
  | { t: 'sit'; cat: Cat } | { t: 'talk'; family: Family } | { t: 'meet'; cat: Cat; family: Family; prep: Prep | null } | { t: 'visit'; cat: Cat; fix: Fear }
  | { t: 'wait'; cat: Cat } | { t: 'fetch'; cat: Cat } | { t: 'skip' } | { t: 'next' }
  | { t: 'move'; cat: Cat; room: Room } | { t: 'help'; who: Helper; cat: Cat | null } | { t: 'sleep' }
  | { t: 'guess'; cat: Cat; fear?: Fear | null; like?: Like | null }

const rolls = (seed: number) => { let a = seed * 7919 + 17; return (n: number) => { a = (a + 0x6d2b79f5) | 0; let x = Math.imul(a ^ (a >>> 15), a | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) % n } }
/** この春の、五匹の本当のところ。四つの理由は必ず一度は出て、一つだけ二匹が同じになる */
export function truth(seed: number): Record<Cat, { fear: Fear; like: Like }> {
  const roll = rolls(seed)
  const deal = <T,>(ids: T[]): T[] => { const all = [...ids, ids[roll(ids.length)]]; for (let i = all.length - 1; i > 0; i--) { const j = roll(i + 1); [all[i], all[j]] = [all[j], all[i]] } return all }
  const fears = deal(FEAR_IDS), likes = deal(LIKE_IDS)
  return Object.fromEntries(CAT_IDS.map((c, i) => [c, { fear: fears[i], like: likes[i] }])) as Record<Cat, { fear: Fear; like: Like }>
}

export function start(seed: number): Spring {
  const first: Room[] = ['desk', 'hall', 'window', 'back', 'back']
  return { v: 1, seed, day: 0, slot: 0, phase: 'night', talked: [], help: { kinoshita: null, daniel: null }, scene: null, report: [], news: [], count: { sit: 0, talk: 0, meet: 0, visit: 0, skip: 0 },
    cats: Object.fromEntries(CAT_IDS.map((c, i) => [c, { at: CATS[c].day ? 'coming' : 'here', room: first[i], since: 1, trust: 0, seen: 0, guess: { fear: null, like: null }, log: [], trial: null, tried: [] } satisfies Life])) as unknown as Record<Cat, Life> }
}

export const here = (s: Spring) => CAT_IDS.filter((c) => s.cats[c].at === 'here')
export const inRoom = (s: Spring, r: Room) => here(s).filter((c) => s.cats[c].room === r)
export const stageOf = (l: Life) => (l.trust >= READY ? 3 : l.trust >= 2 ? 2 : l.trust ? 1 : 0)
/** 猫が今、何に落ち着かないか。落ち着いていれば null */
export function upset(s: Spring, c: Cat): 'room' | 'daniel' | 'place' | null {
  const l = s.cats[c], { fear } = truth(s.seed)[c]
  if (ROOMS[l.room].has.includes(fear)) return 'room'
  if (s.help.daniel === c && (fear === 'people' || fear === 'noise')) return 'daniel'
  return fear === 'place' && s.day < l.since + 2 ? 'place' : null
}
/** そばにいて見えること */
function look(s: Spring, c: Cat): { text: string; calm: boolean } {
  const l = s.cats[c], t = truth(s.seed)[c], why = upset(s, c), of = (x: string[]) => x[l.seen % x.length]
  if (!why) return { calm: true, text: of(OPEN[t.like]) }
  return { calm: false, text: of(why === 'place' ? SHY_PLACE : SHY[why === 'daniel' ? 'daniel' : l.room as 'desk'][t.fear]!) }
}
const has = (s: Spring, c: Cat): Fear[] => [...new Set([...ROOMS[s.cats[c].room].has, ...(s.help.daniel === c ? ['people', 'noise'] as Fear[] : [])])]
const whereOf = (s: Spring, c: Cat) => ROOMS[s.cats[c].room].name + (s.help.daniel === c ? '、ダニエルさんと' : '')

/** 今、返事を待っている家族 */
export const letters = (s: Spring) => FAMILY_IDS.filter((f) => HOMES[f].from <= s.day && s.day <= HOMES[f].until && !CAT_IDS.some((c) => s.cats[c].trial?.family === f || s.cats[c].tried.includes(f)))
/** 今朝、電話のあった猫 */
export const calls = (s: Spring) => (s.phase === 'day' && !s.scene ? CAT_IDS.filter((c) => { const t = s.cats[c].trial; return s.cats[c].at === 'trial' && !!t && t.state !== 'ok' && !t.asked && s.day >= t.day + 2 }) : [])
export const callText = (s: Spring, c: Cat) => CALL[truth(s.seed)[c].fear]
/** 支度の選び方は、見立てから出る。見立てがなければ、選べない */
export const prepsFor = (s: Spring, c: Cat): Prep[] => [s.cats[c].guess.fear, s.cats[c].guess.like].filter((x) => x !== null)
/** 話を聞いてあれば、変えられないことは先に分かる */
export const cannot = (s: Spring, f: Family, p: Prep) => s.talked.includes(f) && HOMES[f].fixed === p
export const canMeet = (s: Spring, c: Cat) => s.cats[c].at === 'here' && s.cats[c].trust >= READY

function settle(s: Spring, c: Cat, f: Family, prep: Prep | null): Settle {
  const { fear } = truth(s.seed)[c]
  if (HOMES[f].fixed === fear) return 'hard'
  return (fear === 'place' || HOMES[f].soft === fear) && prep !== fear ? 'soft' : 'ok'
}
/** 空いている部屋。五匹に五つの寝床があるので、必ずある */
const free = (s: Spring): Room => (['back', 'hall', 'window', 'desk'] as Room[]).find((r) => inRoom(s, r).length < ROOMS[r].beds)!
const edit = (s: Spring, c: Cat, x: Partial<Life>): Spring => ({ ...s, cats: { ...s.cats, [c]: { ...s.cats[c], ...x } } })
const trial = (s: Spring, c: Cat, x: Partial<Trial>): Spring => edit(s, c, { trial: { ...s.cats[c].trial!, ...x } })
function comeBack(s: Spring, c: Cat): Spring {
  const l = s.cats[c], f = l.trial!.family, t = truth(s.seed)[c]
  return edit({ ...s, news: [...s.news, `${CATS[c].name}が、${HOMES[f].name}の家から戻った。${BACK[t.fear]}`] }, c, { at: 'here', room: free(s), since: s.day, trial: null, tried: [...l.tried, f], log: [...l.log, { day: s.day, where: `${HOMES[f].name}の家`, has: [], calm: false, text: BACK[t.fear], near: true }] })
}
const note = (s: Spring, c: Cat, text: string, calm: boolean, near: boolean): Spring => edit(s, c, { log: [...s.cats[c].log, { day: s.day, where: whereOf(s, c), has: has(s, c), calm, text, near }] })

function evening(s0: Spring): Spring {
  let s: Spring = { ...s0, phase: 'night', scene: null, report: [] }
  for (const c of here(s)) {
    const l = s.cats[c], calm = !upset(s, c), { like } = truth(s.seed)[c]
    let up = calm ? 1 : 0, text = calm ? NIGHT_OK[Math.min(3, stageOf({ ...l, trust: l.trust + 1 }))] : NIGHT_SHY[l.room]
    if (s.help.daniel === c) { if (calm) { up += like === 'play' ? 2 : 1; text = like === 'play' ? 'ダニエルさんと、夕方まで遊んでいた。羽根を、一本だめにした。' : 'ダニエルさんの歌を、そばで聞いていた。遊びには、あまり乗らなかった。' } else text = 'ダニエルさんが来ている間、箱から出なかった。' }
    s = note(s, c, text, calm, false)
    if (s.help.kinoshita === c) {
      const seen = look(s, c)
      text += `\n木下さん「${seen.text.replace(/。$/, '')}」`
      s = edit(note(s, c, seen.text, seen.calm, true), c, { seen: l.seen + 1 })
      if (calm) up += 1
    }
    s = edit(s, c, { trust: l.trust + up })
    s = { ...s, report: [...s.report, { cat: c, text, calm }] }
  }
  for (const c of CAT_IDS) if (s.cats[c].at === 'coming' && CATS[c].day === s.day) { s = edit(s, c, { room: free(s) }); s = edit(s, c, { at: 'here', since: s.day + 1 }); s = { ...s, report: [...s.report, { cat: c, text: `今日、来た。${CATS[c].came}`, calm: null }] } }
  return s.day >= DAYS ? finish(s) : s
}
/** 春の終わり。まだ途中の家も、このまま夏へ続く */
function finish(s: Spring): Spring { return { ...s, phase: 'end', scene: null } }

function morning(s0: Spring): Spring {
  let s: Spring = { ...s0, day: s0.day + 1, slot: 0, phase: 'day', news: [], report: [] }
  for (const c of CAT_IDS) {
    const t = s.cats[c].trial
    if (s.cats[c].at !== 'trial' || !t) continue
    if (t.state === 'hard' && t.asked && s.day >= t.day + 4) s = comeBack(s, c)
    else if (t.end && s.day >= t.day + 3) s = { ...edit(s, c, { at: 'home' }), news: [...s.news, `${CATS[c].name}が、${HOMES[t.family].name}の家族になった。`] }
  }
  return s
}
const spend = (s: Spring): Spring => (s.slot === 0 ? { ...s, slot: 1, scene: null } : evening(s))

/** できない手は、元の状態をそのまま返す */
export function act(s: Spring, a: Act): Spring {
  if (a.t === 'guess') return edit(s, a.cat, { guess: { fear: a.fear === undefined ? s.cats[a.cat].guess.fear : a.fear, like: a.like === undefined ? s.cats[a.cat].guess.like : a.like } })
  if (s.phase === 'night') {
    if (a.t === 'sleep') return morning(s)
    if (a.t === 'help') { const other: Helper = a.who === 'daniel' ? 'kinoshita' : 'daniel'; return a.cat && s.cats[a.cat].at !== 'here' ? s : { ...s, help: { ...s.help, [a.who]: a.cat, ...(a.cat && s.help[other] === a.cat ? { [other]: null } : {}) } } }
    if (a.t === 'move') {
      const l = s.cats[a.cat]
      if (l.at !== 'here' || l.room === a.room) return s
      const full = inRoom(s, a.room).length >= ROOMS[a.room].beds ? inRoom(s, a.room)[0] : null, since = s.day + 1
      const moved = full ? edit(s, full, { room: l.room, since }) : s
      return edit(moved, a.cat, { room: a.room, since })
    }
    return s
  }
  if (s.phase !== 'day') return s
  if (s.scene) return a.t === 'next' ? spend(s) : s
  const count = (k: keyof Spring['count']) => ({ count: { ...s.count, [k]: s.count[k] + 1 } })
  if (a.t === 'wait' || a.t === 'fetch' || a.t === 'visit') {
    const t = s.cats[a.cat].trial
    if (!calls(s).includes(a.cat) || !t) return s
    if (a.t === 'fetch') return comeBack(s, a.cat)
    if (a.t === 'wait') return trial(s, a.cat, { asked: true, end: t.state === 'soft' ? 'slow' : null })
    const right = truth(s.seed)[a.cat].fear === a.fix, how: Settle = t.state === 'hard' ? 'hard' : right ? 'ok' : 'soft'
    const next = trial(s, a.cat, { asked: true, fixed: true, state: how, end: how === 'ok' ? 'prep' : how === 'soft' ? 'slow' : null })
    return { ...next, ...count('visit'), scene: { k: 'visit', cat: a.cat, family: t.family, how, text: FIXED[how] } }
  }
  if (calls(s).length) return s
  if (a.t === 'skip') return spend({ ...s, ...count('skip') })
  if (a.t === 'sit') {
    if (s.cats[a.cat].at !== 'here') return s
    const seen = look(s, a.cat), l = s.cats[a.cat], n = note(s, a.cat, seen.text, seen.calm, true)
    return { ...edit(n, a.cat, { seen: l.seen + 1, trust: l.trust + (seen.calm ? 1 : 0) }), ...count('sit'), scene: { k: 'sit', cat: a.cat, ...seen } }
  }
  if (a.t === 'talk') return letters(s).includes(a.family) && !s.talked.includes(a.family) ? { ...s, ...count('talk'), talked: [...s.talked, a.family], scene: { k: 'talk', family: a.family } } : s
  if (a.t === 'meet') {
    if (!canMeet(s, a.cat) || !letters(s).includes(a.family) || (a.prep && (!prepsFor(s, a.cat).includes(a.prep) || cannot(s, a.family, a.prep)))) return s
    const state = settle(s, a.cat, a.family, a.prep), { fear } = truth(s.seed)[a.cat]
    const help = { ...s.help }
    for (const k of ['kinoshita', 'daniel'] as Helper[]) if (help[k] === a.cat) help[k] = null
    return { ...edit(s, a.cat, { at: 'trial', trial: { family: a.family, prep: a.prep, day: s.day, state, fixed: false, asked: false, end: state === 'ok' ? (a.prep === fear ? 'prep' : 'fit') : null } }), ...count('meet'), help, scene: { k: 'meet', cat: a.cat, family: a.family, prep: a.prep } }
  }
  return s
}

const KEY = 'hogineko-haru:v1'
interface Store { now: Spring | null; past: Spring | null }
/** past は、同じ春を前に遊んだ時の終わり。並べて見せる */
export function load(): Store {
  try {
    const x = JSON.parse(localStorage.getItem(KEY) ?? '') as Store
    const ok = (s: Spring | null) => (s?.v === 1 && CAT_IDS.every((c) => s.cats?.[c] && ROOM_IDS.includes(s.cats[c].room)) ? s : null)
    return { now: ok(x.now), past: ok(x.past) }
  } catch { return { now: null, past: null } }
}
export function save(x: Store): void { try { localStorage.setItem(KEY, JSON.stringify(x)) } catch { /* 記録を残せない環境でも、遊べる */ } }

/** 終わりの、一匹の行き先。fit は苦手がもともと無い家、prep は支度で合わせた家 */
export const lifeOf = (family: Family, like: Like, liked: boolean) => (liked ? HOMES[family].life[like] : FOUND[like])
export function endOf(s: Spring, c: Cat): { how: 'fit' | 'prep' | 'slow' | 'trial' | 'here'; family: Family | null; like: Like; fear: Fear; prep: Prep | null; /** 好きなことが、その家にある */ liked: boolean } {
  const l = s.cats[c], t = truth(s.seed)[c], x = l.trial
  return { ...t, family: x?.family ?? null, prep: x?.prep ?? null, liked: !!x && (HOMES[x.family].gives.includes(t.like) || x.prep === t.like), how: l.at === 'home' && x?.end ? x.end : x ? 'trial' : 'here' }
}
