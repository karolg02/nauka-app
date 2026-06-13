export interface BulkParsed {
  question: string
  multi: boolean
  options: { text: string; correct: boolean }[]
}

// Linia-kotwica z opcjami: "Pytanie N Wybierz wszystkie poprawne:" / "...Wybierz jedną odpowiedź:".
const ANCHOR = /Wybierz\s+(wszystkie\s+poprawne|jedn)/i
// Linie konczace liste opcji.
const STOP =
  /^(informacja zwrotna|twoja odpowied|prawid[łl]ow|poprawn\w*\s+odpowied|poprawnie$|niepoprawnie$|punkty|oflaguj|tre[śs][ćc] pytania)/i
// Linia z poprawnymi odpowiedziami. Warianty Moodle:
//  - "Prawidłowymi odpowiedziami są: ..."   (wielokrotny)
//  - "Prawidłową odpowiedzią jest: ..."
//  - "Poprawna odpowiedź to: ..."           (jednokrotny)
const CORRECT_LINE = /^(?:prawid[łl]ow|poprawn).*odpowied.*?:\s*(.+)/i

function norm(s: string): string {
  return s.toLowerCase().replace(/\s+/g, ' ').trim()
}

/**
 * Parsuje pelny zrzut przegladu Moodle z wieloma pytaniami.
 * Wyciaga tresc, opcje i POPRAWNE (z linii "Prawidłowymi odpowiedziami są: ...").
 * Dopasowanie poprawnych przez zawieranie — odporne na przecinki wewnatrz opcji.
 */
export function parseMoodleBulk(raw: string): BulkParsed[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  const anchors: number[] = []
  lines.forEach((l, i) => {
    if (ANCHOR.test(l)) anchors.push(i)
  })

  const out: BulkParsed[] = []
  anchors.forEach((a, k) => {
    const end = k + 1 < anchors.length ? anchors[k + 1] : lines.length
    const question = a - 1 >= 0 ? lines[a - 1] : ''
    const multi = /wszystkie\s+poprawne/i.test(lines[a])

    const options: string[] = []
    for (let i = a + 1; i < end; i++) {
      if (STOP.test(lines[i])) break
      options.push(lines[i])
    }

    let correctRaw = ''
    for (let i = a + 1; i < end; i++) {
      const m = lines[i].match(CORRECT_LINE)
      if (m) {
        correctRaw = m[1]
        break
      }
    }
    const correctNorm = norm(correctRaw)
    const opts = options.map((text) => ({
      text,
      correct: correctNorm.length > 0 && correctNorm.includes(norm(text))
    }))

    if (question && opts.length >= 2) out.push({ question, multi, options: opts })
  })

  return out
}
