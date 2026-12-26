// 試作を自動で遊ばせる。考える側も、画面に出る言葉だけを読む。本当の答えは見ない
import { CALL, CAT_IDS, FEAR_IDS, HOMES, LIKE_IDS, OPEN, ROOM_IDS, ROOMS, SHY, SHY_PLACE, BACK, type Cat, type Family, type Fear, type Like, type Prep } from '../proto/haru/data.ts'
import { act, calls, callText, cannot, canMeet, here, letters, prepsFor, start, type Act, type Spring } from '../proto/haru/engine.ts'

export type Way = 'think' | 'fit' | 'fast' | 'half' | 'none' | 'random'
const fearIn = (text: string): Fear | null => {
  for (const place of Object.values(SHY)) for (const f of FEAR_IDS) if (place[f]?.includes(text)) return f
  return SHY_PLACE.includes(text) ? 'place' : (Object.keys(BACK) as Fear[]).find((f) => BACK[f] === text) ?? null
}
const likeIn = (text: string): Like | null => LIKE_IDS.find((l) => OPEN[l].includes(text)) ?? null
/** 覚え書きから言えること。近くで見た言葉と、落ち着いていた部屋からの消去 */
export function read(s: Spring, c: Cat): { fear: Fear | null; like: Like | null; left: Fear[] } {
  let left = [...FEAR_IDS], fear: Fear | null = null, like: Like | null = null
  for (const x of s.cats[c].log) { if (x.near) { fear ??= fearIn(x.text); like ??= likeIn(x.text) } if (x.calm) left = left.filter((f) => !x.has.includes(f)) }
  if (left.length === 1) fear ??= left[0]
  return { fear, like, left: fear ? [fear] : left }
}
const rnd = (seed: number) => { let a = seed + 99; return (n: number) => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return Math.floor((a / 2 ** 32) * n) } }

