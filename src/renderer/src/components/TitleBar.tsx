import { useEffect, useState } from 'react'
import type { JSX } from 'react'
import { Icon } from './Icon'

interface Props {
  onMenu: () => void
}

export function TitleBar({ onMenu }: Props): JSX.Element {
  const [maximized, setMaximized] = useState(false)

  useEffect(() => {
    window.api.isWindowMaximized().then(setMaximized)
    return window.api.onWindowMaximized(setMaximized)
  }, [])

  return (
    <div className="titlebar">
      <button className="menu-btn" onClick={onMenu} title="Pokaż/ukryj menu" aria-label="Menu">
        <Icon name="menu" size={18} />
      </button>
      <div className="titlebar-drag" onDoubleClick={() => window.api.toggleMaximizeWindow()}>
        <div className="titlebar-brand">
          <span className="brand-mark">
            <Icon name="logo" size={16} />
          </span>
          Aplikacja do nauki
        </div>
      </div>
      <div className="win-controls">
        <button className="win-btn" onClick={() => window.api.minimizeWindow()} title="Minimalizuj">
          <svg width="11" height="11" viewBox="0 0 11 11">
            <rect x="1" y="5" width="9" height="1" fill="currentColor" />
          </svg>
        </button>
        <button
          className="win-btn"
          onClick={() => window.api.toggleMaximizeWindow()}
          title={maximized ? 'Przywróć' : 'Maksymalizuj'}
        >
          {maximized ? (
            <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor">
              <rect x="2" y="2.5" width="6" height="6" />
              <path d="M3.5 2.5V1h6.5v6.5H8" />
            </svg>
          ) : (
            <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor">
              <rect x="1.5" y="1.5" width="8" height="8" />
            </svg>
          )}
        </button>
        <button
          className="win-btn close"
          onClick={() => window.api.closeWindow()}
          title="Zamknij"
        >
          <svg width="11" height="11" viewBox="0 0 11 11" stroke="currentColor" strokeWidth="1.1">
            <line x1="1.5" y1="1.5" x2="9.5" y2="9.5" />
            <line x1="9.5" y1="1.5" x2="1.5" y2="9.5" />
          </svg>
        </button>
      </div>
    </div>
  )
}
