// Our own small drawings. Each plays once and rests in its final state; only loading repeats (styles in index.css).

import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/utils'

function Art({
  width,
  height,
  className,
  children,
}: {
  width: number
  height: number
  className?: string
  children: ReactNode
}) {
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      aria-hidden="true"
      className={cn('art mx-auto block h-auto max-w-full', className)}
    >
      {children}
    </svg>
  )
}

const QUESTION = 'M9 11C9 4 14 0 20.5 0S32 4.5 32 11c0 9-11.5 9.5-11.5 19'

function QuestionStroke({ x, y, className }: { x: number; y: number; className?: string }) {
  return (
    <g className={className}>
      <path
        pathLength={1}
        className="art-draw stroke-foreground"
        transform={`translate(${x} ${y})`}
        d={QUESTION}
        fill="none"
        strokeWidth={8}
        strokeLinecap="round"
      />
    </g>
  )
}

const DEPTH_FILL = ['fill-depth-1', 'fill-depth-2', 'fill-depth-3'] as const

function Bar({
  x,
  y,
  width,
  depth,
  className,
  delay = 0,
}: {
  x: number
  y: number
  width: number
  depth: number
  className: string
  delay?: number
}) {
  const style: CSSProperties = { animationDelay: `${delay}s` }
  return (
    <rect x={x} y={y} width={width} height={16} rx={5} className={cn(DEPTH_FILL[depth], className)} style={style} />
  )
}

/** The home drawing: a question digging down through the levels to the floor. */
export function DigArt() {
  return (
    <Art width={320} height={230}>
      <QuestionStroke x={140} y={8} />
      <Bar x={30} y={78} width={260} depth={0} className="art-rise" delay={0.25} />
      <Bar x={60} y={108} width={200} depth={1} className="art-rise" delay={0.4} />
      <Bar x={90} y={138} width={140} depth={2} className="art-rise" delay={0.55} />
      <path
        className="art-fade stroke-foreground"
        d="M160 52v128"
        fill="none"
        strokeWidth={3}
        strokeDasharray="3 9"
        strokeLinecap="round"
      />
      <circle className="art-drop fill-link" cx={160} cy={191} r={9} />
      <rect className="art-slam fill-link" x={20} y={202} width={280} height={12} rx={4} />
    </Art>
  )
}

/** A finished session: the levels stacked and the question standing on them. */
export function DoneArt() {
  return (
    <Art width={160} height={150}>
      <Bar x={20} y={116} width={120} depth={2} className="art-rise" />
      <Bar x={36} y={94} width={88} depth={1} className="art-rise" delay={0.15} />
      <Bar x={52} y={72} width={56} depth={0} className="art-rise" delay={0.3} />
      <QuestionStroke x={60} y={18} className="art-land" />
    </Art>
  )
}

export function NoFloorArt() {
  return (
    <Art width={160} height={130}>
      <QuestionStroke x={60} y={18} className="art-drop" />
      <path
        d="M20 110h36M70 118l20-6M108 110h32"
        fill="none"
        className="stroke-link"
        strokeWidth={8}
        strokeLinecap="round"
      />
    </Art>
  )
}

export function BrokenArt() {
  return (
    <Art width={160} height={100}>
      <rect className="art-tip-left fill-link" x={14} y={52} width={62} height={14} rx={4} />
      <rect className="art-tip-right fill-link" x={86} y={52} width={62} height={14} rx={4} />
      <path
        className="art-draw stroke-foreground"
        pathLength={1}
        d="M80 20l-8 18h14l-8 18"
        fill="none"
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Art>
  )
}

export function SeekArt() {
  return (
    <Art width={120} height={90}>
      <g className="art-seek stroke-muted-foreground" fill="none" strokeLinecap="round">
        <circle cx={52} cy={40} r={24} strokeWidth={6} />
        <path d="M70 58l20 18" strokeWidth={7} />
      </g>
    </Art>
  )
}

export function LoadingArt() {
  return (
    <Art width={120} height={70}>
      {[0, 1, 2].map((i) => (
        <Bar
          key={i}
          x={10 + i * 14}
          y={8 + i * 22}
          width={100 - i * 28}
          depth={i}
          className="art-pulse"
          delay={i * 0.18}
        />
      ))}
    </Art>
  )
}

export function HadArt() {
  return (
    <Art width={64} height={64} className="size-11">
      <circle cx={32} cy={32} r={28} fill="none" className="stroke-depth-1" strokeWidth={5} />
      <path
        className="art-draw stroke-link"
        pathLength={1}
        d="m19 33 9 9 18-19"
        fill="none"
        strokeWidth={6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Art>
  )
}

export function AgainArt() {
  return (
    <Art width={64} height={64} className="size-11">
      <g className="art-spin stroke-depth-2" fill="none" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
        <path d="M52 32a20 20 0 1 1-7-15" />
        <path d="M47 6l-1 12-12-1" />
      </g>
    </Art>
  )
}

/** The speaker beside a covered answer: say it aloud first. */
export function SpeakIcon() {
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
      className="shrink-0 text-link"
    >
      <path d="M4 10v4h3l5 4V6L7 10z" />
      <path className="art-wave" d="M16 9a4 4 0 0 1 0 6" />
      <path className="art-wave [animation-delay:0.55s]" d="M19 6.5a8 8 0 0 1 0 11" />
    </svg>
  )
}
