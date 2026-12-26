// The one source of colour (R23). Each token is an OKLCH lightness and chroma per mode. Accent tokens turn with the
// reader's hue; the neutrals, syntax and depth colours keep fixed warm hues. `npm run theme:build` turns this into src/theme/palette.css; the social card imports it directly.

import { toHex, toLinearSrgb, type Rgb } from './oklch.ts'

export type Mode = 'light' | 'dark'

export interface Step {
  l: number
  c: number
  /** A hue in degrees if `fixed`, otherwise degrees added to the reader's hue. */
  h: number
  fixed?: true
}

/** An accent colour: it turns with the reader's hue. */
const accent = (l: number, c: number, h = 0): Step => ({ l, c, h })
/** A colour that stays as designed whatever accent the reader picks. */
const step = (l: number, c: number, h: number): Step => ({ l, c, h, fixed: true })

/** Default accent hue: rust. */
export const DEFAULT_HUE = 42

export const HUE_PRESETS = [
  { name: 'Rust', hue: 42 },
  { name: 'Teal', hue: 195 },
  { name: 'Green', hue: 145 },
  { name: 'Violet', hue: 300 },
  { name: 'Rose', hue: 5 },
] as const

const stepHue = ({ h, fixed }: Step, hue: number) => (fixed ? h : hue + h)

export const PALETTE = {
  light: {
    background: step(0.977, 0.007, 81),
    card: step(0.994, 0.006, 85),
    muted: step(0.937, 0.017, 76),
    border: step(0.878, 0.024, 76),
    inputBorder: step(0.56, 0.02, 60),
    foreground: step(0.263, 0.012, 45),
    mutedForeground: step(0.476, 0.019, 58),
    link: accent(0.485, 0.132),
    linkHover: accent(0.4, 0.115),
    onAccent: step(0.988, 0.009, 68),
    tldr: step(0.937, 0.017, 76),
    tldrForeground: step(0.263, 0.012, 45),
    code: step(0.948, 0.014, 78),
    output: step(0.915, 0.035, 80),
    depth1: step(0.747, 0.101, 66),
    depth2: step(0.584, 0.125, 52),
    depth3: step(0.388, 0.098, 42),
    depth4: step(0.3, 0.075, 40),
    syntaxKeyword: step(0.455, 0.133, 355),
    syntaxFunction: accent(0.485, 0.132),
    syntaxConstant: step(0.451, 0.083, 228),
    syntaxString: step(0.453, 0.113, 131),
  },
  dark: {
    background: step(0.187, 0.01, 53),
    card: step(0.215, 0.012, 56),
    muted: step(0.234, 0.017, 59),
    border: step(0.315, 0.021, 58),
    inputBorder: step(0.57, 0.025, 63),
    foreground: step(0.935, 0.015, 71),
    mutedForeground: step(0.728, 0.025, 63),
    link: accent(0.76, 0.122, 6),
    linkHover: accent(0.85, 0.085, 6),
    onAccent: step(0.197, 0.034, 45),
    tldr: step(0.234, 0.017, 59),
    tldrForeground: step(0.935, 0.015, 71),
    code: step(0.216, 0.014, 51),
    output: step(0.285, 0.04, 70),
    depth1: step(0.855, 0.085, 73),
    depth2: step(0.713, 0.127, 52),
    depth3: step(0.567, 0.13, 46),
    depth4: step(0.47, 0.115, 42),
    syntaxKeyword: step(0.773, 0.103, 349),
    syntaxFunction: accent(0.76, 0.122, 6),
    syntaxConstant: step(0.807, 0.071, 221),
    syntaxString: step(0.817, 0.113, 122),
  },
} as const satisfies Record<Mode, Record<string, Step>>

export type Token = keyof (typeof PALETTE)['light']

/** The CSS custom properties the app reads, and the palette token each takes its value from. */
export const CSS_TOKENS: readonly (readonly [property: string, token: Token])[] = [
  ['--background', 'background'],
  ['--foreground', 'foreground'],
  ['--card', 'card'],
  ['--card-foreground', 'foreground'],
  ['--popover', 'card'],
  ['--popover-foreground', 'foreground'],
  ['--primary', 'link'],
  ['--primary-foreground', 'onAccent'],
  ['--secondary', 'muted'],
  ['--secondary-foreground', 'foreground'],
  ['--muted', 'muted'],
  ['--muted-foreground', 'mutedForeground'],
  ['--accent', 'muted'],
  ['--accent-foreground', 'foreground'],
  ['--border', 'border'],
  ['--input', 'inputBorder'],
  ['--ring', 'link'],
  ['--link', 'link'],
  ['--link-hover', 'linkHover'],
  ['--tldr', 'tldr'],
  ['--tldr-foreground', 'tldrForeground'],
  ['--code', 'code'],
  ['--output', 'output'],
  ['--sidebar', 'card'],
  ['--sidebar-foreground', 'foreground'],
  ['--sidebar-primary', 'foreground'],
  ['--sidebar-primary-foreground', 'background'],
  ['--sidebar-accent', 'muted'],
  ['--sidebar-accent-foreground', 'foreground'],
  ['--sidebar-border', 'border'],
  ['--sidebar-ring', 'link'],
  ['--depth-from', 'depth1'],
  ['--depth-to', 'depth4'],
  ['--depth-1', 'depth1'],
  ['--depth-2', 'depth2'],
  ['--depth-3', 'depth3'],
  ['--depth-4', 'depth4'],
  // Shiki's css-variables theme (scripts/lib/markdown.ts) reads these.
  ['--shiki-foreground', 'foreground'],
  ['--shiki-background', 'code'],
  ['--shiki-token-comment', 'mutedForeground'],
  ['--shiki-token-punctuation', 'mutedForeground'],
  ['--shiki-token-parameter', 'foreground'],
  ['--shiki-token-keyword', 'syntaxKeyword'],
  ['--shiki-token-function', 'syntaxFunction'],
  ['--shiki-token-constant', 'syntaxConstant'],
  ['--shiki-token-string', 'syntaxString'],
  ['--shiki-token-string-expression', 'syntaxString'],
  ['--shiki-token-link', 'link'],
]

