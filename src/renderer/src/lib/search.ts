import Fuse from 'fuse.js'
import type { SearchResult } from '../../../shared/types'

/**
 * Fuzzy + keyword wyszukiwanie po tresci pytania i odpowiedziach.
 * ignoreLocation = dopasowanie gdziekolwiek w tekscie (keyword-like),
 * threshold 0.4 = tolerancja literowek (fuzzy).
 */
export function searchQuestions(items: SearchResult[], query: string): SearchResult[] {
  const q = query.trim()
  if (!q) return []
  const fuse = new Fuse(items, {
    keys: ['question', 'answers.text'],
    threshold: 0.4,
    ignoreLocation: true,
    includeScore: true
  })
  return fuse.search(q).map((r) => r.item)
}

/** Znajduje pytanie juz istniejace w bazie (dopasowanie po tresci). null gdy brak pewnego trafienia. */
export function findExisting(items: SearchResult[], query: string): SearchResult | null {
  const q = query.trim()
  if (!q) return null
  const fuse = new Fuse(items, {
    keys: ['question'],
    threshold: 0.35,
    ignoreLocation: true,
    includeScore: true
  })
  const res = fuse.search(q)
  if (res.length && (res[0].score ?? 1) <= 0.35) return res[0].item
  return null
}
