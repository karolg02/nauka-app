import { ipcMain, clipboard, WebContents } from 'electron'
import * as db from './db'
import type { NewQuestion } from '../shared/types'

let clipTimer: NodeJS.Timeout | null = null
let lastClip = ''

function startClipboard(sender: WebContents): void {
  lastClip = clipboard.readText()
  if (clipTimer) clearInterval(clipTimer)
  clipTimer = setInterval(() => {
    const text = clipboard.readText()
    if (text && text !== lastClip) {
      lastClip = text
      if (!sender.isDestroyed()) sender.send('clip:new', text)
    }
  }, 700)
}

function stopClipboard(): void {
  if (clipTimer) {
    clearInterval(clipTimer)
    clipTimer = null
  }
}

export function registerIpc(): void {
  ipcMain.handle('tests:list', () => db.listTests())
  ipcMain.handle('tests:create', (_e, name: string) => db.createTest(name))
  ipcMain.handle('tests:delete', (_e, id: number) => db.deleteTest(id))
  ipcMain.handle('questions:list', (_e, testId: number) => db.listQuestions(testId))
  ipcMain.handle('questions:add', (_e, testId: number, qs: NewQuestion[]) =>
    db.addQuestions(testId, qs)
  )
  ipcMain.handle('questions:delete', (_e, id: number) => db.deleteQuestion(id))
  ipcMain.handle('questions:all', () => db.allQuestions())

  ipcMain.handle('clip:start', (e) => startClipboard(e.sender))
  ipcMain.handle('clip:stop', () => stopClipboard())
}
