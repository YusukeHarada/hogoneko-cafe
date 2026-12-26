import { useEffect, useRef, useState, type ReactNode } from 'react'
import { preloadArt } from '../../src/ui/Art.tsx'
import { CATS, CAT_IDS, FEARS, FEAR_IDS, HELPERS, HOMES, LIKES, LIKE_IDS, PREPS, ROOMS, ROOM_IDS, SETTLED, STAGE, type Cat, type Family, type Fear, type Helper, type Prep } from './data.ts'
import { act as step, calls, callText, cannot, canMeet, DAYS, endOf, here, inRoom, letters, lifeOf, load, prepsFor, save, stageOf, start, upset, type Act, type Spring } from './engine.ts'
import { Face, HouseView, likePose, People, RoomView } from './Views.tsx'

type Open = { k: 'cat'; cat: Cat } | { k: 'meet'; cat: Cat; family: Family | null } | { k: 'letters' } | null
const Chips = ({ has }: { has: Fear[] }) => <span className="chips">{has.length ? has.map((f) => <i key={f} className={`c-${f}`}>{FEARS[f].icon}</i>) : <i className="c-none">何もない</i>}</span>
const HELPER_IDS = Object.keys(HELPERS) as Helper[]
const slotName = (s: Spring) => (s.slot ? '午後' : '午前')

/** これまでの様子。どこで隠れ、どこで落ち着いたかを、見比べる */
function Notes({ s, cat }: { s: Spring; cat: Cat }) {
  const log = [...s.cats[cat].log].reverse()
  if (!log.length) return <p className="note">まだ、何も書いていない。</p>
  return <ul className="log">{log.map((x, i) => <li key={i} className={x.calm ? 'calm' : 'shy'}><small>{x.day}日目　{x.where}</small> {x.has.length > 0 && <Chips has={x.has} />} <b>{x.calm ? '落ち着いていた' : '落ち着かない'}</b>{x.near && <p>{x.text}</p>}</li>)}</ul>
}
function Guess({ s, cat, go }: { s: Spring; cat: Cat; go: (a: Act) => void }) {
  const g = s.cats[cat].guess
  return (
    <div className="guess">
      <p className="ask">苦手なのは、たぶん</p>
      <div className="pills">{FEAR_IDS.map((f) => <button key={f} aria-pressed={g.fear === f} onClick={() => go({ t: 'guess', cat, fear: g.fear === f ? null : f })}>{FEARS[f].name}</button>)}</div>
      <p className="ask">好きなのは、たぶん</p>
      <div className="pills">{LIKE_IDS.map((l) => <button key={l} aria-pressed={g.like === l} onClick={() => go({ t: 'guess', cat, like: g.like === l ? null : l })}>{LIKES[l]}</button>)}</div>
    </div>
  )
}
const About = ({ s, f }: { s: Spring; f: Family }) => <><p>{HOMES[f].letter}</p>{s.talked.includes(f) && <p className="heard">{HOMES[f].talk}</p>}</>

