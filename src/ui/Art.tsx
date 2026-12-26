import table from './art.json'

export const artUrl = (name: string) => `${import.meta.env.BASE_URL}art/${name}.webp`

/** art/ で描いた絵を、箱庭の座標に置く。原点は、その物の足元 */
export function Art({ name, className }: { name: string; className?: string }) {
  const box = (table as unknown as Record<string, [number, number, number, number]>)[name]
  if (!box) return null
  const [x, y, w, h] = box
  return <image className={className} href={artUrl(name)} x={x} y={y} width={w} height={h} preserveAspectRatio="none" />
}

const asked = new Set<string>()
/** 「保護施設の一日」だけの絵 */
const LOOP = /^(loop|s|goma|arare|kinako|konbu|shijimi|monaka|kurumi|warabi|yuzu|tsukushi|okoge|ame|sabi|hachiware|chashiro|haiiro|usumike|kogecha|cream|kijishiro)-|^p-(aoki|terada|fujii|ono|hori|nishimura)|^p-(staff|friend|sano|daniel|emma|hara|ishii|kinoshita|kobayashi|linh|matsuda|miyamoto)$|^town-|-(stretch|jump|reach|belly|rub)$/
/** only を渡すと、名前が合う絵だけを先に読む */
export function preloadArt(only?: RegExp) {
  for (const name of Object.keys(table)) if (!asked.has(name) && (only ? only.test(name) : !LOOP.test(name))) { asked.add(name); new Image().src = artUrl(name) }
}
