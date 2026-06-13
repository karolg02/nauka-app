import { useState } from 'react'
import type { JSX } from 'react'
import { TestList } from './views/TestList'
import { TestDetail } from './views/TestDetail'
import { QuizRunner } from './views/QuizRunner'
import { AnswerSearch } from './views/AnswerSearch'
import { Icon } from './components/Icon'

type View =
  | { name: 'home' }
  | { name: 'test'; testId: number }
  | { name: 'quiz'; testId: number }
  | { name: 'search' }

function App(): JSX.Element {
  const [view, setView] = useState<View>({ name: 'home' })
  const [menuOpen, setMenuOpen] = useState(false)

  function go(v: View): void {
    setView(v)
    setMenuOpen(false)
  }

  return (
    <div className="app">
      <div className="topbar">
        <button
          className="burger"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Menu"
          title="Menu"
        >
          <Icon name="menu" />
        </button>
        <div style={{ flex: 1 }} />
      </div>

      {menuOpen && <div className="overlay" onClick={() => setMenuOpen(false)} />}
      <nav className={menuOpen ? 'drawer open' : 'drawer'}>
        <div className="drawer-title">Menu</div>
        <button className="drawer-item" onClick={() => go({ name: 'home' })}>
          <Icon name="library" />
          Testy
        </button>
        <button className="drawer-item" onClick={() => go({ name: 'search' })}>
          <Icon name="search" />
          Szukaj odpowiedzi
        </button>
      </nav>

      {view.name === 'home' && <TestList onOpen={(testId) => go({ name: 'test', testId })} />}

      {view.name === 'test' && (
        <TestDetail
          testId={view.testId}
          onStartQuiz={() => go({ name: 'quiz', testId: view.testId })}
        />
      )}

      {view.name === 'quiz' && (
        <QuizRunner
          testId={view.testId}
          onExit={() => go({ name: 'test', testId: view.testId })}
        />
      )}

      {view.name === 'search' && <AnswerSearch />}
    </div>
  )
}

export default App
