import table from './art.json'

export const artUrl = (name: string) => `${import.meta.env.BASE_URL}art/${name}.webp`

/** art/ で描いた絵を、箱庭の座標に置く。原点は、その物の足元 */
export function Art({ name, className }: { name: string; className?: string }) {
  const box = (table as unknown as Record<string, [number, number, number, number]>)[name]
  if (!box) return null
  const [x, y, w, h] = box
  return <image className={className} href={artUrl(name)} x={x} y={y} width={w} height={h} preserveAspectRatio="none" />
}

let asked = false
/** 「保護施設の一日」だけの絵 */
const LOOP = /^(loop|s)-|^p-staff$|-(stretch|jump|reach|belly|rub)$/
/** only を渡すと、名前が合う絵だけを先に読む */
export function preloadArt(only?: RegExp) {
  if (asked) return
  asked = true
  for (const name of Object.keys(table)) if (only ? only.test(name) : !LOOP.test(name)) new Image().src = artUrl(name)
}
