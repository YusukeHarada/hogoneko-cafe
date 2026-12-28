// 小さな効果音。音の素材は使わず、その場で鳴らす
const KEY = 'hogineko-cafe:sound'
let on = (() => { try { return localStorage.getItem(KEY) !== 'off' } catch { return true } })()
let ctx: AudioContext | null = null
export const soundOn = (): boolean => on
export function setSound(next: boolean): void { on = next; try { localStorage.setItem(KEY, next ? 'on' : 'off') } catch { /* 残せない環境では、この間だけ */ } if (next) play('next') }

/** 高さ（Hz）、始まり（秒）、長さ（秒）、大きさ */
type Tone = [hz: number, at: number, len: number, vol: number]
const TUNES = {
  tap: [[520, 0, .07, .05]],
  next: [[660, 0, .06, .035]],
  good: [[523, 0, .16, .05], [659, .1, .16, .05], [784, .2, .32, .05]],
  soft: [[392, 0, .18, .04], [349, .13, .26, .035]],
  morning: [[784, 0, .2, .035], [988, .15, .2, .035], [1175, .3, .45, .03]],
  night: [[523, 0, .35, .035], [392, .28, .4, .035], [330, .6, .7, .03]],
} satisfies Record<string, Tone[]>
export type Sound = keyof typeof TUNES
function ring(tones: Tone[]): void {
  if (!on || typeof AudioContext === 'undefined') return
  try {
    ctx ??= new AudioContext()
    if (ctx.state === 'suspended') void ctx.resume()
    for (const [hz, at, len, vol] of tones) {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at + .01
      o.type = 'triangle'; o.frequency.value = hz
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len)
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len + .02)
    }
  } catch { /* 音が出せなくても、遊べる */ }
}
export const play = (k: Sound): void => ring(TUNES[k])
/** 話す人ごとに、声の高さが変わる */
export function voice(who: string): void {
  let n = 0
  for (const c of who) n = (n * 31 + c.codePointAt(0)!) % 997
  const base = 300 + (n % 8) * 38
  ring([0, 1, 2].map((i): Tone => [base * [1, 1.12, .94][(n + i) % 3], i * .075, .07, .03]))
}
