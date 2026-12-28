import type { CatId } from './types.ts'

export type FurnitureId = 'box' | 'cushion' | 'tower' | 'plant' | 'books' | 'counter' | 'table1' | 'table2'
export const CELLS = 12

/** 店に置く物。day 日目に届く。猫のお気に入りには、その猫が来る。言葉はすべて下書き */
export const FURNITURE: Record<FurnitureId, { name: string; day: number; cell: number; fan?: CatId; visit?: string }> = {
  box: { name: '空き箱', day: 1, cell: 8, fan: 'sumi', visit: 'すみが、いつの間にか箱に入っている。' },
  cushion: { name: '座布団', day: 1, cell: 9, fan: 'mugi', visit: 'むぎが、当たり前の顔で座った。' },
  tower: { name: '猫の塔', day: 1, cell: 5, fan: 'kohaku', visit: 'こはくが、もう登っている。' },
  plant: { name: '猫草の鉢', day: 8, cell: 0 },
  books: { name: '本棚', day: 8, cell: 1 },
  counter: { name: 'カウンター', day: 15, cell: 6 },
  table1: { name: '丸い机', day: 22, cell: 3 },
  table2: { name: '四角い机', day: 22, cell: 10 },
}
export const FURNITURE_IDS = Object.keys(FURNITURE) as FurnitureId[]
export const arrived = (day: number): FurnitureId[] => FURNITURE_IDS.filter((f) => FURNITURE[f].day <= day)
export type Decor = Record<FurnitureId, number>
export const defaultDecor = (): Decor => Object.fromEntries(FURNITURE_IDS.map((f) => [f, FURNITURE[f].cell])) as Decor
/** 部屋の座標での、マスの中心 */
export const cellAt = (cell: number): [number, number] => [15 + (cell % 6) * 28, cell < 6 ? 127 : 154]
