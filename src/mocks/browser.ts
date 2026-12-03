import { setupWorker } from 'msw/browser'
import { createHandlers } from './handlers'

export function startMockApi() {
  // Playwright sets this flag before navigation. Normal builds retain latency.
  const test = (globalThis as typeof globalThis & { __SCHEDULE_E2E__?: boolean }).__SCHEDULE_E2E__
  return setupWorker(...createHandlers(!test)).start({
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
    onUnhandledFrame: 'bypass',
    quiet: true,
  })
}
