const PATHS = {
  book: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3ZM5 17a3 3 0 0 1 3-3h11M9 8h6',
  calendar: 'M4 6h16v14H4ZM4 10h16M8 3v4M16 3v4M8 14h2M14 14h2',
  moon: 'M19 15A8 8 0 0 1 9 5a8 8 0 1 0 10 10Z',
  coin: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM8.5 7l3.5 5 3.5-5M12 12v5M9 12.500h6M9 15h6',
  wait: 'M6 3h12M6 21h12M8 3v3c0 3 3 4 3 6s-3 3-3 6v3M16 3v3c0 3-3 4-3 6s3 3 3 6v3M11 18h2',
  hand: 'M8 13V6a1.5 1.5 0 0 1 3 0v5V4.500a1.5 1.5 0 0 1 3 0V11V6a1.5 1.5 0 0 1 3 0v8c0 4-2 7-6 7-3 0-4-1-6-4l-2-4c1-1 2-1 3 0Z',
  eye: 'M2 12c5-8 15-8 20 0-5 8-15 8-20 0ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  letter: 'M3 6h18v13H3ZM3 7l9 7 9-7',
  phone: 'M6 3h4l1 5-2 2c1 2 3 4 5 5l2-2 5 1v4c0 2-1 3-3 3C10 21 3 14 3 6c0-2 1-3 3-3Z',
  home: 'M12 20C4 14 3 10 5 7s6-2 7 1c1-3 5-4 7-1s1 7-7 13Z',
  cloud: 'M7 18a4 4 0 0 1 0-8 5 5 0 0 1 10-1 4.5 4.5 0 0 1 0 9ZM6 21h.01',
  close: 'M6 6l12 12M18 6 6 18',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v5l4 2',
  door: 'M6 21V3h12v18M3 21h18M14 12h.01',
  people: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3 20c0-8 12-8 12 0M16 11a2.5 2.5 0 1 0 0-5M17 14c3 0 4 3 4 6',
  house: 'M4 20V10l8-6 8 6v10ZM9.500 20v-6h5v6',
  umbrella: 'M3 12a9 9 0 0 1 18 0ZM12 12v7a2 2 0 0 0 4 0M12 3V1.5',
}
export type IconName = keyof typeof PATHS

/** 24×24 の線の絵。言葉と必ず一緒に使う */
export const IconPath = ({ name }: { name: IconName }) => <path d={PATHS[name]} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
export const Icon = ({ name }: { name: IconName }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><IconPath name={name} /></svg>
