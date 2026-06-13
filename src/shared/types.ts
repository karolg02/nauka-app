export interface Test {
  id: number
  name: string
  created_at: string
  questionCount: number
}

export interface Answer {
  text: string
  correct: boolean
}

export interface Question {
  id: number
  test_id: number
  question: string
  multi: boolean
  answers: Answer[]
}

/** Pytanie bez kluczy bazy — to co przychodzi z importu/parsera. */
export interface NewQuestion {
  question: string
  multi: boolean
  answers: Answer[]
}

/** Format JSON wklejany recznie (klucze po polsku). poprawne = indeksy 1-based. */
export interface ImportedQuestion {
  pytanie: string
  odpowiedzi: string[]
  poprawne: number[]
}

export interface SearchResult extends Question {
  testName: string
}

/** Wynik importu: ile pytań dodano, ile pominieto jako duplikaty. */
export interface ImportResult {
  added: number
  skipped: number
}
