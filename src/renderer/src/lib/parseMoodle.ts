export interface ParsedQuestion {
  question: string
  options: string[]
  multi: boolean
}

// Linia oddzielajaca naglowek pytania od opcji (Moodle).
const MARKER_RE = /(wybierz\s+(wszystkie|jedn|poprawn)|pytanie\s*\d)/i
// Linie feedbacku — od nich konczymy zbieranie opcji.
const STOP_RE =
  /(informacja zwrotna|twoja odpowied|poprawnie wybra|prawid[łl]owa odpowied|punkty (dla|za)|^poprawnie$|^niepoprawnie$|^punkty)/i

/**
 * Parsuje tekst pytania skopiowany z Moodle.
 * Wyciaga: tresc pytania, opcje, czy wielokrotny wybor.
 * NIE ustala poprawnych — plain text gubi znaczniki, uzytkownik klika recznie.
 * Zwraca null gdy tekst nie wyglada na pytanie.
 */
export function parseMoodle(raw: string): ParsedQuestion | null {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  if (lines.length < 3) return null

  const multi = /wszystkie\s+poprawne/i.test(raw)

  const markerIdx = lines.findIndex((l) => MARKER_RE.test(l))
  let question: string
  let optStart: number
  if (markerIdx >= 0) {
    question = lines.slice(0, markerIdx).join(' ').trim()
    optStart = markerIdx + 1
  } else {
    question = lines[0]
    optStart = 1
  }

  const options: string[] = []
  for (let i = optStart; i < lines.length; i++) {
    if (STOP_RE.test(lines[i])) break
    options.push(lines[i])
  }

  if (!question || options.length < 2) return null
  return { question, options, multi }
}
