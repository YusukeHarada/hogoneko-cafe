import { Art } from './Art.tsx'
import type { PersonId } from './view.ts'

/** 足元が (0, 0) */
export const Person = ({ who, talk }: { who: PersonId; talk: boolean }) => <g className={talk ? 'talking' : 'standing'}><g transform="scale(.87)"><Art name={`p-${who}`} /></g></g>