export function App() {
  const [store, setStore] = useState(load)
  const [s, setS] = useState<Spring | null>(null)
  const [open, setOpen] = useState<Open>(null)
  const [held, setHeld] = useState<Cat | null>(null)
  const [fix, setFix] = useState(false)
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => { preloadArt(/^(hachiware|chashiro|sabi|haiiro|cream)-(normal|normaltail|blink|relaxed|relaxedtail|wary|asleep|reach|rub)$|^(loop-den|loop-house2?|counter|cushion|blanket|town-1|kijishiro-relaxed|p-guest[12]|p-kinoshita|p-daniel|s-f(1|3|3b|5|7|10|12|12b))$/) }, [])
  const where = s && `${s.day}${s.slot}${s.phase}${s.scene?.k}${open?.k}${fix}`
  useEffect(() => { top.current?.scrollTo(0, 0); window.scrollTo(0, 0) }, [where])
  const put = (next: Spring) => { setS(next); const x = { now: next, past: store.past }; setStore(x); save(x) }
  const go = (a: Act) => { if (!s) return; const next = step(s, a); if (next === s) return; put(next); if (!['guess', 'move', 'help'].includes(a.t)) { setOpen(null); setFix(false); setHeld(null) } }
  const begin = (seed: number, past: Spring | null) => { const next = start(seed), x = { now: next, past }; setS(next); setStore(x); save(x); setOpen(null); setHeld(null) }

  if (!s) return (
    <main className="haru title">
      <div className="title-cats">{CAT_IDS.map((c) => <Face key={c} cat={c} />)}</div>
      <p className="tagline2">試作</p><h1>春だけの五匹</h1>
      <p>五匹とも、箱から出てこない。でも、こわいものは一匹ずつ違う。</p>
      <p>見くらべて理由をつきとめ、部屋と、任せる人と、家を選ぶ。十日間の短い春です。</p>
      {store.now && <button className="primary" onClick={() => setS(store.now)}>{store.now.phase === 'end' ? '前の春を見る' : '続きから'}</button>}
      <button className={store.now ? '' : 'primary'} onClick={() => begin(store.now?.seed ?? 1, store.now?.phase === 'end' ? store.now : store.past?.seed === (store.now?.seed ?? 1) ? store.past : null)}>はじめから</button>
      <p className="note">本編とは別の試作です。本編の記録には触れません。猫も人も架空で、日数や手順は遊びのために短くしています。</p>
    </main>
  )

  const call = calls(s)[0], sc = s.scene
  let panel: ReactNode, stage: ReactNode = null
  const plan = (
    <div className="plan">
      {ROOM_IDS.map((r) => {
        const cats = inRoom(s, r), night = s.phase === 'night'
        return (
          <section key={r} className={`room${held && s.cats[held].room !== r ? ' into' : ''}`}>
            <RoomView s={s} room={r} />
            <header><strong>{ROOMS[r].name}</strong><Chips has={ROOMS[r].has} /></header>
            <div className="who">
              {cats.map((c) => <button key={c} className="tagcat" aria-pressed={night ? held === c : open?.k === 'cat' && open.cat === c} disabled={!night && (!!sc || !!call)} onClick={() => (night ? (held && held !== c && s.cats[held].room !== r ? (go({ t: 'move', cat: held, room: r }), setHeld(null)) : setHeld(held === c ? null : c)) : setOpen({ k: 'cat', cat: c }))}><Face cat={c} /><span>{CATS[c].name}<small>{!night && upset(s, c) ? '隠れている' : STAGE[stageOf(s.cats[c])]}</small></span></button>)}
              {night && held && s.cats[held].room !== r && cats.length < ROOMS[r].beds && <button className="here" onClick={() => { go({ t: 'move', cat: held, room: r }); setHeld(null) }}>ここへ</button>}
              {!cats.length && !(night && held) && <span className="note">空いている</span>}
            </div>
          </section>
        )
      })}
    </div>
  )

  if (s.phase === 'end') {
    const old = store.past?.seed === s.seed && store.past.phase === 'end' ? store.past : null
    return (
      <main className="haru end">
        <h1>春の終わり</h1>
        <p>{CAT_IDS.every((c) => s.cats[c].at !== 'here') ? '五匹とも、箱の外へ出ていった。' : 'まだここにいる猫とは、夏も一緒に過ごす。急ぐことはない。'}</p>
        {CAT_IDS.map((c) => {
          const e = endOf(s, c), g = s.cats[c].guess, was = old && endOf(old, c), ok = s.cats[c].trial?.state === 'ok'
          const mood = e.how === 'here' ? null : ok ? likePose(s, c) : 'wary'
          return (
            <article key={c} className="fate">
              {e.family && <HouseView family={e.family} cat={c} pose={mood ?? 'normal'} />}
              <h2><Face cat={c} />{CATS[c].name}<small>{e.how === 'here' ? '夏も、ここで' : `${HOMES[e.family!].name}の家${e.how === 'trial' ? '（トライアルの途中）' : ''}`}</small></h2>
              {e.family && ok && <p>{lifeOf(e.family, e.like, e.liked)}</p>}
              {e.family && <p>{SETTLED[e.fear][ok ? (e.how === 'prep' || e.prep === e.fear || s.cats[c].trial?.fixed ? 'prep' : 'fit') : 'slow']}</p>}
              {e.how === 'here' && <p>{s.cats[c].trust >= 4 ? '名前を呼ぶと来る。あとは、合う家と出会うだけ。' : '箱から出る時間が、少しずつ長くなっている。'}</p>}
              <dl><div><dt>苦手</dt><dd>{FEARS[e.fear].name}{g.fear === e.fear ? '（見立てのとおり）' : g.fear ? `（見立ては「${FEARS[g.fear].name}」）` : ''}</dd></div><div><dt>好き</dt><dd>{LIKES[e.like]}{g.like === e.like ? '（見立てのとおり）' : g.like ? `（見立ては「${LIKES[g.like]}」）` : ''}</dd></div>{was && <div><dt>前の春</dt><dd>{was.family ? `${HOMES[was.family].name}の家` : 'ここに残った'}</dd></div>}</dl>
            </article>
          )
        })}
        <button className="primary" onClick={() => begin(s.seed, s)}>同じ五匹で、違う選び方をする</button>
        <button onClick={() => begin(s.seed + 1, null)}>別の春にする（苦手と好きが変わる）</button>
      </main>
    )
  }

  if (sc) {
    const last = s.slot === 1, next = <button className="primary" onClick={() => go({ t: 'next' })}>{last ? '夜になる' : '午後へ'}</button>
    if (sc.k === 'sit') { stage = <RoomView s={s} room={s.cats[sc.cat].room} close={sc.cat} pose={sc.calm ? likePose(s, sc.cat) : 'wary'} />; panel = <><h1>{CATS[sc.cat].name}のそばで</h1><p className="lead">{sc.text}</p><Guess s={s} cat={sc.cat} go={go} />{next}</> }
    else if (sc.k === 'talk') { stage = <HouseView family={sc.family} />; panel = <><h1>{HOMES[sc.family].name}と話した</h1><p className="lead">{HOMES[sc.family].talk}</p><p className="note">手紙：{HOMES[sc.family].letter}</p>{next}</> }
    else if (sc.k === 'meet') { stage = <HouseView family={sc.family} cat={sc.cat} pose="relaxed" />; panel = <><h1>{CATS[sc.cat].name}が、{HOMES[sc.family].name}の家へ</h1><p className="lead">トライアルが始まった。{sc.prep ? `支度は「${PREPS[sc.prep]}」。` : '支度は、特に決めなかった。'}二日後に、様子が分かる。</p>{next}</> }
    else { stage = <HouseView family={sc.family} cat={sc.cat} pose={sc.how === 'ok' ? likePose(s, sc.cat) : 'wary'} />; panel = <><h1>{HOMES[sc.family].name}の家で</h1><p className="lead">{sc.text}</p>{next}</> }
  } else if (s.phase === 'night') {
    const come = CAT_IDS.filter((c) => CATS[c].day === s.day && s.cats[c].at === 'here')
    panel = <>
      <h1>{s.day ? `${s.day}日目の夜` : '春のはじめ'}</h1>
      {s.day === 0 ? <><p className="lead">三匹が来た。みんな、箱から出てこない。でも、理由はそれぞれ違うようだ。</p><p>どの部屋にも、何かがある。<b>隠れた部屋と、落ち着いた部屋を見くらべる</b>と、苦手なものが分かる。奥の個室は安心だが、理由は分からないまま。</p><p className="note">苦手は「人」「音」「ほかの猫」「場所が変わること」のどれか。場所が変わるのが苦手な猫は、動かすと二日ほど隠れる。</p></>
        : <ul className="report">{s.report.map((r) => <li key={r.cat}><Face cat={r.cat} /><p><b>{CATS[r.cat].name}</b>{r.calm !== null && <small className={r.calm ? 'calm' : 'shy'}>{r.calm ? '落ち着いていた' : '落ち着かない'}</small>}<span>{r.text}</span></p></li>)}</ul>}
      <h2>明日の支度</h2>
      <p className="note">{held ? `${CATS[held].name}を、どの部屋へ。` : '猫の名前に触れてから、部屋を選ぶと移せる。そのままでもいい。'}{come.length > 0 && s.day > 0 && !held && `${CATS[come[0]].name}は、空いていた部屋に入れた。`}</p>
      {HELPER_IDS.map((h) => <div key={h} className="helper"><p><b>{HELPERS[h].name}</b>　{HELPERS[h].way}<small>{HELPERS[h].note}</small></p><div className="pills">{here(s).map((c) => <button key={c} aria-pressed={s.help[h] === c} onClick={() => go({ t: 'help', who: h, cat: s.help[h] === c ? null : c })}>{CATS[c].name}</button>)}</div></div>)}
      <button className="primary" onClick={() => go({ t: 'sleep' })}>{s.day + 1}日目の朝へ</button>
    </>
  } else if (call) {
    const f = s.cats[call].trial!.family
    stage = <HouseView family={f} cat={call} pose="wary" />
    panel = fix ? <><h1>何を直しますか</h1><p className="lead">{callText(s, call)}</p>{FEAR_IDS.map((x) => <button key={x} onClick={() => go({ t: 'visit', cat: call, fix: x })}>{PREPS[x]}</button>)}<button className="link" onClick={() => setFix(false)}>戻る</button></>
      : <><h1>{HOMES[f].name}から電話</h1><p className="lead">「{CATS[call].name}が、箱から出てきません」{'\n'}{callText(s, call)}</p><p className="note">ごはんは、夜のうちに食べている。</p><button className="primary" onClick={() => setFix(true)}>訪ねて、一緒に直す<small>{slotName(s)}を使う</small></button><button onClick={() => go({ t: 'wait', cat: call })}>このまま、待ってもらう</button><button onClick={() => go({ t: 'fetch', cat: call })}>迎えに行く<small>この家との話は、ここまでになる</small></button></>
  } else if (open?.k === 'meet') {
    const { cat, family } = open
    panel = family ? <><h1>{CATS[cat].name}を、{HOMES[family].name}の家へ</h1><About s={s} f={family} />
      {!s.talked.includes(family) && <p className="note">まだ、詳しい話は聞いていない。</p>}
      <p className="ask">支度は、一つだけできる</p>
      {prepsFor(s, cat).map((p: Prep) => <button key={p} disabled={cannot(s, family, p)} onClick={() => go({ t: 'meet', cat, family, prep: p })}>{PREPS[p]}<small>{cannot(s, family, p) ? 'この家では、変えられない' : p in FEARS ? `「${FEARS[p as Fear].name}が苦手」に合わせる` : `「${LIKES[p as keyof typeof LIKES]}が好き」に合わせる`}</small></button>)}
      {prepsFor(s, cat).length < 2 && <p className="note">見立てを書くと、それに合う支度を選べる。</p>}
      <button onClick={() => go({ t: 'meet', cat, family, prep: null })}>特に決めずに、送り出す</button>
      <button className="link" onClick={() => setOpen({ k: 'meet', cat, family: null })}>ほかの家族を見る</button></>
      : <><h1>{CATS[cat].name}に合いそうな家は</h1>{letters(s).length ? letters(s).map((f) => <button key={f} className="home" onClick={() => setOpen({ k: 'meet', cat, family: f })}><People family={f} /><span><strong>{HOMES[f].name}</strong><small>{HOMES[f].letter}</small>{s.talked.includes(f) && <small className="heard">{HOMES[f].talk}</small>}</span></button>) : <p>今は、手紙が来ていない。</p>}<button className="link" onClick={() => setOpen({ k: 'cat', cat })}>戻る</button></>
  } else if (open?.k === 'cat' && s.cats[open.cat].at === 'here') {
    const c = open.cat
    panel = <><button className="closer" onClick={() => setOpen(null)} aria-label="閉じる">×</button><div className="cathead"><Face cat={c} /><div><h1>{CATS[c].name}</h1><p className="note">{CATS[c].came}</p></div></div>
      <button className="primary" onClick={() => go({ t: 'sit', cat: c })}>そばで過ごす<small>{slotName(s)}を使う。様子が、近くで見える</small></button>
      <button disabled={!canMeet(s, c)} onClick={() => setOpen({ k: 'meet', cat: c, family: null })}>家族に会ってもらう<small>{canMeet(s, c) ? `${slotName(s)}を使う` : '「近くに来る」まで慣れたら'}</small></button>
      <h2>覚え書き</h2><Guess s={s} cat={c} go={go} /><Notes s={s} cat={c} /></>
  } else if (open?.k === 'letters') {
    panel = <><button className="closer" onClick={() => setOpen(null)} aria-label="閉じる">×</button><h1>家族からの手紙</h1>{letters(s).map((f) => <article key={f} className="letter"><h2><People family={f} />{HOMES[f].name}<small>{HOMES[f].until}日目まで</small></h2><About s={s} f={f} />{!s.talked.includes(f) && <button onClick={() => go({ t: 'talk', family: f })}>詳しく話を聞く<small>{slotName(s)}を使う。変えられることが分かる</small></button>}</article>)}</>
  } else {
    const n = letters(s).length, fresh = letters(s).filter((f) => HOMES[f].from === s.day)
    const away = CAT_IDS.filter((c) => ['trial', 'home'].includes(s.cats[c].at))
    panel = <><h1>{s.day}日目の{slotName(s)}</h1>
      {s.slot === 0 && s.news.map((x) => <p key={x} className="learn">{x}</p>)}
      {s.slot === 0 && fresh.length > 0 && <p className="learn">手紙が届いた。{fresh.map((f) => HOMES[f].name).join('、')}から。</p>}
      <p className="lead">だれと過ごしますか。猫の名前に触れると、様子を見られる。</p>
      <button disabled={!n} onClick={() => setOpen({ k: 'letters' })}>家族からの手紙を読む<small>{n ? `${n}通` : 'まだ、来ていない'}</small></button>
      {away.length > 0 && <ul className="away">{away.map((c) => <li key={c}><Face cat={c} />{CATS[c].name}：{HOMES[s.cats[c].trial!.family].name}の家{s.cats[c].at === 'trial' ? '（トライアル中）' : ''}</li>)}</ul>}
      <button className="link" onClick={() => go({ t: 'skip' })}>この{slotName(s)}は、掃除をして過ごす</button></>
  }
  return (
    <main className="haru play">
      <header className="bar"><strong>{s.day ? `${s.day}日目` : '春のはじめ'}</strong><span>{s.phase === 'night' ? '夜' : slotName(s)}</span><i className="days10" aria-label={`十日のうち、${s.day}日目`}>{Array.from({ length: DAYS }, (_, i) => <b key={i} className={i < s.day ? 'on' : ''} />)}</i><button className="link" onClick={() => setS(null)}>表紙へ</button></header>
      <div className="scene">{stage ?? plan}</div>
      <div className="side" ref={top}>{panel}</div>
    </main>
  )
}
