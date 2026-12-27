import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useHydrated } from '@/hooks/useHydrated'
import { RUN_LIMIT_MS, sandboxDocument, workerSource } from '@/lib/runSandbox'
import { playSound } from '@/lib/sound'
import type { RunnableExample } from '@/questions/types'

const BUTTON = 'h-11 rounded-lg px-4 text-base font-semibold'
const WAITING = 'Say what it prints, then press Run.'

/** The box opens from a button that then goes away, so focus moves to what it led to. */
const takeFocus = (node: HTMLTextAreaElement | null) => node?.focus()

/** Runs one piece of code in a fresh sandboxed frame and collects what it prints. */
function useSandbox() {
  const [output, setOutput] = useState(WAITING)
  const stop = useRef<() => void>(() => {})
  useEffect(() => () => stop.current(), [])

  const run = useCallback((source: string) => {
    stop.current()
    setOutput('Running…')
    const frame = document.createElement('iframe')
    frame.setAttribute('sandbox', 'allow-scripts')
    frame.hidden = true
    const lines: string[] = []
    const end = (note?: string) => {
      stop.current()
      setOutput([...lines, ...(note ? [note] : [])].join('\n') || '(nothing was printed)')
    }
    // The frame stops its own worker; this covers a frame that never answers.
    const timer = window.setTimeout(() => end('Code cannot run in this browser.'), RUN_LIMIT_MS + 1500)
    const receive = (event: MessageEvent<{ ready?: boolean; line?: string; done?: boolean; note?: string }>) => {
      // A sandboxed frame has no origin of its own, which arrives as the string "null".
      if (event.source !== frame.contentWindow || event.origin !== 'null') return
      const { ready, line, done, note } = event.data
      // "*" is the only target an opaque origin accepts, and the message is just the reader's own code.
      if (ready)
        frame.contentWindow?.postMessage({ source }, '*') // NOSONAR
      else if (typeof line === 'string') {
        lines.push(line)
        setOutput(lines.join('\n'))
      } else if (done) end(note)
    }
    stop.current = () => {
      window.clearTimeout(timer)
      window.removeEventListener('message', receive)
      frame.remove()
    }
    window.addEventListener('message', receive)
    frame.srcdoc = sandboxDocument()
    document.body.appendChild(frame)
  }, [])

  const reset = () => {
    stop.current()
    setOutput(WAITING)
  }

  return { output, run, reset }
}

function RunExample({ example, number }: { example: RunnableExample; number: number }) {
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState(example.code)
  const { output, run, reset } = useSandbox()

  if (!open)
    return (
      <Button variant="outline" className={`mt-3 ${BUTTON}`} onClick={() => setOpen(true)}>
        Guess the output, then run it
      </Button>
    )
  return (
    <div className="mt-3 flex flex-col gap-2">
      <textarea
        ref={takeFocus}
        value={code}
        onChange={(event) => setCode(event.target.value)}
        rows={Math.min(code.split('\n').length + 1, 18)}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        aria-label={`Code you can change, example ${number}`}
        className="w-full rounded-xl border border-input bg-code p-3 font-mono text-[0.9375rem] leading-relaxed outline-none [font-variant-ligatures:none] [white-space:pre] focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
      />
      <div className="flex gap-2">
        <Button
          className={BUTTON}
          onClick={() => {
            playSound('open')
            run(workerSource(code, example.sloppy))
          }}
        >
          Run
        </Button>
        <Button
          variant="outline"
          className={BUTTON}
          onClick={() => {
            setCode(example.code)
            reset()
          }}
        >
          Reset
        </Button>
      </div>
      <pre
        role="status"
        // Long output scrolls, so the keyboard has to be able to reach it (axe: scrollable-region-focusable).
        tabIndex={0} // NOSONAR
        className="max-h-64 overflow-auto rounded-xl border bg-code p-3 font-mono text-[0.9375rem] whitespace-pre-wrap"
      >
        {output}
      </pre>
    </div>
  )
}

/** "Guess the output, then run it", under the examples that can run. */
export function RunExamples({ examples }: { examples: RunnableExample[] }) {
  // Nothing to offer without scripts.
  if (!useHydrated()) return null
  return (
    <div className="print:hidden">
      {examples.map((example, index) => (
        <RunExample key={example.code} example={example} number={index + 1} />
      ))}
    </div>
  )
}
