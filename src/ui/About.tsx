import { useEffect, useRef } from 'react'

/** 表紙から開く、遊ぶ前に知っておいてほしいこと */
export function About({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => { ref.current?.showModal(); title.current?.focus() }, [])
  return (
    <dialog ref={ref} onClose={close} aria-labelledby="about-title">
      <h2 id="about-title" ref={title} tabIndex={-1}>このゲームについて</h2>
      <p>猫のくせを見つけて、暮らしに合う家を探すゲームです。急ぐ場面はありません。いつでもやめて、続きから遊べます。</p>
      <ul>
        <li>物語に出てくる人、猫、団体、店は、架空のものです。</li>
        <li>日数、お金、手続きは、遊びのために短く、簡単にしています。</li>
        <li>猫の体調や、法律のことで困った時は、動物病院や、お住まいの自治体に相談してください。</li>
        <li>途中の記録は、この端末のブラウザの中にだけ、五つまで残ります。ブラウザのデータを消すと、記録も消えます。</li>
        <li>音は出ません。</li>
      </ul>
      <button className="primary" onClick={() => ref.current?.close()}>閉じる</button>
    </dialog>
  )
}
