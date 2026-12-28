import { useEffect, useRef, type MouseEvent } from 'react'

/** 画面が変わってから、次に押せるまでの間。続けて触れた指が、次の画面のボタンを押さないように */
const SETTLE = 350
export function useSettle(key: string): (e: MouseEvent) => void {
  const seen = useRef(key), at = useRef(0)
  if (seen.current !== key) { seen.current = key; at.current = performance.now() }
  // キーボードで押した時（detail が 0）は、待たない
  return (e) => { if (e.detail > 0 && performance.now() - at.current < SETTLE) { e.preventDefault(); e.stopPropagation() } }
}
/** 面会で新しく聞いた答えを、見える所まで動かす。押したボタンは消えるので、操作の続きは面から */
export function useAnswer(n: number): void {
  const was = useRef(n)
  useEffect(() => { const more = n > was.current; was.current = n; if (!more) return; if (document.activeElement === document.body) document.querySelector<HTMLElement>('main.panel')?.focus({ preventScroll: true }); document.querySelector('.sheet-body .newest')?.scrollIntoView({ block: 'center' }) }, [n])
}
