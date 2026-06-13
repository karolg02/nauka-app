import { useEffect, useState } from 'react'
import type { JSX } from 'react'
import type { Test } from '../../../shared/types'
import { Icon } from '../components/Icon'

interface Props {
  onOpen: (testId: number) => void
}

export function TestList({ onOpen }: Props): JSX.Element {
  const [tests, setTests] = useState<Test[]>([])
  const [name, setName] = useState('')

  async function refresh(): Promise<void> {
    setTests(await window.api.listTests())
  }

  useEffect(() => {
    refresh()
  }, [])

  async function create(): Promise<void> {
    const n = name.trim()
    if (!n) return
    await window.api.createTest(n)
    setName('')
    refresh()
  }

  async function remove(e: React.MouseEvent, id: number): Promise<void> {
    e.stopPropagation()
    await window.api.deleteTest(id)
    refresh()
  }

  return (
    <div>
      <h1 className="page-title">Testy</h1>
      <div className="page-sub">Twórz testy, dodawaj pytania i ucz się.</div>

      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>
          Nowy test
        </div>
        <div className="row">
          <input
            type="text"
            placeholder="Nazwa testu, np. Biologia rozdział 3"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && create()}
          />
          <button className="primary" onClick={create} disabled={!name.trim()}>
            <Icon name="plus" size={16} />
            Dodaj
          </button>
        </div>
      </div>

      <div className="section-title">Twoje testy</div>
      {tests.length === 0 && <div className="empty">Brak testów. Utwórz pierwszy powyżej.</div>}
      {tests.map((t) => (
        <div key={t.id} className="card clickable" onClick={() => onOpen(t.id)}>
          <div className="row">
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600 }}>{t.name}</div>
              <div className="muted">{t.questionCount} pytań</div>
            </div>
            <button
              className="icon-btn danger"
              onClick={(e) => remove(e, t.id)}
              title="Usuń test"
              aria-label="Usuń test"
            >
              <Icon name="trash" size={18} />
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
