import { FUR, type Cat } from './data.ts'

/** 抜け毛と毛玉の絵。細い毛を重ねて、その場で描く */
const seq = (seed: number) => { let k = seed; return () => { k = (k * 1103515245 + 12345) % 2147483648; return k / 2147483648 } }
const shade = (hex: string, by: number) => `rgb(${[1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * by)))).join(' ')})`
const canvas = (size: number) => { const c = document.createElement('canvas'); c.width = c.height = size; return c }
const hair = (g: CanvasRenderingContext2D, x: number, y: number, a: number, len: number, bend: number) => {
  g.beginPath(); g.moveTo(x, y)
  g.quadraticCurveTo(x + Math.cos(a) * len * .5, y + Math.sin(a) * len * .5, x + Math.cos(a + bend) * len, y + Math.sin(a + bend) * len)
  g.stroke()
}
const made = new Map<string, string>()
const once = (key: string, draw: () => HTMLCanvasElement) => { const old = made.get(key); if (old) return old; const url = draw().toDataURL(); made.set(key, url); return url }

/** ひとふさの毛。96×96 */
export const tuftArt = (cat: Cat, kind: number): string => once(`${cat}${kind}`, () => {
  const c = canvas(96), g = c.getContext('2d')!, r = seq(kind * 97 + 11)
  g.lineCap = 'round'
  g.shadowColor = 'rgb(50 35 20 / .5)'; g.shadowBlur = 3; g.shadowOffsetY = 2
  for (let i = 0; i < 190; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 21
    if (i === 60) g.shadowColor = 'transparent'
    g.strokeStyle = shade(FUR[cat], .72 + r() * .4 + i / 900); g.lineWidth = 1 + r() * 1.3; g.globalAlpha = .8
    hair(g, 48 + Math.cos(a) * d, 50 + Math.sin(a) * d * .66, a + 1.2 + r() * .9, 9 + r() * 17, 1.3 + r())
  }
  return c
})
/** 毛玉。240×240 の中に、半径100 */
export function ballArt(fur: Partial<Record<Cat, number>>): string {
  const mix = Object.entries(fur) as [Cat, number][], total = mix.reduce((a, [, n]) => a + n, 0)
  return once('ball' + mix.map(([c, n]) => c + Math.round((n / total) * 20)).join(), () => {
    const c = canvas(240), g = c.getContext('2d')!, r = seq(5)
    const pick = () => { let left = r() * total; for (const [k, n] of mix) { left -= n; if (left <= 0) return FUR[k] } return FUR.mugi }
    g.lineCap = 'round'
    g.fillStyle = shade(pick(), .7); g.beginPath(); g.arc(120, 120, 96, 0, 6.3); g.fill()
    for (let i = 0; i < 520; i++) {
      // 同じ猫の毛は、束になって付く
      const a = r() * 6.28, d = Math.sqrt(r()) * 95, x = Math.cos(a) * d, y = Math.sin(a) * d, color = pick(), way = a + 1.57 + (r() - .5) * 1.6
      // 左上が明るい、丸い陰
      const light = 1.05 - ((x + y * 1.5) / 95) * .2 - (d / 95) ** 4 * .16
      for (let j = 0; j < 11; j++) {
        g.strokeStyle = shade(color, light * (.86 + r() * .26)); g.lineWidth = 1 + r() * 1.5
        hair(g, 120 + x + (r() - .5) * 13, 120 + y + (r() - .5) * 13, way + (r() - .5) * .5, 12 + r() * 15, .5 + r() * .7)
      }
    }
    return c
  })
}
