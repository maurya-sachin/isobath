// A topic's flashcards as an Anki text import file. Headers: https://docs.ankiweb.net/importing/text-files.html

import { SITE_NAME, SITE_URL } from '../../src/lib/site.ts'
import type { Flashcard } from '../../src/questions/types.ts'

/** Quotes a field so tabs, newlines and quotes inside it can't break the row. */
const field = (text: string) => `"${text.replaceAll('"', '""')}"`

/** `javascript/how-javascript-runs/ecmascript-engine-host` → `Whyfloor::javascript::how-javascript-runs`, a hierarchical Anki tag. */
function chapterTag(questionId: string): string {
  const [topic, chapter] = questionId.split('/')
  return [SITE_NAME, topic, chapter].join('::')
}

/**
 * Basic notes (front, back), HTML on; the back links to the question that explains the card.
 * Each note's GUID is the card id (`<topic>/<card>`), so re-importing updates a note even after its text is edited.
 * It depends only on the deck's file name and the card's `id`, never on the site's name or the card's position;
 * changing either makes Anki add a new note.
 * Decks imported before the GUID column have Anki's own GUIDs, so importing again adds every card a second time, once.
 */
export function ankiDeck(topicTitle: string, cards: Flashcard[]): string {
  const headers = [
    '#separator:tab',
    '#html:true',
    '#notetype:Basic',
    `#deck:${SITE_NAME}::${topicTitle}`,
    '#tags column:3',
    '#guid column:4',
  ]
  const rows = cards.map((card) => {
    const source = `<br><a href="${SITE_URL}/${card.question}">Read the full question</a>`
    const columns = [card.frontHtml, card.backHtml + source, chapterTag(card.question), card.id]
    return columns.map(field).join('\t')
  })
  return [...headers, ...rows].join('\n') + '\n'
}
