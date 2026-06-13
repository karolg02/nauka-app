import { useState } from 'react'
import type { JSX } from 'react'
import type { NewQuestion, Answer, ImportResult } from '../../../shared/types'

const SAMPLE = `[
  {
    "pytanie": "Co przedstawia wykres ramka-wąsy?",
    "odpowiedzi": ["wariancję", "wykres rozrzutu", "rozkład zmiennej", "zmienność zmiennej"],
    "poprawne": [3, 4]
  }
]`

/** Parsuje + waliduje JSON. Wspiera nowy format (odpowiedzi/poprawne) i stary (A/B/C/D/poprawna). */
function parseQuestions(raw: string): { ok: NewQuestion[] } | { errors: string[] } {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch (e) {
    return { errors: ['Niepoprawny JSON: ' + (e as Error).message] }
  }
  if (!Array.isArray(data)) {
    return { errors: ['JSON musi być tablicą obiektów [ {...}, {...} ].'] }
  }

  const errors: string[] = []
  const out: NewQuestion[] = []

  data.forEach((item, i) => {
    const idx = `Pytanie #${i + 1}: `
    if (typeof item !== 'object' || item === null) {
      errors.push(idx + 'nie jest obiektem.')
      return
    }
    const o = item as Record<string, unknown>
    const pytanie = typeof o.pytanie === 'string' ? o.pytanie.trim() : ''
    if (!pytanie) {
      errors.push(idx + 'brak/puste pole "pytanie".')
      return
    }

    let answers: Answer[] | null = null

    if (Array.isArray(o.odpowiedzi)) {
      // Nowy format
      const opts = o.odpowiedzi
      const poprawne = o.poprawne
      if (!opts.every((x) => typeof x === 'string' && x.trim())) {
        errors.push(idx + '"odpowiedzi" musi być tablicą niepustych tekstów.')
        return
      }
      if (opts.length < 2) {
        errors.push(idx + 'potrzebne min. 2 odpowiedzi.')
        return
      }
      if (!Array.isArray(poprawne) || poprawne.length === 0) {
        errors.push(idx + '"poprawne" musi być tablicą indeksów (1-based), min. 1.')
        return
      }
      const bad = poprawne.some((n) => typeof n !== 'number' || n < 1 || n > opts.length)
      if (bad) {
        errors.push(idx + `"poprawne" poza zakresem 1..${opts.length}.`)
        return
      }
      const correctSet = new Set(poprawne as number[])
      answers = (opts as string[]).map((text, j) => ({
        text: text.trim(),
        correct: correctSet.has(j + 1)
      }))
    } else if (typeof o.A === 'string') {
      // Stary format A/B/C/D + poprawna
      const letters = ['A', 'B', 'C', 'D']
      const texts = letters.map((l) => (typeof o[l] === 'string' ? (o[l] as string).trim() : ''))
      if (!texts.every(Boolean)) {
        errors.push(idx + 'stary format wymaga pól A, B, C, D.')
        return
      }
      const poprawna = o.poprawna
      if (typeof poprawna !== 'string' || !letters.includes(poprawna)) {
        errors.push(idx + '"poprawna" musi być A, B, C lub D.')
        return
      }
      answers = texts.map((text, j) => ({ text, correct: letters[j] === poprawna }))
    } else {
      errors.push(idx + 'brak "odpowiedzi" (nowy format) ani "A".."D" (stary format).')
      return
    }

    const multi = answers.filter((a) => a.correct).length > 1
    out.push({ question: pytanie, multi, answers })
  })

  if (errors.length) return { errors }
  if (out.length === 0) return { errors: ['Brak pytań do dodania.'] }
  return { ok: out }
}

interface Props {
  onImport: (questions: NewQuestion[]) => Promise<ImportResult>
}

export function JsonImport({ onImport }: Props): JSX.Element {
  const [raw, setRaw] = useState('')
  const [errors, setErrors] = useState<string[]>([])
  const [okMsg, setOkMsg] = useState('')

  async function handleImport(): Promise<void> {
    setOkMsg('')
    const res = parseQuestions(raw)
    if ('errors' in res) {
      setErrors(res.errors)
      return
    }
    setErrors([])
    const result = await onImport(res.ok)
    setOkMsg(
      `Dodano ${result.added} pytań` +
        (result.skipped > 0 ? `, pominięto ${result.skipped} duplikatów.` : '.')
    )
    setRaw('')
  }

  return (
    <div>
      <textarea
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        placeholder={SAMPLE}
        spellCheck={false}
      />
      <div className="row" style={{ marginTop: 10 }}>
        <button className="primary" onClick={handleImport} disabled={!raw.trim()}>
          Importuj JSON
        </button>
        <button onClick={() => setRaw(SAMPLE)}>Wstaw przykład</button>
      </div>
      {errors.length > 0 && <div className="toast err">{errors.join('\n')}</div>}
      {okMsg && <div className="toast ok">{okMsg}</div>}
    </div>
  )
}