export function play(seed: number, way: Way, luck = 0): Spring {
  let s = start(seed)
  const r = rnd(seed * 1000 + luck), any = <T,>(x: T[]) => x[r(x.length)]
  const go = (a: Act) => { s = act(s, a) }
  for (let guard = 0; s.phase !== 'end' && guard < 400; guard++) {
    if (way === 'random') for (const c of here(s)) if (r(4) === 0) go({ t: 'guess', cat: c, fear: any(FEAR_IDS), like: any(LIKE_IDS) })
    if (way !== 'random' && way !== 'none') for (const c of here(s)) { const k = read(s, c); go({ t: 'guess', cat: c, fear: k.fear, like: k.like }) }
    if (s.phase === 'night') {
      if (way === 'random') { for (const c of here(s)) if (r(3) === 0) go({ t: 'move', cat: c, room: any(ROOM_IDS) }); go({ t: 'help', who: 'daniel', cat: any(here(s)) ?? null }); go({ t: 'help', who: 'kinoshita', cat: any(here(s)) ?? null }) }
      else if (way !== 'none' && way !== 'half') {
        const all = here(s), known = (c: Cat) => read(s, c)
        // 苦手の分かった猫を、それの無い部屋へ。みんなの収まりが一番よい並べ方を選ぶ
        const cost = (x: Spring) => all.reduce((n, c) => n + (ROOMS[x.cats[c].room].has.some((f) => known(c).fear === f) ? 9 : 0) + (known(c).fear === 'place' && x.cats[c].room !== s.cats[c].room ? 9 : 0) + (x.cats[c].room !== s.cats[c].room ? 1 : 0), 0)
        for (let i = 0; i < 6; i++) { let best = s, low = cost(s); for (const c of all) for (const room of ROOM_IDS) { const x = act(s, { t: 'move', cat: c, room }); if (cost(x) < low) { best = x; low = cost(x) } } if (best === s) break; s = best }
        go({ t: 'help', who: 'kinoshita', cat: all.find((c) => !known(c).fear) ?? all.find((c) => !known(c).like) ?? all.find((c) => s.cats[c].trust < 4) ?? null })
        const rest = all.filter((c) => s.help.kinoshita !== c && s.cats[c].trust < 4 && ['cats', 'place'].includes(known(c).fear ?? ''))
        go({ t: 'help', who: 'daniel', cat: rest.find((c) => known(c).like === 'play') ?? rest[0] ?? null })
      }
      go({ t: 'sleep' }); continue
    }
    if (s.scene) { go({ t: 'next' }); continue }
    const call = calls(s)[0]
    if (call) {
      if (way === 'random') go(any<Act>([{ t: 'visit', cat: call, fix: any(FEAR_IDS) }, { t: 'wait', cat: call }, { t: 'fetch', cat: call }]))
      else if (way === 'none') go({ t: 'wait', cat: call })
      else { const f = FEAR_IDS.find((x) => CALL[x] === callText(s, call))!; go(HOMES[s.cats[call].trial!.family].fixed === f ? { t: 'fetch', cat: call } : { t: 'visit', cat: call, fix: f }) }
      continue
    }
    const ready = CAT_IDS.filter((c) => canMeet(s, c)), open = letters(s)
    if (way === 'random') {
      const list: Act[] = [...here(s).map((cat): Act => ({ t: 'sit', cat })), ...open.filter((f) => !s.talked.includes(f)).map((family): Act => ({ t: 'talk', family })), ...ready.flatMap((cat) => open.map((family): Act => { const p = [...prepsFor(s, cat).filter((x) => !cannot(s, family, x)), null] as (Prep | null)[]; return { t: 'meet', cat, family, prep: any(p) } }))]
      go(list.length ? any(list) : { t: 'skip' }); continue
    }
    // そこそこ考える側。近くで見て見立ては書くが、部屋は動かさず、家の話も聞かず、手紙の順に送り出す
    if (way === 'half') { const c = ready.find((x) => read(s, x).fear || read(s, x).like) ?? (s.day > 6 ? ready[0] : undefined), k = c && read(s, c), p = k && (k.fear ?? k.like); go(c && open.length ? { t: 'meet', cat: c, family: open.find((f) => HOMES[f].fixed !== k!.fear) ?? open[0], prep: p ?? null } : here(s).length ? { t: 'sit', cat: here(s)[(s.day + s.slot) % here(s).length] } : { t: 'skip' }); continue }
    if (way === 'none') { go(ready.length && open.length ? { t: 'meet', cat: ready[0], family: open[0], prep: null } : here(s).length ? { t: 'sit', cat: here(s)[(s.day + s.slot) % here(s).length] } : { t: 'skip' }); continue }
    // 考える側。think は好きなことの合う家、fit は苦手の無い家、fast は早さを大事にする
    const score = (c: Cat, f: Family) => { const k = read(s, c), h = HOMES[f]; if (k.fear && h.fixed === k.fear) return -9; const bare = !(k.fear === 'place' || (h.soft === k.fear)); return (way === 'think' ? (k.like && h.gives.includes(k.like) ? 5 : 0) + (bare ? 1 : 0) : (bare ? 5 : 0) + (k.like && h.gives.includes(k.like) ? 1 : 0)) - (way === 'fast' ? 0 : FAMILY_LATE(f)) }
    const FAMILY_LATE = (_: Family) => 0
    const pairs = ready.flatMap((c) => open.map((f) => ({ c, f, n: score(c, f) }))).filter((x) => x.n > -5).sort((a, b) => b.n - a.n)
    const best = pairs[0]
    if (best && (way === 'fast' || best.n >= 5 || s.day >= 7)) {
      if (!s.talked.includes(best.f) && way !== 'fast' && s.day < 8 && read(s, best.c).fear !== 'place') { go({ t: 'talk', family: best.f }); continue }
      const k = read(s, best.c), h = HOMES[best.f], prep: Prep | null = k.fear && (k.fear === 'place' || h.soft === k.fear) ? k.fear : k.like && !h.gives.includes(k.like) ? k.like : null
      go({ t: 'meet', cat: best.c, family: best.f, prep: prep && prepsFor(s, best.c).includes(prep) ? prep : null }); continue
    }
    const near = here(s).sort((a, b) => Number(!!read(s, a).fear) - Number(!!read(s, b).fear) || Number(s.cats[a].trust >= 4) - Number(s.cats[b].trust >= 4) || s.cats[b].trust - s.cats[a].trust)[0]
    const ask = open.find((f) => !s.talked.includes(f))
    go(near && !(s.cats[near].trust >= 4 && read(s, near).like && ask) ? { t: 'sit', cat: near } : ask ? { t: 'talk', family: ask } : { t: 'skip' })
  }
  return s
}
