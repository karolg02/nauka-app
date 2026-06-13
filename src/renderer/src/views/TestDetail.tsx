import { useEffect, useState } from 'react'
import type { JSX } from 'react'
import type { Question, NewQuestion, ImportResult } from '../../../shared/types'
import { JsonImport } from '../components/JsonImport'
import { MoodleImport } from '../components/MoodleImport'
import { BulkImport } from '../components/BulkImport'
import { Icon } from '../components/Icon'

interface Props {
  testId: number
  onBack: () => void
  onStartQuiz: () => void
}

const letter = (i: number): string => String.fromCharCode(65 + i)

export function TestDetail({ testId, onBack, onStartQuiz }: Props): JSX.Element {
  const [questions, setQuestions] = useState<Question[]>([])
  const [name, setName] = useState('')
  const [tab, setTab] = useState<'bulk' | 'moodle' | 'json'>('bulk')

  async function refresh(): Promise<void> {
    setQuestions(await window.api.listQuestions(testId))
    const tests = await window.api.listTests()
    setName(tests.find((t) => t.id === testId)?.name ?? 'Test')
  }

  useEffect(() => {
    refresh()
  }, [testId])

  async function handleImport(qs: NewQuestion[]): Promise<ImportResult> {
    const res = await window.api.addQuestions(testId, qs)
    await refresh()
    return res
  }

  async function removeQuestion(id: number): Promise<void> {
    await window.api.deleteQuestion(id)
    refresh()
  }

  return (
    <div>
      <button className="linkback" onClick={onBack}>
        ← Testy
      </button>
      <div className="row" style={{ margin: '6px 0 24px', alignItems: 'flex-end' }}>
        <div style={{ flex: 1 }}>
          <h1 className="page-title">{name}</h1>
          <div className="muted">{questions.length} pytań</div>
        </div>
        <button className="primary" onClick={onStartQuiz} disabled={questions.length === 0}>
          <Icon name="play" size={16} />
          Rozpocznij test
        </button>
      </div>

      <div className="section-title">Dodaj pytania</div>
      <div className="tabs">
        <button className={tab === 'bulk' ? 'tab active' : 'tab'} onClick={() => setTab('bulk')}>
          Import pytań i odpowiedzi
        </button>
        <button
          className={tab === 'moodle' ? 'tab active' : 'tab'}
          onClick={() => setTab('moodle')}
        >
          Wklej / schowek (Moodle)
        </button>
        <button className={tab === 'json' ? 'tab active' : 'tab'} onClick={() => setTab('json')}>
          JSON
        </button>
      </div>

      {tab === 'bulk' && <BulkImport onSave={handleImport} />}
      {tab === 'moodle' && <MoodleImport onSave={handleImport} />}
      {tab === 'json' && <JsonImport onImport={handleImport} />}

      <div className="section-title">Pytania</div>
      {questions.length === 0 && <div className="empty">Brak pytań. Dodaj je powyżej.</div>}
      {questions.map((q, i) => (
        <div key={q.id} className="card">
          <div className="row">
            <div style={{ flex: 1, fontWeight: 600 }}>
              {i + 1}. {q.question}
            </div>
            {q.multi && <span className="badge">wielokrotny</span>}
            <button
              className="icon-btn danger"
              onClick={() => removeQuestion(q.id)}
              title="Usuń pytanie"
              aria-label="Usuń pytanie"
            >
              <Icon name="trash" size={18} />
            </button>
          </div>
          <div style={{ marginTop: 8, display: 'grid', gap: 4 }}>
            {q.answers.map((a, j) => (
              <div key={j} className={a.correct ? 'ans-row correct' : 'ans-row muted'}>
                <strong>{letter(j)})</strong> {a.text} {a.correct && <span>✓</span>}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
