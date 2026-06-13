import { useState } from 'react'
import type { JSX } from 'react'
import type { NewQuestion, ImportResult } from '../../../shared/types'
import { parseMoodleBulk, type BulkParsed } from '../lib/parseMoodleBulk'

interface Props {
  onSave: (questions: NewQuestion[]) => Promise<ImportResult>
}

function savedNote(r: ImportResult): string {
  return `Dodano ${r.added} pytań` + (r.skipped > 0 ? `, pominięto ${r.skipped} duplikatów.` : '.')
}

const letter = (i: number): string => String.fromCharCode(65 + i)

export function BulkImport({ onSave }: Props): JSX.Element {
  const [raw, setRaw] = useState('')
  const [items, setItems] = useState<BulkParsed[]>([])
  const [note, setNote] = useState('')

  function parse(): void {
    const parsed = parseMoodleBulk(raw)
    if (parsed.length === 0) {
      setNote('Nie rozpoznano pytań. Upewnij się, że wkleiłeś pełny przegląd z Moodle.')
      return
    }
    setItems(parsed)
    const noCorrect = parsed.filter((p) => !p.options.some((o) => o.correct)).length
    setNote(
      `Rozpoznano ${parsed.length} pytań.` +
        (noCorrect > 0 ? ` ${noCorrect} bez wykrytej poprawnej — zaznacz ręcznie.` : '')
    )
  }

  function toggle(qi: number, oi: number): void {
    setItems((prev) =>
      prev.map((it, i) =>
        i !== qi
          ? it
          : { ...it, options: it.options.map((o, j) => (j === oi ? { ...o, correct: !o.correct } : o)) }
      )
    )
  }

  function removeItem(qi: number): void {
    setItems((prev) => prev.filter((_, i) => i !== qi))
  }

  const ready = items.filter((it) => it.options.some((o) => o.correct))

  async function save(): Promise<void> {
    if (ready.length === 0) {
      setNote('Żadne pytanie nie ma zaznaczonej poprawnej odpowiedzi.')
      return
    }
    const payload: NewQuestion[] = ready.map((it) => ({
      question: it.question,
      multi: it.options.filter((o) => o.correct).length > 1,
      answers: it.options.map((o) => ({ text: o.text, correct: o.correct }))
    }))
    try {
      const res = await onSave(payload)
      setItems([])
      setRaw('')
      setNote(savedNote(res))
    } catch (e) {
      setNote('Błąd zapisu: ' + (e as Error).message)
    }
  }

  return (
    <div>
      <div className="muted" style={{ marginBottom: 8 }}>
        Wklej cały przegląd próby z Moodle (wiele pytań). Poprawne odpowiedzi zostaną wykryte z
        linii „Prawidłowymi odpowiedziami są: …”.
      </div>
      <textarea
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        placeholder={'Wklej tu cały tekst z wieloma pytaniami…'}
        spellCheck={false}
        style={{ minHeight: 180 }}
      />
      <div className="row" style={{ marginTop: 10 }}>
        <button className="primary" onClick={parse} disabled={!raw.trim()}>
          Parsuj
        </button>
        {items.length > 0 && (
          <button
            onClick={() => {
              setItems([])
              setNote('')
            }}
          >
            Wyczyść
          </button>
        )}
      </div>
      {note && <div className="toast ok">{note}</div>}

      {items.length > 0 && (
        <>
          <div className="section-title">Rozpoznane pytania ({items.length})</div>
          {items.map((it, qi) => {
            const correctCount = it.options.filter((o) => o.correct).length
            return (
              <div key={qi} className="card">
                <div className="row">
                  <div style={{ flex: 1, fontWeight: 600 }}>
                    {qi + 1}. {it.question}
                  </div>
                  {it.multi && <span className="badge">wielokrotny</span>}
                  {correctCount === 0 && <span className="badge">brak poprawnej</span>}
                  <button className="icon-btn danger" onClick={() => removeItem(qi)} title="Usuń">
                    ✕
                  </button>
                </div>
                <div className="stage-opts" style={{ marginTop: 8 }}>
                  {it.options.map((o, oi) => (
                    <button
                      key={oi}
                      className={o.correct ? 'stage-opt correct' : 'stage-opt'}
                      onClick={() => toggle(qi, oi)}
                    >
                      <span className="check">{o.correct ? '✓' : ''}</span>
                      <strong style={{ marginRight: 6 }}>{letter(oi)})</strong>
                      {o.text}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
          <button className="primary" onClick={save} disabled={ready.length === 0}>
            Zapisz do testu ({ready.length})
          </button>
        </>
      )}
    </div>
  )
}
