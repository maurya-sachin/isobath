const PATHS: Record<string, string> = {
  javascript:
    'M9 4c-2 0-3 1-3 3v2c0 2-1 3-2 3 1 0 2 1 2 3v2c0 2 1 3 3 3M15 4c2 0 3 1 3 3v2c0 2 1 3 2 3-1 0-2 1-2 3v2c0 2-1 3-3 3',
  typescript: 'M12 3 4 6v6c0 5 4 8 8 9 4-1 8-4 8-9V6zM9 12l2 2 4-4',
  'html-and-css': 'm8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16',
  react: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM16.5 13v7M13 16.5h7',
  browser: 'M3 5h18v14H3zM3 9h18M6.5 7h.01M9 7h.01',
}
/** Topics without a drawing of their own. */
const STACK = 'M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01M12 10v4'

export function TopicGlyph({ slug }: { slug: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={28}
      height={28}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="mb-2 text-link"
    >
      <path d={PATHS[slug] ?? STACK} />
    </svg>
  )
}
