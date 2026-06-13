import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'
import type { Test, Question, NewQuestion, SearchResult, ImportResult } from '../shared/types'

const api = {
  listTests: (): Promise<Test[]> => ipcRenderer.invoke('tests:list'),
  createTest: (name: string): Promise<Test> => ipcRenderer.invoke('tests:create', name),
  deleteTest: (id: number): Promise<void> => ipcRenderer.invoke('tests:delete', id),
  listQuestions: (testId: number): Promise<Question[]> =>
    ipcRenderer.invoke('questions:list', testId),
  addQuestions: (testId: number, qs: NewQuestion[]): Promise<ImportResult> =>
    ipcRenderer.invoke('questions:add', testId, qs),
  deleteQuestion: (id: number): Promise<void> => ipcRenderer.invoke('questions:delete', id),
  allQuestions: (): Promise<SearchResult[]> => ipcRenderer.invoke('questions:all'),

  startClipboard: (): Promise<void> => ipcRenderer.invoke('clip:start'),
  stopClipboard: (): Promise<void> => ipcRenderer.invoke('clip:stop'),
  /** Subskrypcja nowego tekstu ze schowka. Zwraca funkcje odpinajaca. */
  onClipboard: (cb: (text: string) => void): (() => void) => {
    const listener = (_e: unknown, text: string): void => cb(text)
    ipcRenderer.on('clip:new', listener)
    return () => ipcRenderer.removeListener('clip:new', listener)
  }
}

export type Api = typeof api

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
