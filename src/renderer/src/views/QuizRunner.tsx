import { useEffect, useState } from 'react'
import type { JSX } from 'react'
import type { Question } from '../../../shared/types'
import { AnswerTile } from '../components/AnswerTile'
import { Icon } from '../components/Icon'

interface Props {
  testId: number
  onExit: () => void
}

type Mode = 'check' | 'nocheck'
type Phase = 'setup' | 'running' | 'done' | 'review'

const letter = (i: number): string => String.fromCharCode(65 + i)

function setsEqual(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false
  const s = new Set(a)
  return b.every((x) => s.has(x))
}

function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

const correctOf = (q: Question): number[] =>
  q.answers.map((a, i) => (a.correct ? i : -1)).filter((i) => i >= 0)

export function QuizRunner({ testId, onExit }: Props): JSX.Element {
  const [questions, setQuestions] = useState<Question[]>([])
  const [play, setPlay] = useState<Question[]>([])
  const [mode, setMode] = useState<Mode>('check')
  const [phase, setPhase] = useState<Phase>('setup')
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<number[][]>([])
  const [revealed, setRevealed] = useState(false)
  const [reviewIdx, setReviewIdx] = useState(0)
  const [shuffleQ, setShuffleQ] = useState(false)
  const [shuffleA, setShuffleA] = useState(false)

  useEffect(() => {
    window.api.listQuestions(testId).then(setQuestions)
  }, [testId])

  function start(m: Mode): void {
    let p = questions.map((q) => ({
      ...q,
      answers: shuffleA ? shuffle(q.answers) : q.answers
    }))
    if (shuffleQ) p = shuffle(p)
    setPlay(p)
    setMode(m)
    setAnswers(p.map(() => []))
    setIndex(0)
    setRevealed(false)
    setPhase('running')
  }

  function setAt(arr: number[][], i: number, val: number[]): number[][] {
    const copy = arr.slice()
    copy[i] = val
    return copy
  }
  function toggle(list: number[], i: number): number[] {
    return list.includes(i) ? list.filter((x) => x !== i) : [...list, i]
  }

  // ---- ekran wyboru trybu ----
  if (phase === 'setup') {
    return (
      <div className="card">
        <div className="section-title" style={{ marginTop: 0 }}>
          Tryb testu — {questions.length} pytań
        </div>

        <div className="row" style={{ gap: 8, marginBottom: 16 }}>
          <button className={shuffleQ ? 'toggle on' : 'toggle'} onClick={() => setShuffleQ((v) => !v)}>
            <Icon name="shuffle" size={16} />
            Losowa kolejność pytań
          </button>
          <button className={shuffleA ? 'toggle on' : 'toggle'} onClick={() => setShuffleA((v) => !v)}>
            <Icon name="shuffle" size={16} />
            Losowe odpowiedzi
          </button>
        </div>

        <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
          <button className="primary" onClick={() => start('check')} disabled={questions.length === 0}>
            Ze sprawdzaniem na bieżąco
          </button>
          <button onClick={() => start('nocheck')} disabled={questions.length === 0}>
            Bez sprawdzania (wynik na końcu)
          </button>
          <button onClick={onExit}>Anuluj</button>
        </div>
        <div className="muted" style={{ marginTop: 10 }}>
          „Bez sprawdzania" — odpowiadasz i przechodzisz dalej; poprawność zobaczysz na końcu w
          przeglądzie pytań.
        </div>
      </div>
    )
  }

  const score = play.reduce(
    (s, q, i) => (setsEqual(answers[i] ?? [], correctOf(q)) ? s + 1 : s),
    0
  )

  // ---- przeglad pojedynczego pytania ----
  if (phase === 'review') {
    const q = play[reviewIdx]
    const sel = answers[reviewIdx] ?? []
    const ok = setsEqual(sel, correctOf(q))
    return (
      <div>
        <div className="row" style={{ marginBottom: 8 }}>
          <button onClick={() => setPhase('done')}>← Przegląd</button>
          <div className="progress" style={{ margin: 0 }}>
            Pytanie {reviewIdx + 1} z {play.length}
          </div>
          <span className={ok ? 'badge ok-badge' : 'badge err-badge'}>{ok ? 'dobrze' : 'źle'}</span>
        </div>
        <div className="card">
          <div className="qtext">{q.question}</div>
          <div className="tiles">
            {q.answers.map((a, i) => {
              let tone: 'idle' | 'correct' | 'wrong' = 'idle'
              if (a.correct) tone = 'correct'
              else if (sel.includes(i)) tone = 'wrong'
              return (
                <AnswerTile
                  key={i}
                  label={letter(i)}
                  text={a.text}
                  tone={tone}
                  selected={sel.includes(i)}
                  disabled
                />
              )
            })}
          </div>
          <div className="muted" style={{ marginTop: 10 }}>
            Twój wybór: {sel.length ? sel.map((i) => letter(i)).join(', ') : '— brak'} · Poprawne:{' '}
            {correctOf(q).map((i) => letter(i)).join(', ')}
          </div>
        </div>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <button onClick={() => setReviewIdx((i) => Math.max(0, i - 1))} disabled={reviewIdx === 0}>
            ← Poprzednie
          </button>
          <button
            onClick={() => setReviewIdx((i) => Math.min(play.length - 1, i + 1))}
            disabled={reviewIdx === play.length - 1}
          >
            Następne →
          </button>
        </div>
      </div>
    )
  }

  // ---- ekran wyniku + kalendarz pytan ----
  if (phase === 'done') {
    const pct = Math.round((score / play.length) * 100)
    return (
      <div>
        <div className="card" style={{ textAlign: 'center' }}>
          <div className="muted">Wynik</div>
          <div className="result-big">
            {score} / {play.length}
          </div>
          <div className="muted">{pct}% poprawnych</div>
        </div>
        <div className="section-title">Przegląd pytań — kliknij, by zobaczyć</div>
        <div className="qgrid">
          {play.map((q, i) => {
            const ok = setsEqual(answers[i] ?? [], correctOf(q))
            return (
              <button
                key={i}
                className={`qcell ${ok ? 'correct' : 'wrong'}`}
                onClick={() => {
                  setReviewIdx(i)
                  setPhase('review')
                }}
                title={q.question}
              >
                {i + 1}
              </button>
            )
          })}
        </div>
        <div className="row" style={{ justifyContent: 'center', marginTop: 16 }}>
          <button className="primary" onClick={() => setPhase('setup')}>
            Powtórz
          </button>
          <button onClick={onExit}>Wróć do testu</button>
        </div>
      </div>
    )
  }

  // ---- running ----
  const q = play[index]
  const sel = answers[index] ?? []

  function clickOption(i: number): void {
    if (mode === 'check' && revealed) return
    if (q.multi) {
      setAnswers((a) => setAt(a, index, toggle(sel, i)))
    } else {
      setAnswers((a) => setAt(a, index, [i]))
      if (mode === 'check') setRevealed(true)
    }
  }

  function next(): void {
    if (index + 1 >= play.length) {
      setPhase('done')
    } else {
      setIndex((i) => i + 1)
      setRevealed(false)
    }
  }

  const showCheckBtn = mode === 'check' && q.multi && !revealed
  const nextDisabled = mode === 'check' ? !revealed : false

  return (
    <div>
      <div className="progress">
        Pytanie {index + 1} z {play.length}
        {mode === 'check' && <> &nbsp;·&nbsp; wynik: {score}</>}
        {q.multi && <span className="badge" style={{ marginLeft: 8 }}>wielokrotny wybór</span>}
        {mode === 'nocheck' && <span className="badge" style={{ marginLeft: 8 }}>bez sprawdzania</span>}
      </div>
      <div className="card">
        <div className="qtext">{q.question}</div>
        <div className="tiles">
          {q.answers.map((a, i) => {
            let tone: 'idle' | 'correct' | 'wrong' = 'idle'
            if (mode === 'check' && revealed) {
              if (a.correct) tone = 'correct'
              else if (sel.includes(i)) tone = 'wrong'
            }
            return (
              <AnswerTile
                key={i}
                label={letter(i)}
                text={a.text}
                tone={tone}
                selected={sel.includes(i)}
                disabled={mode === 'check' && revealed}
                onClick={() => clickOption(i)}
              />
            )
          })}
        </div>
      </div>
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button onClick={onExit}>Przerwij</button>
        {showCheckBtn ? (
          <button className="primary" onClick={() => setRevealed(true)} disabled={sel.length === 0}>
            Sprawdź
          </button>
        ) : (
          <button className="primary" onClick={next} disabled={nextDisabled}>
            {index + 1 >= play.length ? 'Zakończ' : 'Dalej'}
          </button>
        )}
      </div>
    </div>
  )
}
