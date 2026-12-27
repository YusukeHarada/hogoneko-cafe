// 下書きの言葉を docs/DRAFTS.md に一覧で書き出す
import { writeFileSync } from 'node:fs'
import { APPLICANT_IDS, APPLICANTS, CHECKED, TOPICS } from '../src/data/applicants.ts'
import { CARE_LABELS, CAT_IDS, CATS } from '../src/data/cats.ts'
import { FURNITURE } from '../src/data/furniture.ts'
import { MATCHES } from '../src/data/matches.ts'
import { MOMENTS } from '../src/data/moments.ts'
import * as chapters from '../src/data/chapters.ts'
import * as rooms from '../src/data/rooms.ts'
import * as kin from '../src/data/kin.ts'
import * as loop from '../src/loop/data.ts'
import * as staff from '../src/loop/staff.ts'
import { BRANCH, CIVIC, QUIET } from '../src/loop/civic.ts'
import { AID, GRANT, WARE } from '../src/loop/funds.ts'
import { NEAR_TEXT } from '../src/loop/near.ts'
import { PLAN } from '../src/loop/plans.ts'
import { ASKS, SEE } from '../src/loop/visit.ts'
import * as more from '../src/loop/more.ts'
import * as parts from '../src/loop/parts.ts'
import { POOL, POOL_FAMILIES } from '../src/loop/pool.ts'
import * as town from '../src/data/town.ts'
import * as texts from '../src/data/texts.ts'
import type { CareAct } from '../src/data/types.ts'

const out: string[] = ['# 下書きの一覧', '',
  '仕様書になく、実装時に書き足した言葉。`npm run drafts` で `src/data` から作り直せる（このファイルは直接編集しない）。', '',
  '★は仕様書の文例をそのまま、または一部に使ったもの。画面の見出しやボタン、進行の短い説明は `src/ui` と `src/game/engine.ts` にあり、これも下書き。', '']
const line = (label: string, text: string | null | undefined) => { if (text) out.push(`- ${label}：${text}`) }
const acts = Object.keys(CARE_LABELS) as CareAct[]

