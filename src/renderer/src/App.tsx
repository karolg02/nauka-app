import { useState } from 'react'
import type { JSX } from 'react'
import { TestList } from './views/TestList'
import { TestDetail } from './views/TestDetail'
import { QuizRunner } from './views/QuizRunner'
import { AnswerSearch } from './views/AnswerSearch'
import { Icon } from './components/Icon'
import { TitleBar } from './components/TitleBar'

type View =
  | { name: 'home' }
  | { name: 'test'; testId: number }
  | { name: 'quiz'; testId: number }
  | { name: 'search' }

function App(): JSX.Element {
  const [view, setView] = useState<View>({ name: 'home' })
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const section = view.name === 'search' ? 'search' : 'tests'

  return (
    <div className="window">
      <TitleBar onMenu={() => setSidebarOpen((o) => !o)} />
      <div className="app">
        <aside className={sidebarOpen ? 'sidebar' : 'sidebar collapsed'}>
        <nav className="nav">
          <button
            className={section === 'tests' ? 'nav-item active' : 'nav-item'}
            onClick={() => setView({ name: 'home' })}
          >
            <Icon name="library" size={18} />
            Testy
          </button>
          <button
            className={section === 'search' ? 'nav-item active' : 'nav-item'}
            onClick={() => setView({ name: 'search' })}
          >
            <Icon name="search" size={18} />
            Szukaj odpowiedzi
          </button>
        </nav>
      </aside>

      <main className="main">
        <div className="content">
          {view.name === 'home' && (
            <TestList onOpen={(testId) => setView({ name: 'test', testId })} />
          )}

          {view.name === 'test' && (
            <TestDetail
              testId={view.testId}
              onBack={() => setView({ name: 'home' })}
              onStartQuiz={() => setView({ name: 'quiz', testId: view.testId })}
            />
          )}

          {view.name === 'quiz' && (
            <QuizRunner
              testId={view.testId}
              onExit={() => setView({ name: 'test', testId: view.testId })}
            />
          )}

          {view.name === 'search' && <AnswerSearch />}
        </div>
      </main>
      </div>
    </div>
  )
}

export default App
