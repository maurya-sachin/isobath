// A topic's flashcards as an Anki text import file. Headers: https://docs.ankiweb.net/importing/text-files.html

import { SITE_NAME, SITE_URL } from '../../src/lib/site.ts'
import type { Flashcard } from '../../src/questions/types.ts'

/** Quotes a field so tabs, newlines and quotes inside it can't break the row. */
const field = (text: string) => `"${text.replaceAll('"', '""')}"`

/** The site's name when decks went out without card ids; those imports are filed under it. */
const OLD_NAME = 'isobath'

/** `javascript/how-javascript-runs/ecmascript-engine-host` → `Whyfloor::javascript::how-javascript-runs`, a hierarchical Anki tag. */
function chapterTag(name: string, questionId: string): string {
  const [topic, chapter] = questionId.split('/')
  return [name, topic, chapter].join('::')
}

/**
 * Basic notes (front, back), HTML on; the back links to the question that explains the card.
 * Each note's GUID is the card id (`<topic>/<card>`), so re-importing updates a note even after its text is edited.
 * It depends only on the deck's file name and the card's `id`, never on the site's name or the card's position;
 * changing either makes Anki add a new note.
 *
 * Decks imported before the GUID column have Anki's own GUIDs, which no file can name. `forOldImport` writes the file
 * for them: no GUID column, so Anki matches on the front and updates those notes, under the deck and tag names they have.
 */
export function ankiDeck(topicTitle: string, cards: Flashcard[], { forOldImport = false } = {}): string {
  const name = forOldImport ? OLD_NAME : SITE_NAME
  const headers = ['#separator:tab', '#html:true', '#notetype:Basic', `#deck:${name}::${topicTitle}`, '#tags column:3']
  if (!forOldImport) headers.push('#guid column:4')
  const rows = cards.map((card) => {
    const source = `<br><a href="${SITE_URL}/${card.question}">Read the full question</a>`
    const columns = [card.frontHtml, card.backHtml + source, chapterTag(name, card.question)]
    if (!forOldImport) columns.push(card.id)
    return columns.map(field).join('\t')
  })
  return [...headers, ...rows].join('\n') + '\n'
}
