import Database from 'better-sqlite3'
import { app } from 'electron'
import { join } from 'path'
import type {
  Test,
  Question,
  NewQuestion,
  SearchResult,
  Answer,
  ImportResult
} from '../shared/types'

/** Normalizacja tresci pytania do porownywania duplikatow. */
function normQuestion(s: string): string {
  return s.toLowerCase().replace(/\s+/g, ' ').trim()
}

let db: Database.Database

function createTables(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      test_id INTEGER NOT NULL REFERENCES tests(id) ON DELETE CASCADE,
      question TEXT NOT NULL,
      multi INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS answers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question_id INTEGER NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
      text TEXT NOT NULL,
      is_correct INTEGER NOT NULL DEFAULT 0,
      pos INTEGER NOT NULL
    );
  `)
}

/** Migracja ze starej schemy (questions z kolumnami a/b/c/d/correct) do znormalizowanej. */
function migrateOldSchema(): void {
  const cols = db.prepare('PRAGMA table_info(questions)').all() as { name: string }[]
  const isOld = cols.some((c) => c.name === 'a') && cols.some((c) => c.name === 'correct')
  if (!isOld) return

  // legacy_alter_table = ON → RENAME nie przepisuje FK w tabelach potomnych (np. answers).
  db.pragma('legacy_alter_table = ON')
  db.exec('ALTER TABLE questions RENAME TO questions_old')
  db.pragma('legacy_alter_table = OFF')
  createTables()

  const olds = db.prepare('SELECT * FROM questions_old').all() as Array<{
    test_id: number
    question: string
    a: string
    b: string
    c: string
    d: string
    correct: string
  }>
  const insQ = db.prepare('INSERT INTO questions (test_id, question, multi) VALUES (?, ?, 0)')
  const insA = db.prepare(
    'INSERT INTO answers (question_id, text, is_correct, pos) VALUES (?, ?, ?, ?)'
  )
  const tx = db.transaction(() => {
    for (const o of olds) {
      const qid = insQ.run(o.test_id, o.question).lastInsertRowid as number
      ;[o.a, o.b, o.c, o.d].forEach((text, i) => {
        const letter = ['A', 'B', 'C', 'D'][i]
        insA.run(qid, text, o.correct === letter ? 1 : 0, i)
      })
    }
  })
  tx()
  db.exec('DROP TABLE questions_old')
}

/**
 * Naprawa baz uszkodzonych przez wczesniejszy blad migracji: FK tabeli `answers`
 * wskazuje na nieistniejaca `questions_old`. Przebudowuje `answers`, zachowujac dane.
 */
function repairAnswersFk(): void {
  const row = db
    .prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='answers'")
    .get() as { sql: string } | undefined
  if (!row || !/questions_old/.test(row.sql)) return

  db.pragma('foreign_keys = OFF')
  db.pragma('legacy_alter_table = ON')
  db.exec('ALTER TABLE answers RENAME TO answers_bad')
  db.pragma('legacy_alter_table = OFF')
  createTables() // odtwarza answers z poprawnym FK -> questions
  db.exec(
    'INSERT INTO answers (id, question_id, text, is_correct, pos) ' +
      'SELECT id, question_id, text, is_correct, pos FROM answers_bad'
  )
  db.exec('DROP TABLE answers_bad')
  db.pragma('foreign_keys = ON')
}

export function initDb(): void {
  const dbPath = join(app.getPath('userData'), 'learn.db')
  db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  createTables()
  migrateOldSchema()
  repairAnswersFk()
}

export function listTests(): Test[] {
  return db
    .prepare(
      `SELECT t.id, t.name, t.created_at,
              (SELECT COUNT(*) FROM questions q WHERE q.test_id = t.id) AS questionCount
       FROM tests t
       ORDER BY t.id DESC`
    )
    .all() as Test[]
}

export function createTest(name: string): Test {
  const info = db.prepare('INSERT INTO tests (name) VALUES (?)').run(name)
  return db
    .prepare('SELECT id, name, created_at, 0 AS questionCount FROM tests WHERE id = ?')
    .get(info.lastInsertRowid) as Test
}

export function deleteTest(id: number): void {
  db.prepare('DELETE FROM tests WHERE id = ?').run(id)
}

function answersFor(questionId: number): Answer[] {
  const rows = db
    .prepare('SELECT text, is_correct FROM answers WHERE question_id = ? ORDER BY pos ASC')
    .all(questionId) as Array<{ text: string; is_correct: number }>
  return rows.map((r) => ({ text: r.text, correct: r.is_correct === 1 }))
}

export function listQuestions(testId: number): Question[] {
  const qs = db
    .prepare('SELECT id, test_id, question, multi FROM questions WHERE test_id = ? ORDER BY id ASC')
    .all(testId) as Array<{ id: number; test_id: number; question: string; multi: number }>
  return qs.map((q) => ({
    id: q.id,
    test_id: q.test_id,
    question: q.question,
    multi: q.multi === 1,
    answers: answersFor(q.id)
  }))
}

export function addQuestions(testId: number, questions: NewQuestion[]): ImportResult {
  const existing = db
    .prepare('SELECT question FROM questions WHERE test_id = ?')
    .all(testId) as Array<{ question: string }>
  // Zbior istniejacych tresci (znormalizowanych) — rosnie tez w obrebie paczki.
  const seen = new Set(existing.map((r) => normQuestion(r.question)))

  const insQ = db.prepare('INSERT INTO questions (test_id, question, multi) VALUES (?, ?, ?)')
  const insA = db.prepare(
    'INSERT INTO answers (question_id, text, is_correct, pos) VALUES (?, ?, ?, ?)'
  )
  let added = 0
  let skipped = 0
  const tx = db.transaction((rows: NewQuestion[]) => {
    for (const q of rows) {
      const key = normQuestion(q.question)
      if (seen.has(key)) {
        skipped++
        continue
      }
      seen.add(key)
      const qid = insQ.run(testId, q.question, q.multi ? 1 : 0).lastInsertRowid as number
      q.answers.forEach((ans, i) => {
        insA.run(qid, ans.text, ans.correct ? 1 : 0, i)
      })
      added++
    }
  })
  tx(questions)
  return { added, skipped }
}

export function deleteQuestion(id: number): void {
  db.prepare('DELETE FROM questions WHERE id = ?').run(id)
}

/** Wszystkie pytania + nazwa testu — zrodlo dla wyszukiwarki (Fuse w rendererze). */
export function allQuestions(): SearchResult[] {
  const qs = db
    .prepare(
      `SELECT q.id, q.test_id, q.question, q.multi, t.name AS testName
       FROM questions q JOIN tests t ON t.id = q.test_id
       ORDER BY q.id DESC`
    )
    .all() as Array<{
    id: number
    test_id: number
    question: string
    multi: number
    testName: string
  }>
  return qs.map((q) => ({
    id: q.id,
    test_id: q.test_id,
    question: q.question,
    multi: q.multi === 1,
    answers: answersFor(q.id),
    testName: q.testName
  }))
}
