// The question page's one downward thread: your answer, the why, then each follow-up, then the floor. A step is how
// far the reader has opened it: 0 is all covered, and each follow-up takes two (the question, then its answer).

/** The step at which everything is open and the floor shows. */
export const floorStep = (followUps: number): number => 2 + 2 * followUps

/** The label on the one main button, or `null` at the floor, where the reader rates themself instead. */
export function nextLabel(step: number, followUps: number): string | null {
  if (step >= floorStep(followUps)) return null
  if (step === 0) return 'Check my answer'
  if (step === 1) return 'Now ask why'
  // From here even steps show the next follow-up and odd ones its answer.
  if (step % 2 === 1) return 'Check my answer'
  return step === 2 ? 'Try the follow-up' : 'Next follow-up'
}

export const answerShown = (step: number): boolean => step >= 1
export const whyShown = (step: number): boolean => step >= 2
export const followUpShown = (step: number, index: number): boolean => step >= 3 + 2 * index
export const followUpAnswered = (step: number, index: number): boolean => step >= 4 + 2 * index

/** The id of the heading or text the last press revealed, which takes focus. */
export function revealedId(step: number): string | null {
  if (step <= 0) return null
  if (step === 1) return 'tldr'
  if (step === 2) return 'answer'
  const index = Math.floor((step - 3) / 2)
  return step % 2 === 1 ? `follow-up-${index}` : `follow-up-${index}-answer`
}

/** The id a `#part` link asks for, or `null` when there is none to open; `#main` is only the skip link. */
export const linkedPart = (hash: string): string | null => (hash.length > 1 && hash !== '#main' ? hash.slice(1) : null)

/** Which of the three levels the reader is on, for the depth list: 0 your answer, 1 why, 2 follow-ups. */
export const currentLevel = (step: number): number => (step < 2 ? 0 : step < 3 ? 1 : 2)
