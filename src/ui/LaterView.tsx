import {
  FLOOR_FINE, FLOOR_LIMIT, GUEST_IDS, GUESTS, NEWCOMER_IDS, NEWCOMERS, QUIET_LINE, ROOM_IDS, ROOMS, RULE_IDS, RULE_LIMIT, RULES, STORY, TOOL_IDS, TOOL_LIMIT, TOOLS, WEEK_ALL, WEEK_LEFT,
  type Newcomer,
} from '../data/chapters.ts'
import { finaleLines, inRoom, openDay, ready, staying, talk, week, type LaterScene, type Note } from '../game/chapters.ts'
import type { Action, GameState } from '../game/state.ts'
import { CatPortrait } from './CatArt.tsx'

const Notes = ({ notes }: { notes: Note[] }) => (
  <ul className="notes">{notes.map((n) => (
    <li key={n.cat}><CatPortrait cat={n.cat} mood={n.calm ? 'relaxed' : 'wary'} /><div><strong>{NEWCOMERS[n.cat].name}</strong>{!n.calm && <small className="tag">気になる様子</small>}<p>{n.text}</p></div></li>
  ))}</ul>
)

export function LaterView({ s, scene, act }: { s: GameState; scene: LaterScene; act: (a: Action) => void }) {
  const l = s.later!
  const next = (label = '続ける') => <button className="primary" disabled={!ready(l, scene.step)} onClick={() => act({ type: 'next' })}>{label}</button>
  const lines = (list: string[]) => list.map((t) => <p key={t}>{t}</p>)
  const chapter = (n: number, story: { title: string; lines: string[] }, extra: string[] = []) => (
    <><p className="note">第{n}章</p><h1>{story.title}</h1>{lines([...extra, ...story.lines])}{next()}</>
  )
  const head = (cat: Newcomer) => <div className="cathead"><CatPortrait cat={cat} mood="normal" /><div><h3>{NEWCOMERS[cat].name}</h3><p className="note">{NEWCOMERS[cat].note}</p></div></div>

  switch (scene.step) {
    case 'spring': return chapter(2, STORY.spring, s.opened ? [] : [STORY.springLate])
    case 'autumn': return chapter(3, STORY.autumn)
    case 'bridge': return <><h1>{STORY.bridge.title}</h1>{lines(STORY.bridge.lines)}{next()}</>

    case 'meet': {
      const c = NEWCOMERS[NEWCOMER_IDS[scene.index]]
      return <><h1>{c.name}が来た</h1><p className="note">{c.look}</p><p>{c.came}</p><p>{c.seen}</p>{next()}</>
    }

    case 'rooms':
    case 'adjust': {
      const again = scene.step === 'adjust'
      return (
        <>
          <h1>{again ? '部屋を整える' : '部屋を決める'}</h1>
          <p>{again ? `工夫は、${TOOL_LIMIT}つまで。部屋を替えてもいい。` : 'どの猫を、どの部屋に？ 一週間たったら、また替えられる。'}</p>
          {again && <p className="note">最初の一週間で、気になったこと</p>}
          {again && <Notes notes={week({ ...l, rooms: l.first ?? l.rooms, tools: [] }).filter((n) => !n.calm)} />}
          {again && <div className="cards"><h2>工夫（あと{TOOL_LIMIT - l.tools.length}つ）</h2>{TOOL_IDS.map((t) => <button key={t} aria-pressed={l.tools.includes(t)} disabled={!l.tools.includes(t) && l.tools.length === TOOL_LIMIT} onClick={() => act({ type: 'tool', tool: t })}>{TOOLS[t].name}<small>{TOOLS[t].note}</small></button>)}</div>}
          <details open={!again}><summary>三つの部屋</summary><ul>{ROOM_IDS.map((r) => <li key={r}>{ROOMS[r].name}（{ROOMS[r].size}匹まで）<br /><small>{ROOMS[r].note}</small></li>)}</ul></details>
          {NEWCOMER_IDS.map((c) => (
            <section key={c} className="box" aria-label={NEWCOMERS[c].name}>
              {head(c)}
              <div className="goods">{ROOM_IDS.map((r) => <button key={r} aria-pressed={l.rooms[c] === r} onClick={() => act({ type: 'room', cat: c, room: r })}>{ROOMS[r].name}<small>{inRoom(l, r).length}/{ROOMS[r].size}匹</small></button>)}</div>
            </section>
          ))}
          <p className="note">いっぱいの部屋を選ぶと、先にいた猫と入れ替わる。</p>
          {next('一週間、様子を見る')}
        </>
      )
    }

    case 'week1':
    case 'week2': {
      const notes = week(l)
      const calm = notes.every((n) => n.calm)
      return <><h1>{scene.step === 'week1' ? '一週間の様子' : '整えた後の様子'}</h1><Notes notes={notes} />{(calm || scene.step === 'week2') && <p>{calm ? WEEK_ALL : WEEK_LEFT}</p>}{next(scene.step === 'week1' ? '整え方を考える' : '続ける')}</>
    }

    case 'rules': return (
      <>
        <h1>壁に貼る約束</h1>
        <p>たくさん貼ると、読まれない。{RULE_LIMIT}つ選ぶ。</p>
        <details><summary>猫たちの様子を読み返す</summary>{NEWCOMER_IDS.map((c) => <div key={c}>{head(c)}</div>)}</details>
        <div className="cards"><h2>店の約束（あと{RULE_LIMIT - l.rules.length}つ）</h2>{RULE_IDS.map((r) => <button key={r} aria-pressed={l.rules.includes(r)} disabled={!l.rules.includes(r) && l.rules.length === RULE_LIMIT} onClick={() => act({ type: 'rule', rule: r })}>{RULES[r]}</button>)}</div>
        {next('壁に貼る')}
      </>
    )

    case 'floor': return (
      <>
        <h1>今日、店に出る猫</h1>
        <p>出るのは{FLOOR_LIMIT}匹まで。ほかの猫は、奥の部屋で休む。</p>
        <p className="note">壁の約束：{l.rules.map((r) => RULES[r]).join('／')}</p>
        <div className="cards">{NEWCOMER_IDS.map((c) => <button key={c} aria-pressed={l.floor.includes(c)} disabled={!l.floor.includes(c) && l.floor.length === FLOOR_LIMIT} onClick={() => act({ type: 'floor', cat: c })}>{NEWCOMERS[c].name}<small>{NEWCOMERS[c].note}</small></button>)}</div>
        {next('扉を開ける')}
      </>
    )

    case 'open': {
      const notes = openDay(l)
      const added = l.rules.length > RULE_LIMIT
      return (
        <>
          <h1>最初の一日</h1>
          <Notes notes={notes} />
          {l.rules.includes('quiet') && <p>{QUIET_LINE}</p>}
          <p>{FLOOR_FINE}</p>
          {added ? <p>約束を、一枚書き足した。「{RULES[l.rules[RULE_LIMIT]]}」</p> : (
            <div className="cards"><h2>約束を、一枚だけ書き足せる</h2>{RULE_IDS.filter((r) => !l.rules.includes(r)).map((r) => <button key={r} onClick={() => act({ type: 'rule', rule: r })}>{RULES[r]}</button>)}</div>
          )}
          {next(added ? '続ける' : 'このまま続ける')}
        </>
      )
    }

    case 'guest': {
      const g = GUESTS[GUEST_IDS[scene.index]]
      return (
        <>
          <h1>{g.name}</h1>
          {lines(g.talk)}
          <p className="note">どの猫を紹介する？</p>
          {staying(l).map((c) => <button key={c} onClick={() => act({ type: 'introduce', cat: c })}>{NEWCOMERS[c].name}<small>{NEWCOMERS[c].note}</small></button>)}
          <button className="link" onClick={() => act({ type: 'introduce', cat: 'none' })}>今日は、紹介しない</button>
        </>
      )
    }

    case 'reply': {
      const id = GUEST_IDS[scene.index]
      const cat = l.guests[id] ?? 'none'
      const t = talk(l, id, cat)
      return <><h1>{cat === 'none' ? GUESTS[id].name : `${GUESTS[id].name}と、${NEWCOMERS[cat].name}`}</h1><p>{t.text}</p>{cat !== 'none' && t.after && <p>{NEWCOMERS[cat].name}の新しい家が、決まった。</p>}{next()}</>
    }

    case 'finale': return <><h1>それから</h1>{lines(finaleLines(l))}{next('送り出した記録を見る')}</>
  }
}
