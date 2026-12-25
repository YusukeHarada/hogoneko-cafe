import type { PersonId } from './view.ts'

interface Look { hair: 'short' | 'bob' | 'bun'; color: string; top: string; bottom: string; glasses?: boolean; child?: boolean }
const LOOKS: Record<PersonId, Look> = {
  miura1: { hair: 'bob', color: '#5a3b2c', top: '#e08a6a', bottom: '#4f5d75' },
  miura2: { hair: 'short', color: '#2f2a2b', top: '#6d8fae', bottom: '#4a4644' },
  miura3: { hair: 'short', color: '#3a2c26', top: '#f0c04f', bottom: '#4f6f8f', child: true },
  saeki: { hair: 'short', color: '#4a3a35', top: '#5e7d74', bottom: '#3d4653' },
  mizuno: { hair: 'bob', color: '#26242a', top: '#c9d3d8', bottom: '#56606b', glasses: true },
  noda1: { hair: 'short', color: '#c9c6c1', top: '#8a6f54', bottom: '#57534e' },
  noda2: { hair: 'bun', color: '#b9b4b0', top: '#a86a7c', bottom: '#5d5560' },
  kataoka1: { hair: 'bun', color: '#4b352b', top: '#79a07f', bottom: '#4d4a55' },
  kataoka2: { hair: 'short', color: '#4a4442', top: '#d8b98b', bottom: '#4f5a66', glasses: true },
  neighbor: { hair: 'bob', color: '#8b827c', top: '#8f86ad', bottom: '#4c4854' },
  friend: { hair: 'bob', color: '#7a4a34', top: '#5f9aa3', bottom: '#4a4f5c' },
  guest1: { hair: 'short', color: '#3c2f2b', top: '#b8614a', bottom: '#46505c' },
  takada: { hair: 'short', color: '#77706a', top: '#8d8f77', bottom: '#4a4a46' },
  sakaki: { hair: 'short', color: '#8f8a86', top: '#54707a', bottom: '#5b5349', glasses: true },
  mori: { hair: 'bun', color: '#3b2c28', top: '#c58f9b', bottom: '#4a5166' },
  yamaguchi: { hair: 'short', color: '#a9a39c', top: '#7d9a68', bottom: '#5a5148' },
  ogawa1: { hair: 'bob', color: '#3f2f2a', top: '#d9a45f', bottom: '#4b5a70' },
  ogawa2: { hair: 'bob', color: '#4a352c', top: '#c96f6a', bottom: '#56606b', child: true },
  hayashi: { hair: 'short', color: '#2c2a30', top: '#5f6f96', bottom: '#3c414d', glasses: true },
  guest2: { hair: 'bun', color: '#5c4030', top: '#6f8f86', bottom: '#504a4c' },
}
const CAP = 'M-14-47C-17-68 17-68 14-47C11-54 7-57 1-56S-10-54-14-47Z'

/** 足元が (0, 0) */
export function Person({ who, talk }: { who: PersonId; talk: boolean }) {
  const p = LOOKS[who]
  return (
    <g transform={p.child ? 'scale(.74)' : undefined}>
      <ellipse cy="0" rx="15" ry="5.5" fill="#000" opacity=".15" />
      <g className={talk ? 'talking' : 'standing'}>
        <path d="M-5-13V-2M5-13V-2" stroke={p.bottom} strokeWidth="8" strokeLinecap="round" />
        <path d="M-12-31L-15-17M12-31L15-17" stroke={p.top} strokeWidth="6" strokeLinecap="round" />
        <circle cx="-15.5" cy="-14" r="3" fill="#f3cfae" /><circle cx="15.5" cy="-14" r="3" fill="#f3cfae" />
        <path d="M-12-11C-14-32-9-38 0-38S14-32 12-11Z" fill={p.top} />
        {p.hair === 'bob' && <path d="M-16-50C-17-70 17-70 16-50V-39Q16-35 12-35H-12Q-16-35-16-39Z" fill={p.color} />}
        {p.hair === 'bun' && <circle cy="-66" r="6" fill={p.color} />}
        <ellipse cy="-48" rx="13.5" ry="13" fill="#f7d7b8" />
        <path d={CAP} fill={p.color} />
        <circle cx="-5" cy="-46" r="1.5" fill="#33282a" /><circle cx="5" cy="-46" r="1.5" fill="#33282a" />
        <circle cx="-8.5" cy="-42" r="2.2" fill="#eda48b" opacity=".6" /><circle cx="8.5" cy="-42" r="2.2" fill="#eda48b" opacity=".6" />
        <path d="M-3-41Q0-38.5 3-41" fill="none" stroke="#7a4a40" strokeWidth="1.4" strokeLinecap="round" />
        {p.glasses && <path d="M-8.5-46a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M1.5-46a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M-1.5-46h3" fill="none" stroke="#4a4a50" strokeWidth="1.1" />}
      </g>
    </g>
  )
}
