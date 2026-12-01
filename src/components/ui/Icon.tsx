/** The few line icons the app needs, drawn on a 24px grid. */
const PATHS = {
  overview: 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z',
  members:
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20a6 6 0 0 1 12 0M16 4.5a3.5 3.5 0 0 1 0 6.5M17.5 14.5A6 6 0 0 1 21 20',
  matchups: 'M3 6h18v13H3zM3 7l9 7 9-7',
  audit: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6 6 18',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  'eye-off':
    'M10.600 5.100A10.900 10.900 0 0 1 12 5c6.500 0 10 7 10 7a18 18 0 0 1-2.400 3.200M6.600 6.600C3.700 8.400 2 12 2 12s3.500 7 10 7a10.400 10.400 0 0 0 5.400-1.600M9.900 9.900a3 3 0 0 0 4.200 4.200M3 3l18 18',
  gear: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4zM10.3 3h3.4l.5 2.4 1.7.7 2-1.3 2.4 2.4-1.3 2 .7 1.700 2.300.5v3.400l-2.300.5-.7 1.700 1.300 2-2.400 2.400-2-1.300-1.700.7-.5 2.300h-3.400l-.5-2.300-1.700-.7-2 1.300-2.400-2.400 1.300-2-.7-1.700L3 13.700v-3.400l2.400-.5.7-1.700-1.300-2 2.400-2.400 2 1.300 1.700-.7z',
  home: 'M3 11.5 12 4l9 7.5M5.5 10v10h5v-6h3v6h5V10',
  external: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  'sign-out': 'M10 4H4v16h6M14 8l4 4-4 4M18 12H9',
} as const

export type IconName = keyof typeof PATHS

export function Icon({
  name,
  className = 'size-5',
}: {
  name: IconName
  className?: string
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
