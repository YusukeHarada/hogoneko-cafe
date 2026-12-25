import type { ReactNode } from 'react'
import { Icon } from './Icon.tsx'

/** 世界の手前に出る、文章と操作の面 */
export function Sheet({ children, openBook, close }: { children: ReactNode; openBook?: () => void; close?: () => void }) {
  return (
    <div className="sheet">
      {openBook && <button className="fab" onClick={openBook}><Icon name="book" />手がかり帳</button>}
      {close && <button className="closer" onClick={close} aria-label="閉じる"><Icon name="close" /></button>}
      <div className="sheet-body">{children}</div>
    </div>
  )
}

export function toTop(): void { document.querySelector('.sheet-body')?.scrollTo(0, 0) }
