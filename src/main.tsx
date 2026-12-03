import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './app/App'
import { Providers } from './app/providers'
import './index.css'

async function boot() {
  const root = document.getElementById('root')
  if (!root) throw new Error('Missing application root.')
  try {
    const { startMockApi } = await import('./mocks/browser')
    await startMockApi()
    createRoot(root).render(<StrictMode><Providers><App /></Providers></StrictMode>)
  } catch (error) {
    console.error(error)
    const message = document.createElement('p')
    message.className = 'boot-error'
    message.setAttribute('role', 'alert')
    message.textContent = 'Не удалось запустить расписание. Обновите страницу.'
    root.append(message)
  }
}

void boot()
