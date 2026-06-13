import { useEffect, useMemo, useState } from 'react'
import type { JSX } from 'react'
import type { SearchResult } from '../../../shared/types'
import { searchQuestions } from '../lib/search'
import { parseMoodle } from '../lib/parseMoodle'

export function AnswerSearch(): JSX.Element {
  const [all, setAll] = useState<SearchResult[]>([])
  const [query, setQuery] = useState('')
  const [watching, setWatching] = useState(false)

  useEffect(() => {
    window.api.allQuestions().then(setAll)
  }, [])

  // Tryb nasłuchu schowka: nowy skopiowany tekst -> query.
  useEffect(() => {
    if (!watching) return
    window.api.startClipboard()
    const off = window.api.onClipboard((text) => {
      const p = parseMoodle(text)
      setQuery((p?.question ?? text).trim())
    })
    return () => {
      off()
      window.api.stopClipboard()
    }
  }, [watching])

  const results = useMemo(() => searchQuestions(all, query), [all, query])

  return (
    <div>
      <h1 className="page-title">Szukaj odpowiedzi</h1>
      <div className="page-sub">Wyszukaj zapisane pytanie i zobacz poprawną odpowiedź.</div>

      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>
          Wyszukaj odpowiedź
        </div>
        <input
          type="text"
          placeholder="Wpisz treść pytania (toleruje literówki)…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        <div className="row" style={{ marginTop: 10 }}>
          <button className={watching ? 'primary' : ''} onClick={() => setWatching((w) => !w)}>
            {watching ? '⏺ Nasłuch schowka WŁĄCZONY' : 'Włącz nasłuch schowka'}
          </button>
          <span className="muted">
            {watching
              ? 'Kopiuj pytanie (Ctrl+C) — wyszuka się samo.'
              : `Przeszukuje ${all.length} pytań ze wszystkich testów.`}
          </span>
        </div>
      </div>

      {query.trim() && results.length === 0 && <div className="empty">Brak dopasowań.</div>}

      {results.map((r) => {
        const correct = r.answers.filter((a) => a.correct)
        return (
          <div key={r.id} className="card">
            <div className="row">
              <div style={{ flex: 1, fontWeight: 600 }}>{r.question}</div>
              {r.multi && <span className="badge">wielokrotny</span>}
              <span className="badge">{r.testName}</span>
            </div>
            {correct.map((a, i) => (
              <div key={i} className="answer-line">
                <strong>✓</strong> {a.text}
              </div>
            ))}
          </div>
        )
      })}
    </div>
  )
}