/**
 * Higher-contrast steps, used when the reader asks for it or the system prefers more contrast: text reaches 7:1,
 * borders and links get stronger. Only tokens that change are listed.
 */
export const HIGH_CONTRAST: Record<Mode, Partial<Record<Token, Step>>> = {
  light: {
    foreground: step(0.16, 0.012, 45),
    mutedForeground: step(0.36, 0.019, 58),
    border: step(0.55, 0.03, 70),
    inputBorder: step(0.42, 0.02, 60),
    link: accent(0.4, 0.13),
    linkHover: accent(0.3, 0.11),
    tldrForeground: step(0.16, 0.012, 45),
  },
  dark: {
    foreground: step(0.98, 0.01, 71),
    mutedForeground: step(0.84, 0.025, 63),
    border: step(0.62, 0.03, 58),
    inputBorder: step(0.7, 0.025, 63),
    link: accent(0.86, 0.09, 6),
    linkHover: accent(0.93, 0.06, 6),
    tldrForeground: step(0.98, 0.01, 71),
  },
}

/** Errors keep their own red in both modes: they must not change with the reader's accent. */
export const DESTRUCTIVE: Record<Mode, string> = { light: 'oklch(0.55 0.22 27)', dark: 'oklch(0.7 0.19 22)' }

/** Warnings keep their own hue whatever the accent: they must not look like a link. */
export const STATUS_HUES = { warn: 75 } as const

export type StatusName = keyof typeof STATUS_HUES

/** A tinted notice surface and the text on it; the text also reads on the page, card and muted surfaces. */
export const STATUS = {
  light: { surface: accent(0.954, 0.03), text: accent(0.419, 0.09) },
  dark: { surface: accent(0.297, 0.05), text: accent(0.858, 0.103) },
} as const

export function statusRgb(mode: Mode, name: StatusName, part: keyof (typeof STATUS)['light']): Rgb {
  const { l, c } = STATUS[mode][part]
  return toLinearSrgb(l, c, STATUS_HUES[name])
}

export function linearRgb(
  mode: Mode,
  token: Token,
  hue: number = DEFAULT_HUE,
  contrast: 'standard' | 'high' = 'standard',
): Rgb {
  const colour: Step = (contrast === 'high' && HIGH_CONTRAST[mode][token]) || PALETTE[mode][token]
  return toLinearSrgb(colour.l, colour.c, stepHue(colour, hue))
}

export function hex(mode: Mode, token: Token, hue: number = DEFAULT_HUE): string {
  return toHex(linearRgb(mode, token, hue))
}

const round = (value: number) => Number(value.toFixed(3))

function oklchCss({ l, c, h, fixed }: Step): string {
  const hue = fixed ? String(h) : h === 0 ? 'var(--hue)' : `calc(var(--hue) + ${h})`
  return `oklch(${round(l)} ${round(c)} ${hue})`
}

/** The generated stylesheet: every token as an `oklch()` colour around `var(--hue)`, the hue defaulting per mode. */
export function paletteCss(): string {
  const block = (selector: string, mode: Mode) => {
    const status = (Object.keys(STATUS_HUES) as StatusName[]).flatMap((name) => [
      `  --${name}: oklch(${round(STATUS[mode].surface.l)} ${round(STATUS[mode].surface.c)} ${STATUS_HUES[name]});`,
      `  --${name}-foreground: oklch(${round(STATUS[mode].text.l)} ${round(STATUS[mode].text.c)} ${STATUS_HUES[name]});`,
    ])
    const lines = [
      `  --hue: var(--hue-${mode}, ${DEFAULT_HUE});`,
      ...CSS_TOKENS.map(([property, token]) => `  ${property}: ${oklchCss(PALETTE[mode][token])};`),
      `  --accent-lc: ${round(PALETTE[mode].link.l)} ${round(PALETTE[mode].link.c)};`,
      ...status,
      `  --destructive: ${DESTRUCTIVE[mode]};`,
    ]
    return `${selector} {\n${lines.join('\n')}\n}`
  }
  const highContrast = (mode: Mode) =>
    CSS_TOKENS.filter(([, token]) => HIGH_CONTRAST[mode][token])
      .map(([property, token]) => `  ${property}: ${oklchCss(HIGH_CONTRAST[mode][token] as Step)};`)
      .join('\n')
  const high = (selector: string, mode: Mode, indent = '') =>
    `${indent}${selector} {\n${highContrast(mode).replaceAll('\n  ', `\n${indent}  `).replace(/^ {2}/, `${indent}  `)}\n${indent}}`
  return (
    [
      '/* Generated by scripts/theme.ts from src/theme/palette.ts. Do not edit. */',
      block(':root', 'light'),
      block('.dark', 'dark'),
      `${high(':root[data-contrast="high"]', 'light')}\n${high('.dark[data-contrast="high"]', 'dark')}`,
      `@media (prefers-contrast: more) {\n${high(':root', 'light', '  ')}\n${high('.dark', 'dark', '  ')}\n}`,
    ].join('\n\n') + '\n'
  )
}
