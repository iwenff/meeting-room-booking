import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 3, 8, 30))
  await page.addInitScript(() => Object.assign(globalThis, { __SCHEDULE_E2E__: true }))
  await page.goto('/')
  await expect(page.getByText('Планирование недели')).toBeVisible()
})

test('CRUD через интерфейс и сохранение после перезагрузки', async ({ page }) => {
  await page.getByRole('button', { name: 'Забронировать', exact: true }).click()
  await page.getByLabel('Название').fill('Новая встреча')
  await page.getByLabel('Начало').fill('09:00')
  await page.getByLabel('Окончание').fill('09:30')
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByText('Новая встреча', { exact: true })).toBeVisible()
  await page.reload()
  const created = page.getByRole('button', { name: /Редактировать: Новая встреча/ })
  await created.evaluate((node) => node.setAttribute('data-test-identity', 'original'))
  await created.click()
  await page.getByLabel('Название').fill('Обновлённая встреча')
  await page.getByLabel('Начало').fill('13:00')
  await page.getByLabel('Окончание').fill('14:00')
  await page.getByRole('button', { name: 'Сохранить' }).click()
  const updated = page.getByRole('button', { name: /Редактировать: Обновлённая встреча, 13:00/ })
  await expect(updated).toHaveAttribute('data-test-identity', 'original')
  await updated.click()
  await page.getByRole('button', { name: 'Удалить', exact: true }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Удалить', exact: true }).click()
  await expect(page.getByText('Бронирование удалено.')).toBeVisible()
  await expect(page.getByText('Обновлённая встреча', { exact: true })).toHaveCount(0)
})

test('реальный 409 обновляет список и сохраняет введённые данные', async ({ page }) => {
  const date = '2026-12-03'
  await page.getByRole('button', { name: 'Забронировать', exact: true }).click()
  await page.getByLabel('Название').fill('Моя встреча')
  await page.getByLabel('Начало').fill('12:00')
  await page.getByLabel('Окончание').fill('12:30')

  const status = await page.evaluate(async (date) => {
    const response = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ date, start: '12:15', end: '12:45', title: 'Параллельная запись' }),
    })
    return response.status
  }, date)
  expect(status).toBe(201)
  const conflict = page.waitForResponse((response) =>
    response.url().endsWith('/api/bookings') && response.status() === 409,
  )
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await conflict
  await expect(page.getByRole('alert')).toHaveText('Это время уже занято. Выберите другой интервал.')
  await expect(page.getByText('Параллельная запись')).toBeVisible()
  await expect(page.getByLabel('Название')).toHaveValue('Моя встреча')
  await expect(page.getByLabel('Начало')).toHaveValue('12:00')
  await expect(page.getByLabel('Окончание')).toHaveValue('12:30')
})

