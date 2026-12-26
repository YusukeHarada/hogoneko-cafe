import { FUR, type Cat } from './data.ts'

/** 抜け毛の絵。細い毛を重ねて、その場で描く */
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