out.push('## 猫と過ごす場面と報告', '')
for (const id of CAT_IDS) {
  const c = CATS[id]
  out.push(`### ${c.name}`, '')
  line('書類の札', c.paperCard)
  for (const m of MOMENTS[id]) { line('様子', m.cue); for (const a of acts) line(`　${CARE_LABELS[a]}${m.right === a ? '（癖が見つかる）' : ''}`, m.lines[a]) }
  for (const a of acts) { line(`${CARE_LABELS[a]}（癖を全部知った後）`, c.again[a]); line('癖の言い換え（むぎが留守）', c.habitWithoutMugi?.[a]) }
  line('3日後', c.day3); line('7日後', c.day7); line('無事の一言', c.safe)
  out.push('')
}
out.push('## 申込者の言葉', '')
const LABELS = { form: '申込書', greeting: '挨拶', wishGone: '希望の猫がいない時', accept: 'トライアルへ', foster: '預かりへ', fosterLetter: '預かりのお便り', hold: '保留', decline: '見送り', lapse: '辞退', returning: '猫が戻る時', formal: '正式譲渡' } as const
for (const id of APPLICANT_IDS) {
  const p = APPLICANTS[id]
  out.push(`### ${p.name}`, '')
  for (const k of Object.keys(LABELS) as (keyof typeof LABELS)[]) line(LABELS[k], p[k])
  for (const i of texts.ITEM_IDS) line(`${id === 'miura' && i === 'blanket' ? '★' : ''}お便りの品（${texts.ITEMS[i].name}）`, p.items[i])
  for (const [t, h] of Object.entries(p.heard)) line(`振り返り（${TOPICS[t as keyof typeof TOPICS].label}）`, `${h}聞いていた。`)
  out.push('')
}
out.push('## 組み合わせごとの報告とお便り', '')
for (const a of APPLICANT_IDS) for (const c of CAT_IDS) {
  const m = MATCHES[a][c]
  const star = a === 'miura' && c === 'mugi' ? '★' : ''
  out.push(`### ${APPLICANTS[a].name} × ${CATS[c].name}`, '')
  line(`${star}お便り：落ち着いた時の書き出し`, m.settled)
  line(`${star}お便り：癖のその後`, m.habit)
  for (const x of m.concerns) {
    line(`${x.label}／気づいた時`, x.insight)
    line(`${x.label}／報告`, x.report)
    line(`${a === 'noda' && c === 'kohaku' && x.topic === 'household' ? '★' : ''}${x.label}／試行錯誤中のお便り`, x.ongoing)
    line(`${x.label}／戻った時の手がかり`, x.clue)
    line(`${x.label}／振り返り`, x.done)
  }
  out.push('')
}
out.push('## 質問の言い方', '')
for (const t of Object.values(TOPICS)) line(t.label, t.question)
line('申込書の注記', CHECKED)
out.push('', '## 出来事、報告、結び', '')
const walk = (label: string, v: unknown): void => {
  if (typeof v === 'string') line(label, v)
  else if (Array.isArray(v)) v.forEach((x, i) => walk(`${label} ${i + 1}`, x))
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(`${label}.${k}`, x)
}
for (const [k, v] of Object.entries(texts)) if (!['ITEM_IDS', 'TITLE'].includes(k)) walk(k, v)
out.push('', '## 第2章「保護施設」と第3章「保護猫カフェ」', '')
for (const [k, v] of Object.entries(chapters)) if (!k.endsWith('_IDS')) walk(k, v)
out.push('', '## 施設の一日', '')
const LOOP = ['WAYS', 'CATS', 'CAME', 'TURNS', 'KNOWN', 'FRESH', 'NIGHT', 'MEETS', 'PAIRS', 'FAMILIES', 'MORE', 'NEWS', 'LAST_DAY', 'CLOSER', 'COME_BACK', 'ALONE', 'AGAIN', 'AFTER', 'SHOP', 'PREP', 'TEXT'] as const
// 秋の後の猫と人は、組み立てた後の文ではなく、元の部品を書き出す
const byHand = (v: unknown): unknown => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter(([k]) => !(k in POOL) && !(k in POOL_FAMILIES))) : v)
for (const k of LOOP) walk(k, byHand(loop[k]))
for (const k of ['HOMES', 'HAVE', 'TOGETHER', 'LATER', 'FOLLOW', 'OVER'] as const) walk(k, byHand(more[k]))
walk('面会で聞くこと', more.TOPICS); walk('自分の腕前', staff.MINE_NOTE)
for (const [k, c] of Object.entries(more.HAND)) { walk(`${k}.nod`, c.nod); walk(`${k}.after`, c.after) }
for (const k of ['STAFF', 'JOB', 'SAID', 'BUILD', 'PAPERS'] as const) walk(k, staff[k])
out.push('', '## 秋の後に来る猫と、越してくる人の部品', '')
// 年ごろの印（k・a・s）は、言葉ではないので外す
for (const [k, v] of Object.entries(parts)) walk(k, k === 'KNOW' ? Object.fromEntries(Object.entries(parts.KNOW).map(([n, x]) => [n, x.map((y) => y[1])])) : k === 'FROM' ? parts.FROM.map(({ call, came, care }) => ({ call, came, care })) : k === 'NAMES' || k === 'SURNAMES' ? (v as string[]).join('、') : v)
out.push('', '## 町への活動と、駅前の部屋', '')
walk('CIVIC', CIVIC)
walk('SEE', SEE)
walk('ASKS', ASKS)
walk('QUIET', QUIET)
walk('BRANCH', BRANCH)
walk('NEAR_TEXT', NEAR_TEXT)
walk('PLAN', PLAN)
for (const w of Object.values(WARE)) { line('グッズ', w.name); line('　', w.note) }
line('助成金', GRANT.got); line('隣の町の手伝い', AID.note); walk('AID', AID.done)
out.push('', '## 町の相談と、決まりのメモ', '')
for (const [k, v] of Object.entries(town)) if (!k.endsWith('_IDS')) walk(k, v)
out.push('', '## 相手の家を整える', '')
for (const [k, v] of Object.entries(rooms)) if (!k.endsWith('_IDS')) walk(k, v)
out.push('', '## 縁のある人の手伝い', '')
for (const [k, v] of Object.entries(kin)) walk(k, v)
out.push('', '## 店に置く物', '')
for (const f of Object.values(FURNITURE)) { line('名前', f.name); line('　猫が来た時', f.visit) }
writeFileSync(new URL('../docs/DRAFTS.md', import.meta.url), out.join('\n') + '\n')
