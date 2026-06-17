export interface Settings {
  /** Wysokosc kafelka odpowiedzi w quizie (px). */
  tileSize: number
  /** Wielkosc czcionki w quizie (px) — tekst kafelka + pytanie. */
  fontSize: number
}

const KEY = 'nauka.settings'

export const DEFAULTS: Settings = { tileSize: 92, fontSize: 18 }

export function loadSettings(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return { ...DEFAULTS }
  }
}

export function saveSettings(s: Settings): void {
  localStorage.setItem(KEY, JSON.stringify(s))
}

/** Wpisuje ustawienia jako zmienne CSS na :root — quiz czyta je w main.css. */
export function applySettings(s: Settings): void {
  const r = document.documentElement.style
  r.setProperty('--quiz-tile-h', `${s.tileSize}px`)
  r.setProperty('--quiz-tile-pad', `${Math.round(s.tileSize * 0.2)}px`)
  r.setProperty('--quiz-font', `${s.fontSize}px`)
}
