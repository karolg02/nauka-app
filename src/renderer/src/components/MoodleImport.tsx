import { useEffect, useRef, useState } from 'react'
import type { JSX } from 'react'
import type { NewQuestion, SearchResult, ImportResult } from '../../../shared/types'
import { parseMoodle } from '../lib/parseMoodle'
import { findExisting } from '../lib/search'

interface Staged {
  question: string
  options: { text: string; correct: boolean }[]
}

interface Props {
  onSave: (questions: NewQuestion[]) => Promise<ImportResult>
}

export function MoodleImport({ onSave }: Props): JSX.Element {
  const [staged, setStaged] = useState<Staged[]>([])
  const [found, setFound] = useState<SearchResult[]>([])
  const [raw, setRaw] = useState('')
  const [watching, setWatching] = useState(false)
  const [note, setNote] = useState('')

  // Wszystkie pytania z bazy — do sprawdzania duplikatow. Ref, by closure schowka nie byl stale.
  const allRef = useRef<SearchResult[]>([])
  async function refreshAll(): Promise<void> {
    allRef.current = await window.api.allQuestions()
  }
  useEffect(() => {
    refreshAll()
  }, [])

  /** Parsuje tekst. Jesli pytanie juz w bazie -> pokaz odpowiedz. Inaczej -> poczekalnia. */
  function intake(text: string): 'found' | 'staged' | 'none' {
    const p = parseMoodle(text)
    if (!p) return 'none'
    const existing = findExisting(allRef.current, p.question)
    if (existing) {
      setFound((prev) =>
        prev.some((f) => f.id === existing.id) ? prev : [existing, ...prev]
      )
      return 'found'
    }
    setStaged((prev) => [...prev, { question: p.question, options: p.options.map((t) => ({ text: t, correct: false })) }])
    return 'staged'
  }

  // Tryb odczytu schowka.
  useEffect(() => {
    if (!watching) return
    window.api.startClipboard()
    const off = window.api.onClipboard((text) => {
      const r = intake(text)
      if (r === 'found') setNote('To pytanie już masz — odpowiedź poniżej.')
      else if (r === 'staged') setNote('Nowe pytanie — dodane do poczekalni.')
    })
    return () => {
      off()
      window.api.stopClipboard()
    }
  }, [watching])

  function parseManual(): void {
    const r = intake(raw)
    if (r === 'none') {
      setNote('Nie rozpoznano pytania w tekście.')
      return
    }
    setRaw('')
    setNote(r === 'found' ? 'To pytanie już masz — odpowiedź poniżej.' : 'Dodane do poczekalni.')
  }

  function toggleCorrect(qi: number, oi: number): void {
    setStaged((prev) =>
      prev.map((s, i) =>
        i !== qi
          ? s
          : { ...s, options: s.options.map((o, j) => (j === oi ? { ...o, correct: !o.correct } : o)) }
      )
    )
  }

  function removeStaged(qi: number): void {
    setStaged((prev) => prev.filter((_, i) => i !== qi))
  }

  const ready = staged.filter((s) => s.options.some((o) => o.correct))

  async function saveAll(): Promise<void> {
    if (ready.length === 0) {
      setNote('Zaznacz poprawne odpowiedzi przynajmniej w jednym pytaniu.')
      return
    }
    const payload: NewQuestion[] = ready.map((s) => ({
      question: s.question,
      multi: s.options.filter((o) => o.correct).length > 1,
      answers: s.options.map((o) => ({ text: o.text, correct: o.correct }))
    }))
    try {
      const res = await onSave(payload)
      setStaged([])
      await refreshAll()
      setNote(
        `Dodano ${res.added} pytań` +
          (res.skipped > 0 ? `, pominięto ${res.skipped} duplikatów.` : '.')
      )
    } catch (e) {
      setNote('Błąd zapisu: ' + (e as Error).message)
    }
  }

  return (
    <div>
      <div className="row" style={{ marginBottom: 10 }}>
        <button className={watching ? 'primary' : ''} onClick={() => setWatching((w) => !w)}>
          {watching ? '⏺ Odczyt schowka WŁĄCZONY' : 'Włącz odczyt schowka'}
        </button>
        <span className="muted">
          {watching
            ? 'Kopiuj pytania z Moodle — istniejące pokażą odpowiedź, nowe trafią do poczekalni.'
            : 'Albo wklej ręcznie poniżej.'}
        </span>
      </div>

      <textarea
        value={raw}
        onChange={(e) => setRaw(e.target.value)}
        placeholder={'Wklej skopiowane pytanie z Moodle…'}
        spellCheck={false}
        style={{ minHeight: 120 }}
      />
      <div className="row" style={{ marginTop: 10 }}>
        <button className="primary" onClick={parseManual} disabled={!raw.trim()}>
          Sprawdź / dodaj
        </button>
        {(staged.length > 0 || found.length > 0) && (
          <button
            onClick={() => {
              setStaged([])
              setFound([])
            }}
          >
            Wyczyść
          </button>
        )}
      </div>
      {note && <div className="toast ok">{note}</div>}

      {found.length > 0 && (
        <>
          <div className="section-title">Już w bazie — odpowiedzi</div>
          {found.map((f) => (
            <div key={f.id} className="card">
              <div className="row">
                <div style={{ flex: 1, fontWeight: 600 }}>{f.question}</div>
                {f.multi && <span className="badge">wielokrotny</span>}
                <span className="badge">{f.testName}</span>
              </div>
              {f.answers
                .filter((a) => a.correct)
                .map((a, i) => (
                  <div key={i} className="answer-line">
                    <strong>✓</strong> {a.text}
                  </div>
                ))}
            </div>
          ))}
        </>
      )}

      {staged.length > 0 && (
        <>
          <div className="section-title">Poczekalnia ({staged.length})</div>
          {staged.map((s, qi) => (
            <div key={qi} className="card">
              <div className="row">
                <div style={{ flex: 1, fontWeight: 600 }}>{s.question}</div>
                <button className="icon-btn danger" onClick={() => removeStaged(qi)} title="Usuń">
                  ✕
                </button>
              </div>
              <div className="muted" style={{ margin: '6px 0' }}>
                Kliknij poprawne odpowiedzi:
              </div>
              <div className="stage-opts">
                {s.options.map((o, oi) => (
                  <button
                    key={oi}
                    className={o.correct ? 'stage-opt correct' : 'stage-opt'}
                    onClick={() => toggleCorrect(qi, oi)}
                  >
                    <span className="check">{o.correct ? '✓' : ''}</span>
                    {o.text}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="row" style={{ marginTop: 4 }}>
            <button className="primary" onClick={saveAll} disabled={ready.length === 0}>
              Zapisz do testu ({ready.length})
            </button>
            {ready.length === 0 && (
              <span className="muted">Najpierw kliknij poprawne odpowiedzi (zielone).</span>
            )}
          </div>
        </>
      )}
    </div>
  )
}
