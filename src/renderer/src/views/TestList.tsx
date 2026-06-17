import { useEffect, useMemo, useState } from 'react'
import type { JSX } from 'react'
import type { Test } from '../../../shared/types'
import { Icon } from '../components/Icon'

interface Props {
  onOpen: (testId: number) => void
}

const norm = (s: string): string => s.toLowerCase().replace(/\s+/g, ' ').trim()

export function TestList({ onOpen }: Props): JSX.Element {
  const [tests, setTests] = useState<Test[]>([])
  const [query, setQuery] = useState('')

  async function refresh(): Promise<void> {
    setTests(await window.api.listTests())
  }

  useEffect(() => {
    refresh()
  }, [])

  const q = query.trim()
  const filtered = useMemo(
    () => tests.filter((t) => norm(t.name).includes(norm(q))),
    [tests, q]
  )
  const exactExists = useMemo(() => tests.some((t) => norm(t.name) === norm(q)), [tests, q])
  const canCreate = q.length > 0 && !exactExists

  async function create(): Promise<void> {
    if (!canCreate) return
    const created = await window.api.createTest(q)
    setQuery('')
    await refresh()
    onOpen(created.id)
  }

  async function remove(e: React.MouseEvent, id: number): Promise<void> {
    e.stopPropagation()
    await window.api.deleteTest(id)
    refresh()
  }

  return (
    <div>
      <h1 className="page-title">Testy</h1>
      <div className="page-sub">Szukaj testu po nazwie albo wpisz nową, by go utworzyć.</div>

      <div className="row" style={{ marginBottom: 16 }}>
        <input
          type="text"
          placeholder="Szukaj testu lub wpisz nazwę nowego…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && create()}
          autoFocus
        />
        <button className="primary" onClick={create} disabled={!canCreate} style={{ flexShrink: 0 }}>
          <Icon name="plus" size={16} />
          Utwórz
        </button>
      </div>

      {canCreate && (
        <div className="card clickable" onClick={create} style={{ borderStyle: 'dashed' }}>
          <div className="row">
            <Icon name="plus" size={18} />
            <div style={{ flex: 1 }}>
              Utwórz nowy test <strong>„{q}"</strong>
            </div>
          </div>
        </div>
      )}

      {tests.length === 0 ? (
        <div className="empty">Brak testów. Wpisz nazwę powyżej, by utworzyć pierwszy.</div>
      ) : filtered.length === 0 && !canCreate ? (
        <div className="empty">Brak testów pasujących do „{q}".</div>
      ) : (
        filtered.map((t) => (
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
        ))
      )}
    </div>
  )
}
