import { Cover } from '@/components/thread/Cover'
import { Level } from '@/components/thread/Level'
import { RunExamples } from '@/components/thread/RunExample'
import { Html } from '@/components/question/Html'
import { InlineHtml } from '@/components/question/InlineHtml'
import type { QuestionPage as QuestionData } from '@/questions/types'
import { answerShown, followUpAnswered, followUpShown, whyShown } from '@/questions/thread'
import { cn } from '@/lib/utils'

const CODE_STYLE = '[&_code]:font-mono [&_code]:text-[0.93em]'
const HEADING = 'scroll-mt-20 outline-none focus-visible:outline-3 focus-visible:outline-ring'
const LEVEL_HEADING = cn(HEADING, 'mb-3 text-xl font-semibold')
const SUB_HEADING = cn(HEADING, 'mt-6 mb-2 text-lg font-semibold')

interface ThreadProps {
  content: QuestionData
  step: number
  landed: number | null
}

/** Your answer, then why, then each follow-up, then the floor: one page that only grows downwards. */
export function Thread({ content, step, landed }: ThreadProps) {
  return (
    <>
      <Level depth={0} lands={false} labelledBy="tldr">
        <h2 id="tldr" tabIndex={-1} className={LEVEL_HEADING}>
          Your answer
        </h2>
        {!answerShown(step) && <Cover>Say it out loud first, in about 30 seconds. Then check yourself.</Cover>}
        <div data-covered={!answerShown(step) || undefined} className={cn(landed === 1 && 'lands')}>
          <p className="rounded-xl bg-tldr px-4 py-4 text-lg leading-relaxed text-tldr-foreground">
            <InlineHtml html={content.tldrHtml} className={CODE_STYLE} />
          </p>
          <section aria-labelledby="example">
            <h3 id="example" className={SUB_HEADING}>
              Example
            </h3>
            <Html html={content.exampleHtml} />
            <RunExamples examples={content.runnable} />
          </section>
        </div>
      </Level>

      <Level depth={1} lands={landed === 2} covered={!whyShown(step)} labelledBy="answer">
        <h2 id="answer" tabIndex={-1} className={LEVEL_HEADING}>
          Now, why?
        </h2>
        <Html html={content.answerHtml} />
        <section aria-labelledby="pitfalls">
          <h3 id="pitfalls" className={SUB_HEADING}>
            Where people slip
          </h3>
          <Html html={content.pitfallsHtml} />
        </section>
      </Level>

      {content.followUps.length > 0 && (
        <div id="follow-ups">
          {content.followUps.map((followUp, index) => {
            const heading = `follow-up-${index}`
            const answered = followUpAnswered(step, index)
            return (
              <Level
                key={heading}
                depth={2}
                lands={landed === 3 + 2 * index}
                covered={!followUpShown(step, index)}
                labelledBy={heading}
              >
                <p className="text-muted-foreground">
                  They might ask next · {index + 1} of {content.followUps.length}
                </p>
                <h2
                  id={heading}
                  tabIndex={-1}
                  className={cn(HEADING, 'mt-1 mb-3 text-[1.3125rem] leading-snug font-semibold')}
                >
                  <InlineHtml html={followUp.questionHtml} className={CODE_STYLE} />
                </h2>
                {!answered && <Cover>Have a go before you look.</Cover>}
                <p
                  id={`${heading}-answer`}
                  tabIndex={-1}
                  data-covered={!answered || undefined}
                  className={cn(HEADING, 'text-lg leading-relaxed', landed === 4 + 2 * index && 'lands')}
                >
                  <InlineHtml html={followUp.answerHtml} className={CODE_STYLE} />
                </p>
              </Level>
            )
          })}
        </div>
      )}
    </>
  )
}
