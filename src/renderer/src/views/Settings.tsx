import { useState } from 'react'
import type { JSX } from 'react'
import {
  loadSettings,
  saveSettings,
  applySettings,
  DEFAULTS,
  type Settings as S
} from '../lib/settings'

export function Settings(): JSX.Element {
  const [s, setS] = useState<S>(loadSettings())

  function update(patch: Partial<S>): void {
    const ns = { ...s, ...patch }
    setS(ns)
    saveSettings(ns)
    applySettings(ns)
  }

  return (
    <div>
      <h1 className="page-title">Ustawienia</h1>
      <div className="page-sub">Dostosuj wygląd trybu testu.</div>

      <div className="card">
        <div className="setting">
          <div className="row">
            <label style={{ flex: 1, fontWeight: 600 }}>Wielkość kafelków</label>
            <span className="muted">{s.tileSize}px</span>
          </div>
          <input
            type="range"
            min={64}
            max={150}
            step={2}
            value={s.tileSize}
            onChange={(e) => update({ tileSize: Number(e.target.value) })}
          />
        </div>

        <div className="setting">
          <div className="row">
            <label style={{ flex: 1, fontWeight: 600 }}>Wielkość czcionki</label>
            <span className="muted">{s.fontSize}px</span>
          </div>
          <input
            type="range"
            min={14}
            max={28}
            step={1}
            value={s.fontSize}
            onChange={(e) => update({ fontSize: Number(e.target.value) })}
          />
        </div>

        <button onClick={() => update(DEFAULTS)}>Przywróć domyślne</button>
      </div>

      <div className="section-title">Podgląd</div>
      <div className="card">
        <div className="qtext">Przykładowe pytanie testowe?</div>
        <div className="tiles">
          <div className="tile">
            <span className="letter">A</span>
            <span>Pierwsza odpowiedź</span>
          </div>
          <div className="tile selected">
            <span className="letter">B</span>
            <span>Druga odpowiedź</span>
          </div>
        </div>
      </div>
    </div>
  )
}
