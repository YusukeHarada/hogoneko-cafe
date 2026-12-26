import { CATS } from '../data/cats.ts'
import { useId } from 'react'
import type { Newcomer } from '../data/chapters.ts'
import { MOOD_LABELS, type Gesture, type Mood } from '../data/reactions.ts'
import type { CatId } from '../data/types.ts'
import type { NewCat } from '../loop/more.ts'
import { POOL, type PoolCat } from '../loop/pool.ts'
import { Art } from './Art.tsx'

/** kiji は、保護依頼の電話のキジトラ。chacha と gin は、遊んでくれた人の家の二匹 */
export type Look = CatId | 'kiji' | 'sora' | 'chacha' | 'gin' | Newcomer | NewCat | PoolCat

/** 秋の後に来る猫は、毛色ごとの絵を使う */
export const lookOf = (cat: Look): string => (cat in POOL ? POOL[cat as PoolCat].look! : cat)
/** 子猫は、少し小さい */
export const sizeOf = (cat: Look): number => (cat in POOL && POOL[cat as PoolCat].age === 'k' ? .84 : 1)

/** 絵の猫の大きさを、箱庭の寸法に合わせる */
const FIT = 0.82
/** 体が小さい猫は、顔の位置も低い */
const FACE: Partial<Record<Look, [number, number, number]>> = { kohaku: [10, -89, 0.8], hachi: [11, -100, 0.9], yuzu: [11, -100, 0.9] }

/** 顔だけを丸く切り抜く。中心が (x, y)、半径は約 38 */
export function Head({ cat, x, y }: { cat: Look; x: number; y: number }) {
  const clip = useId()
  const [cx, cy, k] = FACE[cat] ?? [12, -111, 1]
  return (
    <g transform={`translate(${x} ${y})`}>
      <clipPath id={clip}><circle r="38" /></clipPath>
      <g clipPath={`url(#${clip})`}><g transform={`scale(${0.98 / k}) translate(${-cx} ${-cy})`}><Art name={`${lookOf(cat)}-normal`} /></g></g>
    </g>
  )
}

/** 足元は (120, 162) */
export function CatFigure({ cat, mood, gesture = 'still' }: { cat: Look; mood: Mood; gesture?: Gesture }) {
  return (
    <g transform={`translate(120 162) scale(${FIT * sizeOf(cat)})`}>
      <g className={`cat g-${gesture}`}>
        <g className="bob">
          <g className="breathe">
            <Art name={`${lookOf(cat)}-${mood}`} />
            {mood === 'normal' && <Art name={`${lookOf(cat)}-blink`} className="blink" />}
          </g>
          {(mood === 'normal' || mood === 'relaxed') && <g className={`tail ${mood}`}><Art name={`${lookOf(cat)}-${mood}tail`} /></g>}
        </g>
      </g>
    </g>
  )
}

export function CatPortrait({ cat, mood }: { cat: CatId; mood: Mood }) {
  return <svg className="portrait" viewBox={mood === 'normal' ? (cat === 'kohaku' ? '72 66 112 96' : '58 30 138 118') : '44 62 154 132'} role="img" aria-label={`${CATS[cat].name}。${MOOD_LABELS[mood]}`}><CatFigure cat={cat} mood={mood} /></svg>
}