test('форма и расписание помещаются на узком экране', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 })
  await page.getByRole('button', { name: 'Забронировать', exact: true }).click()
  await expect(page.getByLabel('Название')).toBeFocused()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('мини-календарь, режим дня, прошедшие даты и выбор интервала', async ({ page }) => {
  await page.getByRole('button', { name: 'День', exact: true }).click()
  const dateControl = page.getByRole('complementary').getByRole('button', { name: '2 декабря 2026', exact: true })
  await dateControl.click()
  await expect(page.getByRole('button', { name: 'Забронировать', exact: true })).toBeDisabled()
  await expect(page.getByText('Выбранная дата уже прошла.')).toBeVisible()
  await expect(page.getByRole('button', { name: /Забронировать 2 декабря/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Сегодня' }).click()
  const slot = page.getByRole('button', { name: 'Забронировать 3 декабря, 09:00 – 09:30' })
  await slot.click()
  await expect(page.getByLabel('Начало')).toHaveValue('09:00')
  await expect(page.getByLabel('Окончание')).toHaveValue('09:30')
  await page.keyboard.press('Escape')
  await expect(slot).toBeFocused()
})

test('на мобильном открыт день и работает всплывающий мини-календарь', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await expect(page.getByRole('button', { name: 'День', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Выбрать дату' }).click()
  await page.getByRole('button', { name: '4 декабря 2026', exact: true }).click()
  await expect(page.getByRole('button', { name: 'пятница, 4 декабря' })).toHaveAttribute('aria-pressed', 'true')
})

test('HoverCard доступна по наведению и фокусу, а свободный слот показывает подсказку', async ({ page }) => {
  const card = page.getByRole('button', { name: /Редактировать: Планирование недели/ })
  await card.hover()
  const details = page.getByRole('tooltip')
  await expect(details.getByText('Планирование недели')).toBeVisible()
  await expect(details.getByText('45 мин')).toBeVisible()
  await details.hover()
  await expect(details).toBeVisible()
  const slot = page.getByRole('button', { name: 'Забронировать 3 декабря, 09:00 – 09:30' })
  await slot.hover()
  await expect(slot.locator('.slot-preview')).toHaveCSS('opacity', '1')
  await page.keyboard.press('Tab')
  await card.focus()
  await expect(details).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(details).toHaveCount(0)
})

test('быстрая навигация и переключение месяца при ограничении движения', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const box = page.locator('.mini-calendar')
  const originalHeight = (await box.boundingBox())!.height
  await page.getByRole('button', { name: 'Следующий месяц' }).click()
  await expect(box.getByText('январь 2027', { exact: true })).toBeVisible()
  expect((await box.boundingBox())!.height).toBe(originalHeight)
  const forward = page.getByRole('button', { name: 'Следующая неделя' })
  await forward.click({ clickCount: 3 })
  await expect(page.locator('.calendar-period')).toHaveCount(1)
  await expect(page.getByRole('button', { name: /Редактировать: Планирование недели/ })).toHaveCount(0)
  await page.getByRole('button', { name: 'Сегодня' }).click()
  await expect(page.getByRole('button', { name: /Редактировать: Планирование недели/ })).toBeVisible()
})

test.describe('сенсорное взаимодействие', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })

  test('свайп меняет день, а информационная панель сохраняет черновик при закрытии', async ({ page, context }) => {
    const errors: string[] = []
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
    const cdp = await context.newCDPSession(page)
    async function swipe(x: number, y: number, dx: number, dy: number) {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx / 2, y: y + dy / 2 }] })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx, y: y + dy }] })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }
    await swipe(300, 410, -100, 2)
    await expect(page.getByRole('button', { name: 'пятница, 4 декабря' })).toBeVisible()
    await swipe(200, 410, 100, 2)
    const booking = page.getByRole('button', { name: /Подробнее: Планирование недели/ })
    await booking.tap()
    const details = page.getByRole('dialog')
    await expect(details.getByText('45 мин')).toBeVisible()
    await details.getByRole('button', { name: 'Редактировать', exact: true }).tap()
    await page.getByLabel('Название').fill('Незавершённое изменение')
    const handle = (await page.getByRole('button', { name: 'Свернуть панель' }).boundingBox())!
    await swipe(handle.x + handle.width / 2, handle.y + handle.height / 2, 0, 90)
    await expect(details.getByText('Закрыть форму без сохранения?')).toBeVisible()
    await details.getByRole('button', { name: 'Продолжить' }).tap()
    await expect(page.getByLabel('Название')).toHaveValue('Незавершённое изменение')
    expect(errors).toEqual([])
  })
})

test('после ошибки загрузки можно повторно запросить расписание', async ({ page }) => {
  await page.addInitScript(() => {
    const getItem = Storage.prototype.getItem
    let broken = true
    window.addEventListener('restore-storage', () => { broken = false })
    Storage.prototype.getItem = function (key) {
      if (broken && key === 'schedule.bookings.v1') throw new Error('Storage unavailable')
      return getItem.call(this, key)
    }
  })
  await page.reload()
  await expect(page.getByText('Не удалось загрузить часть расписания.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Забронировать', exact: true })).toBeDisabled()
  await page.evaluate(() => window.dispatchEvent(new Event('restore-storage')))
  await page.getByRole('button', { name: 'Повторить' }).click()
  await expect(page.getByText('Планирование недели', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Забронировать', exact: true })).toBeEnabled()
})

test('режим Сегодня следует за новым днём при возвращении в приложение', async ({ page }) => {
  await page.getByRole('button', { name: 'День', exact: true }).click()
  await page.clock.setFixedTime(new Date(2026, 11, 4, 8, 30))
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page.getByRole('button', { name: 'пятница, 4 декабря' })).toHaveAttribute('aria-current', 'date')
  await page.getByRole('button', { name: 'Предыдущий день' }).click()
  await page.clock.setFixedTime(new Date(2026, 11, 5, 8, 30))
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page.getByRole('button', { name: 'четверг, 3 декабря' })).toHaveAttribute('aria-pressed', 'true')
})

test('перенос записи обновляет исходную и целевую дату', async ({ page }) => {
  await page.getByRole('button', { name: /Редактировать: Обсуждение проекта/ }).click()
  await page.getByLabel('Дата').fill('2026-12-04')
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'пятница, 4 декабря' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: /Редактировать: Обсуждение проекта/ })).toHaveCount(1)
  await page.getByRole('button', { name: 'День', exact: true }).click()
  await expect(page.getByRole('button', { name: /Редактировать: Обсуждение проекта/ })).toBeVisible()
  await page.getByRole('button', { name: 'Предыдущий день' }).click()
  await expect(page.getByRole('button', { name: /Редактировать: Обсуждение проекта/ })).toHaveCount(0)
})
