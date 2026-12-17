import { test, expect } from '@playwright/test'

async function ready(page) {
  await page.addInitScript(() => {
    if (!localStorage.getItem('tesbihat.settings')) localStorage.setItem('tesbihat.settings', JSON.stringify({ onboarded: true, permissionsSetup: true }))
  })
  await page.goto('./')
  await expect(page.getByRole('button', { name: 'Tesbihata Başla' })).toBeVisible({ timeout: 15000 })
  await expect(page.locator('.splash')).toHaveCount(0, { timeout: 15000 })
}

async function prepareOnboarding(page, { granted = false } = {}) {
  await page.addInitScript(({ granted }) => {
    window.permissionCalls = []
    Object.defineProperty(window, 'Notification', { configurable: true, value: {
      permission: 'default',
      requestPermission: async () => { window.permissionCalls.push('notification'); return granted ? 'granted' : 'denied' },
    } })
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
      getCurrentPosition: (success, failure) => {
        window.permissionCalls.push('location')
        if (granted) success({ coords: { latitude: 37.9, longitude: 40.2 } })
        else failure({ code: 1 })
      },
    } })
  }, { granted })
}

async function enterThemeStep(page) {
  await page.getByRole('button', { name: 'Devam et', exact: true }).click()
  await expect.poll(() => page.evaluate(() => window.permissionCalls)).toEqual(['notification', 'location'])
  await page.getByRole('button', { name: 'Devam et', exact: true }).click()
}

test('settings and step navigation survive reload', async ({ page }) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await ready(page)
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  await page.locator('summary').filter({ hasText: 'Ses ve Titreşim' }).click()
  const sound = page.locator('#sound-switch')
  const vibration = page.locator('#vibration-switch')
  await sound.click(); await vibration.click()
  await expect(sound).toHaveAttribute('aria-checked', 'false')
  await expect(vibration).toHaveAttribute('aria-checked', 'false')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Ayarlar', exact: true })).toBeVisible({ timeout: 15000 })
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  await page.locator('summary').filter({ hasText: 'Ses ve Titreşim' }).click()
  await expect(sound).toHaveAttribute('aria-checked', 'false')
  await expect(vibration).toHaveAttribute('aria-checked', 'false')
  await page.getByRole('button', { name: 'Geri' }).click()
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  await page.getByRole('button', { name: 'Adım listesini aç' }).click()
  const list = page.getByRole('dialog', { name: 'Adım Listesi' })
  await expect(list).toBeVisible()
  await list.locator('li').nth(2).locator('button').click()
  await expect(page.getByRole('button', { name: 'Adım listesini aç' })).toContainText('3/')
  await page.getByRole('button', { name: 'Adım listesini aç' }).click()
  await page.keyboard.press('Escape')
  await expect(list).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Adım listesini aç' })).toBeFocused()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Adım listesini aç' })).toContainText('3/', { timeout: 15000 })
  expect(errors).toEqual([])
})

test('installed shell opens offline after first visit', async ({ page, context }) => {
  await ready(page)
  await page.evaluate(async () => { await navigator.serviceWorker.ready })
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Tesbihata Başla' })).toBeVisible({ timeout: 15000 })
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  await page.getByRole('button', { name: 'Adım listesini aç' }).click()
  await expect(page.getByRole('dialog', { name: 'Adım Listesi' })).toBeVisible()
})

test('counter keeps its value and disabled vibration is respected', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: () => { window.vibrationCalls = (window.vibrationCalls || 0) + 1; return true } })
  })
  await ready(page)
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  await page.locator('summary').filter({ hasText: 'Ses ve Titreşim' }).click()
  await page.locator('#vibration-switch').click()
  await page.getByRole('button', { name: 'Geri', exact: true }).click()
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  await page.getByRole('button', { name: 'Adım listesini aç' }).click()
  await page.getByRole('dialog', { name: 'Adım Listesi' }).locator('button').filter({ hasText: /0\/\d+/ }).first().click()
  const counter = page.getByRole('button', { name: 'Say', exact: true })
  await counter.click()
  await expect(counter).toContainText('1')
  expect(await page.evaluate(() => window.vibrationCalls || 0)).toBe(0)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Say', exact: true })).toContainText('1', { timeout: 15000 })
})

test('counter pulses increase and completion waits for confirmation', async ({ page }) => {
  await page.addInitScript(() => {
    window.vibrationPatterns = []
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: (pattern) => { window.vibrationPatterns.push(pattern); return true } })
  })
  await ready(page)
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  await page.getByRole('button', { name: 'Adım listesini aç' }).click()
  await page.getByRole('dialog', { name: 'Adım Listesi' }).getByRole('button', { name: /İstiğfar/ }).click()
  const counter = page.getByRole('button', { name: 'Say', exact: true })
  await expect(counter).toContainText('/ 3')
  await counter.click()
  await counter.click()
  await counter.click()
  await expect(page.getByRole('button', { name: 'Adım listesini aç' })).toContainText('1/')
  const confirmation = page.locator('.done-ring')
  await expect(confirmation).toBeVisible()
  expect(await page.evaluate(() => window.vibrationPatterns)).toEqual([10, 50, 90])
  await page.reload()
  await expect(page.locator('.done-ring')).toBeVisible({ timeout: 15000 })
  await page.locator('.done-ring').click()
  await expect(page.getByRole('button', { name: 'Adım listesini aç' })).toContainText('2/')
})

test('first launch works on a compact screen and language switches to RTL', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await prepareOnboarding(page)
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Dilini seç' })).toBeVisible()
  await enterThemeStep(page)
  await page.getByRole('button', { name: 'Başla', exact: true }).click()
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  await page.locator('summary').filter({ hasText: 'Dil Seçimi' }).click()
  await page.getByRole('button', { name: /العربية/ }).click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await expect(page.locator('html')).toHaveAttribute('lang', 'ar')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
})

test('date header remains readable without overflow on compact and wide screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await ready(page)
  for (const width of [320, 390, 1024]) {
    await page.setViewportSize({ width, height: 720 })
    const header = page.locator('.date-row')
    await expect(header).toHaveCSS('font-size', width <= 480 ? '12px' : '14px')
    const fits = await header.evaluate((element) => {
      const rect = element.getBoundingClientRect()
      return [...element.children].every((child) => {
        const box = child.getBoundingClientRect()
        return box.left >= rect.left && box.right <= rect.right && child.scrollWidth <= child.clientWidth
      })
    })
    expect(fits).toBe(true)
  }
})

test('home scripture card, primary action and quick sheet fit compact screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await ready(page)
  const card = page.locator('.start-verse-card')
  await expect(card.locator('.start-verse')).toContainText('فَاِذَا قَضَیْتُمُ')
  await expect(card.locator('.start-verse-tr')).toContainText('Çünkü namaz')
  await expect(card.locator('figcaption')).toHaveText('Nisâ, 4/103')
  const boxes = await page.evaluate(() => {
    const rect = selector => { const r = document.querySelector(selector).getBoundingClientRect(); return { top: r.top, bottom: r.bottom } }
    return { header: rect('.app-title'), card: rect('.start-verse-card'), action: rect('.start-cta'), sheet: rect('.quick-sheet') }
  })
  expect(boxes.card.top).toBeGreaterThanOrEqual(boxes.header.bottom)
  expect(boxes.action.bottom).toBeLessThanOrEqual(boxes.sheet.top)
  await page.locator('.quick-sheet-handle').click()
  await expect(page.locator('.quick-sheet-handle')).toHaveAttribute('aria-expanded', 'true')
  await expect(page.locator('#quick-city')).toBeVisible()
})

test('compact home action stays clear of quick settings in every language', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await ready(page)
  for (const lang of ['tr', 'en', 'de', 'fr', 'ar']) {
    await page.evaluate((value) => localStorage.setItem('tesbihat.lang', value), lang)
    await page.reload()
    await expect(page.locator('.splash')).toHaveCount(0, { timeout: 15000 })
    const geometry = await page.evaluate(() => ({
      action: document.querySelector('.start-cta').getBoundingClientRect().bottom,
      sheet: document.querySelector('.quick-sheet').getBoundingClientRect().top,
      card: document.querySelector('.start-verse-card').getBoundingClientRect().top,
      header: document.querySelector('.app-title').getBoundingClientRect().bottom,
    }))
    expect(geometry.card, lang).toBeGreaterThanOrEqual(geometry.header)
    expect(geometry.action, lang).toBeLessThanOrEqual(geometry.sheet)
  }
})

test('rose theme can be selected, persists and is readable in the prayer flow', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await ready(page)
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  await page.locator('summary').filter({ hasText: 'Görünüm' }).click()
  await page.getByRole('button', { name: 'Gül Kurusu', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'rose')
  await expect(page.getByRole('button', { name: 'Gül Kurusu', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'rose')
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  await expect(page.locator('.flow-overlay')).toBeVisible()
  await expect(page.locator('.g-title')).toHaveCSS('color', 'rgb(53, 35, 42)')
  await page.getByRole('button', { name: 'Adım listesini aç' }).click()
  await expect(page.getByRole('dialog', { name: 'Adım Listesi' })).toBeVisible()
})

test('rose theme can be chosen during onboarding', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await prepareOnboarding(page)
  await page.goto('./')
  await enterThemeStep(page)
  await page.getByRole('button', { name: 'Gül Kurusu', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'rose')
  await page.getByRole('button', { name: 'Başla', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Tesbihata Başla' })).toBeVisible()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'rose')
})

test('long surahs grow to the same size as short Arabic prayers', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await ready(page)
  for (const [prayer, title] of [['Sabah', 'Yâsîn Suresi'], ['Akşam', 'Vâkıa Suresi']]) {
    await page.locator('.bottom-vakit-chips').getByRole('button', { name: prayer, exact: true }).click()
    await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
    await page.getByRole('button', { name: 'Adım listesini aç' }).click()
    await page.getByRole('dialog', { name: 'Adım Listesi' }).getByRole('button', { name: new RegExp(title) }).click()
    const text = page.locator('.quran-text')
    await expect(text).toHaveCSS('font-size', '26px')
    for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Yazıyı büyüt' }).click()
    await expect(text).toHaveCSS('font-size', '41.6px')
    expect(await text.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
    await page.getByRole('button', { name: 'Kapat', exact: true }).click()
    await page.evaluate(() => localStorage.removeItem('tesbihat.fontScale'))
  }
})

for (const theme of ['rose', 'light']) {
  test(`provision prayer end note is legible in ${theme} theme`, async ({ page }) => {
    await page.addInitScript((value) => {
      localStorage.setItem('tesbihat.settings', JSON.stringify({ onboarded: true, permissionsSetup: true, theme: value }))
    }, theme)
    await page.goto('./')
    await page.locator('.bottom-vakit-chips').getByRole('button', { name: 'Akşam', exact: true }).click()
    await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
    await page.getByRole('button', { name: 'Adım listesini aç' }).click()
    await page.getByRole('dialog', { name: 'Adım Listesi' }).getByRole('button', { name: /Vâkıa Suresi/ }).click()
    await page.locator('.ayah-hotspot').click()
    const note = page.locator('.rizik-endnote')
    await expect(note).toBeVisible()
    await expect(note.locator('.ren-ayah')).toHaveCount(2)
    // Compare the computed foreground and solid background colors using WCAG contrast.
    for (const selector of ['.ren-line', '.ren-ayah', '.ren-num']) {
      const ratio = await note.locator(selector).first().evaluate((el, selector) => {
        const parse = (color) => color.match(/[\d.]+/g).slice(0, 3).map(Number)
        const luminance = (rgb) => rgb.map((c) => {
          c /= 255
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
        }).reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0)
        const style = window.getComputedStyle(el)
        const bg = selector === '.ren-line' ? window.getComputedStyle(el.parentElement).backgroundColor : style.backgroundColor
        const a = luminance(parse(style.color)), b = luminance(parse(bg))
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
      }, selector)
      expect(ratio).toBeGreaterThanOrEqual(4.5)
    }
  })
}

test('all theme options fit on onboarding and settings without horizontal scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await prepareOnboarding(page)
  await page.goto('./')
  await enterThemeStep(page)
  const onboarding = page.locator('.splash-theme')
  await expect(onboarding.getByRole('button')).toHaveCount(6)
  const checkFits = async (group) => {
    const fits = await group.evaluate((container) => {
      const parent = container.getBoundingClientRect()
      return container.scrollWidth <= container.clientWidth && [...container.querySelectorAll('button')].every((button) => {
        const rect = button.getBoundingClientRect()
        return rect.left >= parent.left - 1 && rect.right <= parent.right + 1 && button.scrollWidth <= button.clientWidth
      })
    })
    expect(fits).toBe(true)
  }
  await checkFits(onboarding)
  await onboarding.getByRole('button', { name: 'Gül Kurusu', exact: true }).click()
  await page.getByRole('button', { name: 'Başla', exact: true }).click()
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  await page.locator('summary').filter({ hasText: 'Görünüm' }).click()
  const settings = page.locator('.settings-theme-chips')
  await expect(settings.getByRole('button')).toHaveCount(6)
  await checkFits(settings)
  await expect(settings.getByRole('button', { name: 'Gül Kurusu', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.locator('summary').filter({ hasText: 'Dil Seçimi' }).click()
  await page.getByRole('button', { name: /العربية/ }).click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  await checkFits(settings)
})

test('settings sections collapse and language heading is multilingual without test buttons', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tesbihat.settings', JSON.stringify({ onboarded: true, permissionsSetup: true, notifEnabled: true })))
  await page.goto('./')
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  const groups = page.locator('.settings-screen details.settings-group')
  await expect(groups).toHaveCount(5)
  for (let i = 0; i < 5; i++) await expect(groups.nth(i)).not.toHaveAttribute('open', '')
  const language = groups.nth(0)
  const heading = language.locator('summary')
  for (const word of ['Dil Seçimi', 'اختيار اللغة', 'Sprachauswahl', 'Choix de la langue', 'Language selection']) await expect(heading).toContainText(word)
  await heading.focus()
  await page.keyboard.press('Enter')
  await expect(language).toHaveAttribute('open', '')
  await expect(language.getByRole('button', { name: /English/ })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(language).not.toHaveAttribute('open', '')
  for (let i = 1; i < 5; i++) await groups.nth(i).locator(':scope > summary').click()
  await expect(page.getByRole('button', { name: /^(Test et|Önizle)$/ })).toHaveCount(0)
  await expect(page.locator('#prayer-switch-sabah')).toBeVisible()
  await expect(page.locator('#sound-switch')).toBeVisible()
})

test('counter and check rings have matching size and stroke', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await ready(page)
  await expect(page.locator('.splash')).toHaveCount(0)
  await page.locator('.bottom-vakit-chips').getByRole('button', { name: 'Akşam', exact: true }).click()
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  const counter = page.locator('.counter-ring')
  const counterBox = await counter.locator('svg').boundingBox()
  const geometry = await counter.locator('.ring-bg').evaluate((circle) => ({
    radius: Number(circle.getAttribute('r')),
    strokeWidth: Number(circle.getAttribute('stroke-width')),
  }))
  await page.getByRole('button', { name: 'Sonraki adıma geç' }).click()
  const done = page.locator('.done-ring')
  await expect(done).toBeVisible()
  const doneBox = await done.boundingBox()
  expect(counterBox.width).toBe(doneBox.width)
  expect(counterBox.height).toBe(doneBox.height)
  expect(geometry.radius * 2 + geometry.strokeWidth).toBe(doneBox.width)
  expect(geometry.strokeWidth).toBe(parseFloat(await done.evaluate((el) => window.getComputedStyle(el).borderTopWidth)))
})

test('returning users see the splash emblem before the app opens', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tesbihat.settings', JSON.stringify({ onboarded: true, permissionsSetup: true })))
  await page.clock.install()
  await page.goto('./')
  const splash = page.locator('.splash')
  await expect(splash).toBeVisible()
  const emblem = splash.locator('img.splash-star')
  await expect(emblem).toBeVisible()
  await expect.poll(() => emblem.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true)
  await page.clock.fastForward(1500)
  await expect(splash).not.toHaveClass(/is-leaving/)
  await page.clock.fastForward(700)
  await expect(splash).toHaveClass(/is-leaving/)
  await page.clock.fastForward(550)
  await expect(splash).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Tesbihata Başla' })).toBeVisible()
})

test('animated startup appears before the application JavaScript is ready', async ({ page }) => {
  let releaseScript
  const scriptGate = new Promise((resolve) => { releaseScript = resolve })
  await page.route('**/assets/*.js', async (route) => {
    await scriptGate
    await route.continue()
  })
  await page.addInitScript(() => localStorage.setItem('tesbihat.settings', JSON.stringify({ onboarded: true, permissionsSetup: true })))
  await page.goto('./', { waitUntil: 'commit' })
  const startup = page.locator('.startup')
  await expect(startup).toBeVisible()
  const mark = startup.locator('img')
  await expect.poll(() => mark.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true)
  await expect(mark).toHaveCSS('animation-name', 'startup-reveal')
  expect(await page.locator('html').evaluate((el) => window.getComputedStyle(el).backgroundColor)).toBe('rgb(6, 15, 12)')
  releaseScript()
  await expect(page.locator('.splash img.splash-star')).toBeVisible()
  await expect(page.locator('.splash')).toHaveCount(0, { timeout: 15000 })
  await expect(page.getByRole('button', { name: 'Tesbihata Başla' })).toBeVisible()
})

test('Ruhi Tesbihat brand is shown on startup and in the app', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('tesbihat.settings', JSON.stringify({ onboarded: true, permissionsSetup: true })))
  await page.goto('./')
  await expect(page.locator('.splash-title')).toHaveText('Ruhi Tesbihat')
  await expect(page.locator('.splash-foot')).toHaveText('RUHİ TESBİHAT')
  await expect(page.locator('.splash')).toHaveCount(0, { timeout: 15000 })
  await expect(page.locator('.app-title-main')).toHaveText('Ruhi Tesbihat')
  await expect(page).toHaveTitle(/Ruhi Tesbihat/)
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  await expect(page.getByText(/Ruhi Tesbihat · Sürüm/)).toBeVisible()
})

test('Turkish mushaf script is displayed in the Quran flow', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await ready(page)
  await expect(page.locator('.start-verse')).toContainText('فَاِذَا قَضَیْتُمُ')
  await page.locator('.bottom-vakit-chips').getByRole('button', { name: 'Sabah', exact: true }).click()
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  await page.getByRole('button', { name: 'Adım listesini aç' }).click()
  await page.getByRole('dialog', { name: 'Adım Listesi' }).getByRole('button', { name: /Fâtiha-i Şerîfe/ }).click()
  const text = page.locator('.quran-text')
  await expect(text).toContainText('اَلْحَمْدُ لِلّٰهِ')
  await expect(text).toContainText('الْعَالَمٖینَ')
  await expect(text).toHaveCSS('font-family', /Scheherazade New/)
  await expect(text).toHaveAttribute('dir', 'rtl')
  expect(await text.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
})

test('Turkish prayer section headings use the correct suffix', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await ready(page)
  for (const [prayer, expected] of [['Sabah', 'Sabah’a Özel'], ['Öğle', 'Öğle’ye Özel'], ['İkindi', 'İkindi’ye Özel'], ['Akşam', 'Akşam’a Özel'], ['Yatsı', 'Yatsı’ya Özel']]) {
    await page.locator('.bottom-vakit-chips').getByRole('button', { name: prayer, exact: true }).click()
    await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
    await page.getByRole('button', { name: 'Adım listesini aç' }).click()
    await page.getByRole('dialog', { name: 'Adım Listesi' }).locator('li').nth(12).locator('button').click()
    await expect(page.locator('.g-section')).toHaveText(expected)
    await page.getByRole('button', { name: 'Kapat', exact: true }).click()
  }
})


test('onboarding requests permissions once in sequence and preserves selections', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await prepareOnboarding(page, { granted: true })
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Dilini seç' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Başla', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Devam et', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Daha kişisel bir deneyim' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.permissionCalls)).toEqual(['notification', 'location'])
  await expect(page.getByRole('button', { name: 'İzin verildi ✓' })).toHaveCount(2)
  await page.getByRole('button', { name: 'Geri', exact: true }).click()
  await page.getByRole('button', { name: 'Devam et', exact: true }).click()
  expect(await page.evaluate(() => window.permissionCalls)).toEqual(['notification', 'location'])
  await page.getByRole('button', { name: 'Devam et', exact: true }).click()
  await page.getByRole('button', { name: 'Gül Kurusu', exact: true }).click()
  await page.getByRole('button', { name: 'Başla', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Tesbihata Başla' })).toBeVisible()
  const settings = await page.evaluate(() => JSON.parse(localStorage.getItem('tesbihat.settings')))
  expect(settings.notifEnabled).toBe(true)
  expect(settings.custom.lat).toBe(37.9)
  expect(settings.theme).toBe('rose')
  await page.reload()
  await expect(page.locator('.splash.is-onboard')).toHaveCount(0)
})

test('permission prompts can be declined and onboarding remains optional', async ({ page }) => {
  await prepareOnboarding(page)
  await page.goto('./')
  await page.getByRole('button', { name: 'Devam et', exact: true }).click()
  await expect.poll(() => page.evaluate(() => window.permissionCalls)).toEqual(['notification', 'location'])
  await expect(page.getByText('Bu adım isteğe bağlıdır. İzin vermeden de devam edebilirsiniz.')).toBeVisible()
  await expect(page.locator('.welcome-permission-help')).toBeVisible()
  await page.getByRole('button', { name: 'Devam et', exact: true }).click()
  await page.getByRole('button', { name: 'Başla', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Tesbihata Başla' })).toBeVisible()
})

test('pending permissions do not trap the user or start a later prompt after skipping', async ({ page }) => {
  await page.addInitScript(() => {
    window.permissionCalls = []
    Object.defineProperty(window, 'Notification', { configurable: true, value: {
      permission: 'default', requestPermission: () => {
        window.permissionCalls.push('notification')
        return new Promise((resolve) => { window.resolvePermission = resolve })
      },
    } })
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
      getCurrentPosition: () => { window.permissionCalls.push('location') },
    } })
  })
  await page.goto('./')
  await page.getByRole('button', { name: 'Devam et', exact: true }).click()
  await expect(page.getByText('İsteniyor…')).toBeVisible()
  await page.getByRole('button', { name: 'Devam et', exact: true }).click()
  await page.evaluate(() => window.resolvePermission('denied'))
  await expect(page.getByRole('heading', { name: 'Görünümünü seç' })).toBeVisible()
  expect(await page.evaluate(() => window.permissionCalls)).toEqual(['notification'])
  await page.getByRole('button', { name: 'Başla', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Tesbihata Başla' })).toBeVisible()
})

test('Arabic onboarding has translated steps and usable compact navigation', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await prepareOnboarding(page)
  await page.goto('./')
  await page.getByRole('button', { name: /العربية/ }).click()
  await expect(page.getByRole('heading', { name: 'اختر لغتك' })).toBeVisible()
  await page.getByRole('button', { name: 'متابعة', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'تجربة أكثر ملاءمة لك' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.permissionCalls)).toEqual(['notification', 'location'])
  const box = await page.getByRole('button', { name: 'متابعة', exact: true }).boundingBox()
  expect(box.y + box.height).toBeLessThanOrEqual(640)
  await page.getByRole('button', { name: 'متابعة', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'اختر المظهر' })).toBeVisible()
})

async function prepareClockAndPrayerTimes(page, time) {
  await page.clock.setFixedTime(new Date(time))
  await page.route('https://api.aladhan.com/**', (route) => route.fulfill({ json: { data: { timings: {
    Imsak: '04:50', Fajr: '05:00', Sunrise: '06:30', Dhuhr: '12:00', Asr: '15:00', Maghrib: '18:00', Isha: '19:30',
  } } } }))
  await ready(page)
}

async function beginCounting(page) {
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  await page.getByRole('button', { name: 'Adım listesini aç' }).click()
  await page.getByRole('dialog', { name: 'Adım Listesi' }).locator('button').filter({ hasText: /0\/\d+/ }).first().click()
  await page.getByRole('button', { name: 'Say', exact: true }).click()
  await page.getByRole('button', { name: 'Say', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Say', exact: true })).toContainText('2')
}

async function changeClock(page, time) {
  await page.clock.setFixedTime(new Date(time))
  await page.evaluate(() => document.dispatchEvent(new window.Event('visibilitychange')))
}

test('active night dhikr survives midnight, reload and explicit close', async ({ page }) => {
  await prepareClockAndPrayerTimes(page, '2026-11-16T23:59:00Z')
  await expect(page.locator('.vl-name')).toHaveText('Yatsı')
  await beginCounting(page)
  const title = await page.locator('.g-title').innerText()
  const step = await page.getByRole('button', { name: 'Adım listesini aç' }).innerText()
  await changeClock(page, '2026-11-17T00:01:00Z')
  await expect(page.locator('.g-title')).toHaveText(title)
  await expect(page.getByRole('button', { name: 'Adım listesini aç' })).toHaveText(step)
  await expect(page.getByRole('button', { name: 'Say', exact: true })).toContainText('2')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Say', exact: true })).toContainText('2', { timeout: 15000 })
  await page.getByRole('button', { name: 'Kapat', exact: true }).click()
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  await expect(page.getByRole('button', { name: 'Say', exact: true })).toContainText('2')
})

test('active noon dhikr stays on its prayer at afternoon time and reminder time', async ({ page }) => {
  await prepareClockAndPrayerTimes(page, '2026-11-16T14:59:00Z')
  await expect(page.locator('.vl-name')).toHaveText('Öğle')
  await beginCounting(page)
  const title = await page.locator('.g-title').innerText()
  const step = await page.getByRole('button', { name: 'Adım listesini aç' }).innerText()
  await changeClock(page, '2026-11-16T15:00:00Z')
  await expect(page.locator('.g-title')).toHaveText(title)
  await expect(page.getByRole('button', { name: 'Adım listesini aç' })).toHaveText(step)
  await expect(page.getByRole('button', { name: 'Say', exact: true })).toContainText('2')
  await changeClock(page, '2026-11-16T15:15:00Z')
  await expect(page.getByRole('button', { name: 'Say', exact: true })).toContainText('2')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Say', exact: true })).toContainText('2', { timeout: 15000 })
  await page.getByRole('button', { name: 'Kapat', exact: true }).click()
  await expect(page.locator('.vl-name')).toHaveText('İkindi')
  await page.locator('.bottom-vakit-chips').getByRole('button', { name: 'Öğle', exact: true }).click()
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  await expect(page.getByRole('button', { name: 'Say', exact: true })).toContainText('2')
})


test('chosen counter target and count are preserved when resuming an active session', async ({ page }) => {
  await prepareClockAndPrayerTimes(page, '2026-11-16T23:58:00Z')
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  await page.getByRole('button', { name: 'Adım listesini aç' }).click()
  await page.getByRole('dialog', { name: 'Adım Listesi' }).locator('li').filter({ hasText: 'Lâ ilâhe illallâh' }).first().locator('button').click()
  await page.locator('.target-chips').getByRole('button', { name: '100×' }).click()
  await page.getByRole('button', { name: 'Say', exact: true }).click()
  await changeClock(page, '2026-11-17T00:01:00Z')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Say', exact: true })).toContainText('1', { timeout: 15000 })
  await expect(page.locator('.target-chips').getByRole('button', { name: '100×' })).toHaveClass(/active/)
  await page.getByRole('button', { name: 'Kapat', exact: true }).click()
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  await expect(page.locator('.target-chips').getByRole('button', { name: '100×' })).toHaveClass(/active/)
  await expect(page.getByRole('button', { name: 'Say', exact: true })).toContainText('1')
})

test('a scheduled afternoon reminder does not interrupt an active noon counter', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-16T15:14:30Z') })
  await page.addInitScript(() => {
    localStorage.setItem('tesbihat.settings', JSON.stringify({ onboarded: true, permissionsSetup: true, notifEnabled: true, reminderMin: 15, soundEnabled: false, vibrationEnabled: false }))
    window.reminderCalls = []
    Object.defineProperty(navigator.serviceWorker, 'getRegistration', { configurable: true, value: async () => ({
      showNotification: async (title, options) => { window.reminderCalls.push({ title, tag: options.tag }) },
    }) })
  })
  await page.route('https://api.aladhan.com/**', (route) => route.fulfill({ json: { data: { timings: {
    Imsak: '04:50', Fajr: '05:00', Sunrise: '06:30', Dhuhr: '12:00', Asr: '15:00', Maghrib: '18:00', Isha: '19:30',
  } } } }))
  await page.goto('./')
  await expect(page.locator('.splash')).toHaveCount(0, { timeout: 15000 })
  await expect(page.locator('.vl-name')).toHaveText('İkindi')
  await page.locator('.bottom-vakit-chips').getByRole('button', { name: 'Öğle', exact: true }).click()
  await beginCounting(page)
  await expect.poll(() => page.evaluate(() => window.__tesbihatTimers?.length ?? 0)).toBeGreaterThan(0)
  await page.clock.fastForward('00:00:40')
  await expect.poll(() => page.evaluate(() => window.reminderCalls.map((call) => call.tag))).toContain('tesbihat-ikindi')
  await expect(page.getByRole('button', { name: 'Say', exact: true })).toContainText('2')
})

for (const [before, after, startTime, endTime] of [
  ['Yatsı', 'Sabah', '2026-11-16T04:59:00Z', '2026-11-16T05:00:00Z'],
  ['Sabah', 'Öğle', '2026-11-16T11:59:00Z', '2026-11-16T12:00:00Z'],
  ['İkindi', 'Akşam', '2026-11-16T17:59:00Z', '2026-11-16T18:00:00Z'],
  ['Akşam', 'Yatsı', '2026-11-16T19:29:00Z', '2026-11-16T19:30:00Z'],
]) {
  test(`active ${before} dhikr continues when ${after} begins`, async ({ page }) => {
    await prepareClockAndPrayerTimes(page, startTime)
    await expect(page.locator('.vl-name')).toHaveText(before)
    await beginCounting(page)
    const title = await page.locator('.g-title').innerText()
    const step = await page.getByRole('button', { name: 'Adım listesini aç' }).innerText()
    await changeClock(page, endTime)
    await expect(page.locator('.g-title')).toHaveText(title)
    await expect(page.getByRole('button', { name: 'Adım listesini aç' })).toHaveText(step)
    await expect(page.getByRole('button', { name: 'Say', exact: true })).toContainText('2')
    await page.getByRole('button', { name: 'Kapat', exact: true }).click()
    await expect(page.locator('.vl-name')).toHaveText(after)
  })
}

test('salawat highlights only the four changing Arabic and Latin words', async ({ page }) => {
  await ready(page)
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  await page.getByRole('button', { name: 'Adım listesini aç' }).click()
  await page.getByRole('dialog', { name: 'Adım Listesi' }).locator('li').filter({ hasText: 'Salâvat-ı Şerîfe' }).first().locator('button').click()
  const arabic = page.locator('.guided-body .arabic')
  const latin = page.locator('.guided-body .latin')
  await expect(arabic.locator('strong')).toHaveText(['سَيِّدِنَا', 'حَبِيبِنَا', 'أَسْعَدِنَا', 'شَفِيعِنَا'])
  await expect(latin.locator('strong')).toHaveText(['seyyidinâ', 'habîbinâ', 'es’adinâ', 'şefî’inâ'])
  for (const el of await arabic.locator('strong').all()) await expect(el).toHaveCSS('font-weight', '700')
  await expect(latin).toHaveText(['seyyidinâ', 'habîbinâ', 'es’adinâ', 'şefî’inâ'].map((word) => `Allâhümme salli ve sellim ve bârik ‘alâ ${word} Muhammedin ve ‘alâ âlihî ‘adede in’âmillâhi ve ifdâlih.`))
  await page.getByRole('button', { name: 'Türkçe Anlamı', exact: true }).click()
  await expect(page.locator('.meaning-panel p')).toHaveText(['Efendimiz', 'Sevgilimiz', 'en bahtiyarımız', 'Şefaatçimiz'].map((word) => `Allah’ım! Nimetlerin ve lütufların sayısınca ${word} Muhammed’e ve âline salât, selâm ve bereket ihsan eyle.`))
})

test('settings theme choices match onboarding icons, styling and two-column layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'light' })
  await prepareOnboarding(page)
  await page.goto('./')
  await enterThemeStep(page)
  const onboarding = page.locator('.splash-theme')
  const labels = ['Sistem', 'Koyu', 'Açık', 'AMOLED', 'Gül Kurusu', 'Koyu Gül Kurusu']
  const snapshots = {}
  const styles = (group) => group.locator('button').evaluateAll((buttons) => buttons.map((button) => {
    const style = window.getComputedStyle(button)
    const rect = button.getBoundingClientRect()
    return {
      icon: button.querySelector('svg')?.outerHTML,
      active: button.getAttribute('aria-pressed'),
      background: style.backgroundImage, backgroundColor: style.backgroundColor, shadow: style.boxShadow, color: style.color, border: style.borderColor,
      font: style.fontWeight, height: rect.height,
    }
  }))
  for (const label of labels) {
    await onboarding.getByRole('button', { name: label, exact: true }).click()
    await page.mouse.move(0, 0)
    await page.waitForTimeout(250) // let theme-colour transitions finish
    snapshots[label] = await styles(onboarding)
  }
  await page.getByRole('button', { name: 'Başla', exact: true }).click()
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  await page.locator('summary').filter({ hasText: 'Görünüm' }).click()
  const settings = page.locator('.settings-theme-chips')
  for (const label of labels) {
    await settings.getByRole('button', { name: label, exact: true }).click()
    await page.mouse.move(0, 0)
    await expect.poll(() => styles(settings)).toEqual(snapshots[label])
  }
  const positions = await settings.locator('button').evaluateAll((buttons) => buttons.map((button) => {
    const { left, top } = button.getBoundingClientRect()
    return { left, top }
  }))
  expect(positions[0].top).toBe(positions[1].top)
  expect(positions[2].top).toBe(positions[3].top)
  expect(positions[0].left).toBe(positions[4].left)
  await page.reload()
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  await page.locator('summary').filter({ hasText: 'Görünüm' }).click()
  await expect(settings.getByRole('button', { name: 'Koyu Gül Kurusu', exact: true })).toHaveAttribute('aria-pressed', 'true')
})

test('new decorative icons preserve settings, compact controls and reading interactions', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await ready(page)
  const start = page.getByRole('button', { name: 'Tesbihata Başla', exact: true })
  await expect(start.locator('svg[aria-hidden="true"]')).toHaveCount(1)
  await expect(page.locator('.quick-sheet-label svg[aria-hidden="true"]')).toHaveCount(1)
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  const groups = page.locator('.settings-group')
  await expect(groups).toHaveCount(5)
  await expect(groups.locator('.settings-group-icon svg[aria-hidden="true"]')).toHaveCount(5)
  const appearance = groups.filter({ hasText: 'Görünüm' })
  await appearance.locator('summary').click()
  await expect(appearance.locator('.settings-group-content')).toBeVisible()
  await expect(appearance.locator('.settings-group-icon svg')).toHaveCSS('transform', 'none')
  await appearance.getByRole('button', { name: 'Açık', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByRole('button', { name: 'Geri', exact: true }).click()
  await start.click()
  const toolbar = page.locator('.guided-top.inflow')
  const layout = await toolbar.evaluate((el) => ({
    width: el.clientWidth, scrollWidth: el.scrollWidth,
    progressWidth: el.querySelector('.g-progress').getBoundingClientRect().width,
  }))
  expect(layout.scrollWidth).toBeLessThanOrEqual(layout.width)
  expect(layout.progressWidth).toBeGreaterThanOrEqual(24)
  const stepList = page.getByRole('button', { name: 'Adım listesini aç' })
  await expect(stepList.locator('svg[aria-hidden="true"]')).toHaveCount(1)
  await stepList.click()
  await expect(page.getByRole('dialog', { name: 'Adım Listesi' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(stepList).toBeFocused()
  const meaning = page.getByRole('button', { name: 'Türkçe Anlamı' })
  await expect(meaning.locator('svg[aria-hidden="true"]')).toHaveCount(2)
  await meaning.click()
  await expect(meaning).toHaveAttribute('aria-expanded', 'true')
})

test('decorative settings icons and controls remain usable in RTL', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await ready(page)
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  await page.locator('summary').filter({ hasText: 'Dil Seçimi' }).click()
  await page.getByRole('button', { name: /العربية/ }).click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  const summaries = page.locator('.settings-group-summary')
  await expect(summaries.locator('.settings-group-icon svg[aria-hidden="true"]')).toHaveCount(5)
  const fits = await summaries.evaluateAll((rows) => rows.every((row) => row.scrollWidth <= row.clientWidth))
  expect(fits).toBe(true)
})

test('Android reminder plan is configured, updated for location and cancelled', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'))
  await page.addInitScript(() => {
    localStorage.setItem('tesbihat.settings', JSON.stringify({ onboarded: true, permissionsSetup: true, notifEnabled: true, reminderMin: 15 }))
    window.reminderBridgeCalls = []
    window.CapacitorCustomPlatform = { name: 'android' }
    window.Capacitor = {
      isNativePlatform: () => true,
      Plugins: { ReminderPlanner: {
        configure: async (plan) => { window.reminderBridgeCalls.push({ type: 'configure', plan }) },
        cancel: async () => { window.reminderBridgeCalls.push({ type: 'cancel' }) },
      } },
      PluginHeaders: [{ name: 'LocalNotifications', methods: [{ name: 'getPending', rtype: 'promise' }, { name: 'cancel', rtype: 'promise' }] }],
      nativePromise: async (plugin, method) => {
        window.reminderBridgeCalls.push({ type: `${plugin}.${method}` })
        return method === 'getPending' ? { notifications: [{ id: 7 }] } : {}
      },
    }
  })
  await page.route('https://api.aladhan.com/**', (route) => route.fulfill({ json: { data: { timings: {
    Imsak: '04:50', Fajr: '05:00', Sunrise: '06:30', Dhuhr: '12:00', Asr: '15:00', Maghrib: '18:00', Isha: '19:30',
  } } } }))
  await page.goto('./')
  await expect.poll(() => page.evaluate(() => window.reminderBridgeCalls.filter((call) => call.type === 'configure').at(-1)?.plan.minutes)).toEqual([300, 720, 900, 1080, 1170])
  let calls = await page.evaluate(() => window.reminderBridgeCalls)
  let plan = calls.filter((call) => call.type === 'configure').at(-1).plan
  expect(plan.date).toBe('2026-11-16')
  expect(plan.bodies).toHaveLength(5)
  expect(plan.delay).toBe(15)
  expect(calls.some((call) => call.type === 'LocalNotifications.cancel')).toBe(true)
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  await page.locator('.settings-group > summary').filter({ hasText: 'Konum' }).click()
  const oldLat = plan.latitude
  await page.locator('#city').selectOption('istanbul')
  await expect.poll(() => page.evaluate(() => window.reminderBridgeCalls.filter((call) => call.type === 'configure').at(-1)?.plan.latitude)).not.toBe(oldLat)
  await expect.poll(() => page.evaluate(() => window.reminderBridgeCalls.filter((call) => call.type === 'configure').at(-1)?.plan.minutes)).toEqual([300, 720, 900, 1080, 1170])
  calls = await page.evaluate(() => window.reminderBridgeCalls)
  plan = calls.filter((call) => call.type === 'configure').at(-1).plan
  expect(plan.latitude).not.toBe(oldLat)
  await page.locator('summary').filter({ hasText: 'Ezan Sonrası Hatırlatma' }).click()
  await page.locator('#notif-switch').click()
  await expect.poll(() => page.evaluate(() => window.reminderBridgeCalls.some((call) => call.type === 'cancel'))).toBe(true)
})

test('sunrise ends the prayer countdown and source is in the collapsed overview', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-16T06:30:00Z'))
  await page.addInitScript(() => localStorage.setItem('tesbihat.settings', JSON.stringify({ onboarded: true, permissionsSetup: true })))
  await page.route('https://api.aladhan.com/**', (route) => route.fulfill({ json: { data: { timings: {
    Imsak: '04:50', Fajr: '05:00', Sunrise: '06:30', Dhuhr: '12:00', Asr: '15:00', Maghrib: '18:00', Isha: '19:30',
  } } } }))
  await page.goto('./')
  await expect(page.locator('.date-countdown')).toContainText('Sabah namazı vakti güneşle sona erdi')
  await expect(page.getByText('AlAdhan çevrimiçi hesap', { exact: false })).toHaveCount(0)
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  const overview = page.locator('.prayer-overview')
  await expect(overview).not.toHaveAttribute('open', '')
  await expect(page.locator('.settings-group').filter({ hasText: 'Görünüm' }).locator('+ .prayer-overview')).toHaveCount(1)
  await overview.locator('summary').click()
  await expect(overview).toContainText('AlAdhan çevrimiçi hesap')
  await page.getByRole('button', { name: 'Geri', exact: true }).click()
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  await expect(page.locator('.prayer-overview')).not.toHaveAttribute('open', '')
})

test('per-prayer settings persist, offline-only mode blocks requests, and health and time zone are visible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'))
  await page.addInitScript(() => {
    if (!localStorage.getItem('tesbihat.settings')) localStorage.setItem('tesbihat.settings', JSON.stringify({ onboarded: true, permissionsSetup: true, notifEnabled: true }))
    window.reminderBridgeCalls = []
    window.CapacitorCustomPlatform = { name: 'android' }
    window.Capacitor = {
      isNativePlatform: () => true,
      Plugins: { ReminderPlanner: {
        configure: async (plan) => { window.reminderBridgeCalls.push(plan) },
        cancel: async () => {},
        status: async () => ({ notificationsEnabled: true, channelEnabled: true, exactAllowed: false, batteryUnrestricted: false, nextAt: 1794834000000 }),
      } },
      PluginHeaders: [{ name: 'LocalNotifications', methods: [{ name: 'getPending', rtype: 'promise' }, { name: 'cancel', rtype: 'promise' }] }],
      nativePromise: async (_plugin, method) => method === 'getPending' ? { notifications: [] } : {},
    }
  })
  let requests = 0
  await page.route('https://api.aladhan.com/**', (route) => {
    requests++
    return route.fulfill({ json: { data: { timings: { Fajr: '05:00', Imsak: '04:50', Sunrise: '06:30', Dhuhr: '12:00', Asr: '15:00', Maghrib: '18:00', Isha: '19:30' } } } })
  })
  await page.goto('./')
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  await page.locator('.prayer-overview summary').click()
  await expect(page.locator('.prayer-overview')).toContainText('AlAdhan')
  await expect(page.locator('.prayer-overview')).toContainText('Diyarbakır')
  await expect(page.locator('.prayer-overview')).toContainText('Sonraki vakit')
  await expect(page.locator('.zone-warning')).toContainText('Europe/Istanbul')
  await page.locator('summary').filter({ hasText: 'Ezan Sonrası Hatırlatma' }).click()
  await page.locator('#prayer-switch-ogle').click()
  await page.getByRole('combobox', { name: 'Sabah · Kaç dakika sonra hatırlat?' }).selectOption('30')
  await expect.poll(() => page.evaluate(() => window.reminderBridgeCalls.at(-1)?.enabled)).toEqual([true, false, true, true, true])
  await expect.poll(() => page.evaluate(() => window.reminderBridgeCalls.at(-1)?.delays)).toEqual([30, 15, 15, 15, 15])
  await page.getByText('Bildirim sağlığı', { exact: true }).click()
  await expect(page.locator('.reminder-health')).toContainText('Kesin alarm izni: Kapalı')
  await expect(page.locator('.reminder-health')).toContainText('Sonraki planlanan hatırlatma')
  await page.locator('.settings-group > summary').filter({ hasText: 'Konum' }).click()
  await page.locator('#offline-only').click()
  await expect(page.locator('.prayer-overview')).toContainText('Çevrimdışı')
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('tesbihat.settings')).offlineOnly)).toBe(true)
  const before = requests
  await page.reload()
  await expect(page.locator('.time-source')).toHaveCount(0)
  await page.waitForTimeout(300)
  expect(requests).toBe(before)
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  await page.locator('summary').filter({ hasText: 'Ezan Sonrası Hatırlatma' }).click()
  await expect(page.locator('#prayer-switch-ogle')).toHaveAttribute('aria-checked', 'false')
  await expect(page.getByRole('combobox', { name: 'Sabah · Kaç dakika sonra hatırlat?' })).toHaveValue('30')
})

test('web reminders respect the saved prayer switches and individual delays', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-16T04:00:00Z'))
  await page.addInitScript(() => {
    localStorage.setItem('tesbihat.settings', JSON.stringify({ onboarded: true, permissionsSetup: true, notifEnabled: true,
      reminders: { sabah: { enabled: true, delay: 30 }, ogle: { enabled: false, delay: 15 }, ikindi: { enabled: false, delay: 15 }, aksam: { enabled: true, delay: 5 }, yatsi: { enabled: false, delay: 15 } } }))
    Object.defineProperty(window, 'Notification', { configurable: true, value: { permission: 'granted' } })
  })
  await page.route('https://api.aladhan.com/**', (route) => route.fulfill({ json: { data: { timings: {
    Fajr: '05:00', Sunrise: '06:30', Dhuhr: '12:00', Asr: '15:00', Maghrib: '18:00', Isha: '19:30',
  } } } }))
  await page.goto('./')
  await expect.poll(() => page.evaluate(() => window.__tesbihatNextEvents)).toEqual([
    { prayerId: 'sabah', at: new Date('2026-11-16T05:30:00Z').getTime() },
    { prayerId: 'aksam', at: new Date('2026-11-16T18:05:00Z').getTime() },
  ])
})

test('first-run location disclosure precedes online prayer requests', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await prepareOnboarding(page)
  let requests = 0
  await page.route('https://api.aladhan.com/**', (route) => { requests++; return route.abort() })
  await page.goto('./')
  await expect(page.locator('.welcome-disclosure')).toContainText('AlAdhan')
  await page.waitForTimeout(300)
  expect(requests).toBe(0)
})

test('all themes give settings cards and quick panel visible elevation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await ready(page)
  await expect(page.locator('.quick-sheet')).not.toHaveCSS('box-shadow', 'none')
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  const group = page.locator('.settings-group').filter({ hasText: 'Görünüm' })
  await group.locator('summary').click()
  for (const theme of ['Koyu', 'Açık', 'AMOLED', 'Gül Kurusu', 'Koyu Gül Kurusu', 'Sistem']) {
    await group.getByRole('button', { name: theme, exact: true }).click()
    await expect(group).not.toHaveCSS('box-shadow', 'none')
    await expect(page.locator('.prayer-overview')).not.toHaveCSS('box-shadow', 'none')
  }
})


test('tahlil has a check confirmation instead of a counter and resumes correctly', async ({ page }) => {
  await ready(page)
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  await page.getByRole('button', { name: 'Adım listesini aç' }).click()
  const list = page.getByRole('dialog', { name: 'Adım Listesi' })
  const tahlil = list.locator('li').filter({ hasText: 'Tahlil' })
  await expect(tahlil.locator('.step-list-meta')).toBeEmpty()
  await tahlil.getByRole('button').click()
  await expect(page.locator('.g-title')).toHaveText('Tahlil')
  await expect(page.getByRole('button', { name: 'Say', exact: true })).toHaveCount(0)
  await expect(page.locator('.counter-ring')).toHaveCount(0)
  const confirm = page.getByRole('button', { name: 'Okudum — Devam' })
  await expect(confirm).toHaveClass(/done-ring/)
  await expect(confirm.locator('svg path')).toHaveCount(1)
  await page.reload()
  await expect(page.locator('.g-title')).toHaveText('Tahlil', { timeout: 15000 })
  await page.getByRole('button', { name: 'Okudum — Devam' }).click()
  await expect(page.locator('.g-title')).toHaveText('Dua')
  await page.getByRole('button', { name: 'Geri', exact: true }).click()
  await expect(page.locator('.g-title')).toHaveText('Tahlil')
  await expect(page.getByRole('button', { name: 'Okudum — Devam' })).toBeVisible()
})


test('closing Fatiha displays the Latin reading without changing the Arabic or meaning', async ({ page }) => {
  await ready(page)
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  await page.getByRole('button', { name: 'Adım listesini aç' }).click()
  await page.getByRole('dialog', { name: 'Adım Listesi' }).getByRole('button', { name: /Fâtiha-i Şerîfe/ }).click()
  await expect(page.locator('.quran-text')).toBeVisible()
  await expect(page.locator('.guided-body .latin')).toContainText('Bismillâhirrahmânirrahîm')
  await expect(page.locator('.guided-body .latin')).toContainText('leddâllîn')
  await page.getByRole('button', { name: 'Türkçe Anlamı' }).click()
  await expect(page.locator('.guided-body')).toContainText('Rahman ve Rahim olan Allah')
})


for (const [prayer, title, first, last, total] of [
  ['Sabah', 'Yâsîn Suresi', 1, 83, 83],
  ['Sabah', 'Haşr Suresi', 20, 24, 5],
  ['Öğle', 'Nuh Suresi', 1, 28, 28],
  ['İkindi', 'Nebe Suresi', 1, 40, 40],
  ['Akşam', 'Vâkıa Suresi', 1, 96, 96],
  ['Yatsı', 'Mülk Suresi', 1, 30, 30],
  ['Yatsı', 'Âmenerrasûlü', 285, 286, 2],
]) {
  test(`${title} shows the complete verse-numbered Latin reading`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 })
    await ready(page)
    await page.locator('.bottom-vakit-chips').getByRole('button', { name: prayer, exact: true }).click()
    await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
    await page.getByRole('button', { name: 'Adım listesini aç' }).click()
    await page.getByRole('dialog', { name: 'Adım Listesi' }).getByRole('button', { name: new RegExp(title) }).click()
    const reading = page.locator('.quran-reading')
    const verses = reading.locator('li')
    await expect(verses).toHaveCount(total)
    await expect(verses.first()).toHaveAttribute('value', String(first))
    await expect(verses.last()).toHaveAttribute('value', String(last))
    await expect(reading.locator('ol')).toHaveAttribute('dir', 'ltr')
    if (prayer === 'Akşam') {
      await expect(reading).toContainText('Kullanıcı tarafından paylaşılan okunuş')
      await expect(reading).toContainText('Parantez dışı durak')
      await expect(reading.locator('li[value="36"]')).toContainText('ebkârâ (ebkâren)')
    } else if (title === 'Nebe Suresi') {
      await expect(reading).toContainText('Kullanıcı tarafından paylaşılan okunuş')
      await expect(reading).toContainText('Parantez dışı durak')
      await expect(reading.locator('li[value="30"]')).toContainText('zûqû fe len')
    } else if (title === 'Nuh Suresi') {
      await expect(reading).toContainText('Kullanıcı tarafından paylaşılan okunuş')
      await expect(reading.locator('li[value="14"]')).toContainText('qad haleqakum')
      await expect(reading.locator('li[value="28"]')).toContainText('Rabbiğfir')
    } else if (title === 'Mülk Suresi') {
      await expect(reading).toContainText('Kullanıcı tarafından paylaşılan okunuş')
      await expect(reading.locator('li[value="4"]')).toContainText('Summerciıl')
      await expect(reading.locator('li[value="30"]')).toContainText('bimâin maîn')
    } else if (title === 'Haşr Suresi') {
      await expect(reading).toContainText('Kullanıcı tarafından paylaşılan okunuş')
      await expect(reading.locator('li[value="23"]')).toContainText('Elmelikul quddûsus')
      await expect(reading.locator('li[value="24"]')).toContainText('hâliqul bâriul')
    } else if (title === 'Yâsîn Suresi') {
      await expect(reading).toContainText('Kullanıcı tarafından paylaşılan okunuş')
      await expect(reading.locator('li[value="1"]')).toContainText('Yâsîn.')
      await expect(reading.locator('li[value="83"]')).toContainText('Fesubhânellezî')
    } else if (title === 'Âmenerrasûlü') {
      await expect(reading).toContainText('Kullanıcı tarafından paylaşılan okunuş')
      await expect(reading.locator('li[value="285"]')).toContainText('nuferriqu')
      await expect(reading.locator('li[value="286"]')).toContainText('qavmil kâfirîn')
    }
    if (first > 1) await expect(reading.locator('.quran-reading-basmala')).toHaveCount(0)
    else await expect(reading.locator('.quran-reading-basmala')).toBeVisible()
    if (prayer === 'İkindi') {
      await expect(reading).toContainText('Bu bölümde q')
      await expect(reading.locator('li[value="8"]')).toContainText('halaqnâkum')
      await expect(reading.locator('li[value="17"]')).toContainText('kâne mîqâtâ')
    }
    if (prayer === 'Akşam') {
      await reading.locator('li[value="76"] button').click()
      await expect(page.getByRole('dialog', { name: 'Rızık Duası' })).toBeVisible()
      await page.getByRole('button', { name: 'Kapat — Vâkıa 74. ayetten devam et' }).click()
      await expect(reading.locator('li[value="74"]')).toBeVisible()
    }
  })
}

test('provision prayer dialog traps keyboard focus and restores its opener', async ({ page }) => {
  await ready(page)
  await page.locator('.bottom-vakit-chips').getByRole('button', { name: 'Akşam', exact: true }).click()
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  await page.getByRole('button', { name: 'Adım listesini aç' }).click()
  await page.getByRole('dialog', { name: 'Adım Listesi' }).getByRole('button', { name: /Vâkıa Suresi/ }).click()
  const opener = page.locator('.quran-reading li[value="76"] button')
  await opener.click()
  const dialog = page.getByRole('dialog', { name: 'Rızık Duası' })
  const close = dialog.getByRole('button', { name: 'Kapat', exact: true })
  await expect(close).toBeFocused()
  const last = dialog.getByRole('button', { name: 'Kapat — Vâkıa 74. ayetten devam et' })
  await last.focus()
  await page.keyboard.press('Tab')
  await expect(dialog.locator('button').first()).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(last).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(opener).toBeFocused()
})

test('settings switches have 48 pixel touch targets across themes', async ({ page }) => {
  await ready(page)
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  await page.locator('summary').filter({ hasText: 'Ses ve Titreşim' }).click()
  for (const theme of ['dark', 'light', 'amoled', 'rose', 'rose-dark']) {
    await page.locator('html').evaluate((node, value) => { node.dataset.theme = value }, theme)
    for (const id of ['#sound-switch', '#vibration-switch']) {
      const box = await page.locator(id).boundingBox()
      expect(box.width, `${theme}/${id}`).toBeGreaterThanOrEqual(48)
      expect(box.height, `${theme}/${id}`).toBeGreaterThanOrEqual(48)
    }
  }
  await page.locator('#vibration-switch').click()
  await expect(page.locator('#vibration-switch')).toHaveAttribute('aria-checked', 'false')
})

test('landscape home keeps scripture, start button and quick panel reachable by scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 320 })
  await ready(page)
  const action = page.getByRole('button', { name: 'Tesbihata Başla' })
  await action.scrollIntoViewIfNeeded()
  await expect(action).toBeInViewport()
  await page.locator('.quick-sheet-handle').scrollIntoViewIfNeeded()
  await page.locator('.quick-sheet-handle').click()
  await expect(page.locator('#quick-city')).toBeVisible()
  await page.locator('.quick-sheet-handle').click()
  await action.click()
  await expect(page.getByRole('button', { name: 'Adım listesini aç' })).toBeVisible()
})


test('dark dusty rose is selectable, persists and styles the prayer flow', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await prepareOnboarding(page)
  await page.goto('./')
  await enterThemeStep(page)
  await page.getByRole('button', { name: 'Koyu Gül Kurusu', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'rose-dark')
  await page.getByRole('button', { name: 'Başla', exact: true }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'rose-dark')
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  await expect(page.locator('.flow-overlay')).toHaveCSS('background-color', 'rgb(37, 21, 30)')
  await expect(page.locator('.g-title')).toHaveCSS('color', 'rgb(250, 237, 240)')
  await page.getByRole('button', { name: 'Adım listesini aç' }).click()
  await expect(page.getByRole('dialog', { name: 'Adım Listesi' })).toBeVisible()
})

test('compact home keeps long translated scripture and controls reachable at larger text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await ready(page)
  await page.evaluate(() => localStorage.setItem('tesbihat.lang', 'fr'))
  await page.reload()
  await expect(page.locator('.splash')).toHaveCount(0, { timeout: 15000 })
  await page.addStyleTag({ content: '.start-verse-tr { font-size: 18px !important; line-height: 1.6 !important; }' })
  const verse = page.locator('.start-verse-tr')
  const action = page.locator('.start-cta')
  const sheet = page.locator('.quick-sheet')
  await expect(verse).toContainText('prescription à des temps déterminés')
  const layout = await page.evaluate(() => ({
    action: document.querySelector('.start-cta').getBoundingClientRect().bottom,
    sheet: document.querySelector('.quick-sheet').getBoundingClientRect().top,
    scrollable: document.querySelector('.start-screen').scrollHeight > document.querySelector('.start-screen').clientHeight,
  }))
  expect(layout.action).toBeLessThanOrEqual(layout.sheet)
  expect(layout.scrollable).toBe(true)
  await sheet.locator('.quick-sheet-handle').click()
  await expect(page.locator('#quick-city')).toBeVisible()
  await action.click()
  await expect(page.locator('.flow-overlay')).toBeVisible()
})

test('theme base text tokens have readable contrast, including system appearances', async ({ page }) => {
  await ready(page)
  await page.getByRole('button', { name: 'Ayarlar', exact: true }).click()
  await page.locator('summary').filter({ hasText: 'Görünüm' }).click()
  const group = page.locator('.settings-theme-chips')
  const cases = [
    ['Koyu', 'dark', 'dark'], ['Açık', 'light', 'light'], ['AMOLED', 'amoled', 'dark'],
    ['Gül Kurusu', 'rose', 'light'], ['Koyu Gül Kurusu', 'rose-dark', 'dark'],
    ['Sistem', 'dark', 'dark'], ['Sistem', 'light', 'light'],
  ]
  for (const [label, resolved, scheme] of cases) {
    await page.emulateMedia({ colorScheme: scheme })
    await group.getByRole('button', { name: label, exact: true }).click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', resolved)
    const tokens = await page.locator('html').evaluate((node) => {
      const css = window.getComputedStyle(node)
      return ['--bg-1', '--cream', '--cream-dim'].map((name) => css.getPropertyValue(name).trim())
    })
    const luminance = (color) => {
      expect(color).toMatch(/^#[0-9a-f]{6}$/i)
      const channels = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
        .map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
      return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722
    }
    for (const foreground of tokens.slice(1)) {
      const values = [luminance(foreground), luminance(tokens[0])].sort((a, b) => b - a)
      expect((values[0] + 0.05) / (values[1] + 0.05), `${label} (${resolved}) ${foreground} / ${tokens[0]}`).toBeGreaterThanOrEqual(4.5)
    }
  }
})

test('33 repetitions rise gradually and remain complete until confirmation', async ({ page }) => {
  await page.addInitScript(() => {
    window.vibrationPatterns = []
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: (pattern) => { window.vibrationPatterns.push(pattern); return true } })
  })
  await ready(page)
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  await page.getByRole('button', { name: 'Adım listesini aç' }).click()
  await page.getByRole('dialog', { name: 'Adım Listesi' }).getByRole('button', { name: /Sübhânallâh/ }).first().click()
  const step = await page.getByRole('button', { name: 'Adım listesini aç' }).textContent()
  const counter = page.getByRole('button', { name: 'Say', exact: true })
  for (let i = 0; i < 33; i++) await counter.click()
  const pulses = await page.evaluate(() => window.vibrationPatterns)
  expect(pulses).toHaveLength(33)
  expect(pulses[0]).toBe(10)
  expect(pulses[32]).toBe(90)
  expect(pulses.every((n, i) => i === 0 || n >= pulses[i - 1])).toBe(true)
  await expect(page.getByRole('button', { name: 'Adım listesini aç' })).toHaveText(step)
  await expect(page.locator('.done-ring')).toBeVisible()
  await page.reload()
  await expect(page.locator('.done-ring')).toBeVisible({ timeout: 15000 })
  await page.locator('.done-ring').click()
  await expect(page.getByRole('button', { name: 'Adım listesini aç' })).not.toHaveText(step)
})

test('interactive concept counts independently and waits for confirmation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./prototip/')
  const bead = page.locator('#bead')
  await expect(page.locator('#count')).toHaveText('0')
  await bead.click()
  await expect(page.locator('#count')).toHaveText('1')
  await page.locator('#reset').click()
  await expect(page.locator('#count')).toHaveText('0')
  for (let i = 0; i < 33; i++) await bead.click()
  await expect(page.locator('#count')).toHaveText('33')
  await expect(bead).toBeDisabled()
  await expect(page.locator('#confirm')).toBeVisible()
  await page.locator('#confirm').click()
  await expect(page.locator('#status')).toContainText('başka bir zikre geçmez')
  expect(await page.evaluate(() => localStorage.getItem('tesbihat.activeVakit'))).toBeNull()
})

test('3D concept switches materials and counts independently', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./prototip-3d/')
  const bead = page.locator('#tap')
  await expect(page.getByRole('button', { name: /Kehribar/ })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: /Abanoz/ }).click()
  await expect(page.getByRole('button', { name: /Abanoz/ })).toHaveAttribute('aria-pressed', 'true')
  await bead.click()
  await expect(page.locator('#count')).toHaveText('1')
  await page.getByRole('button', { name: /Sıfırla/ }).click()
  await expect(page.locator('#count')).toHaveText('0')
  for (let i = 0; i < 33; i++) await bead.click()
  await expect(page.locator('#count')).toHaveText('33')
  await expect(bead).toBeDisabled()
  await expect(page.locator('#confirm')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('tesbihat.activeVakit'))).toBeNull()
})

test('3D concept drag advances once, short drags cancel, and keyboard activation works', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./prototip-3d/')
  const bead = page.locator('#tap')
  await expect(bead).toBeVisible()
  const box = await bead.boundingBox()
  const y = box.y + box.height / 2
  const start = box.x + box.width * .72
  await page.mouse.move(start, y)
  await page.mouse.down()
  await page.mouse.move(start - box.width * .4, y, { steps: 8 })
  await page.mouse.up()
  await expect(page.locator('#count')).toHaveText('1')
  await page.mouse.move(start, y)
  await page.mouse.down()
  await page.mouse.move(start - 16, y, { steps: 3 })
  await page.mouse.up()
  await expect(page.locator('#count')).toHaveText('1')
  await bead.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('#count')).toHaveText('2')
})

test('3D concept respects reduced motion and stays usable on compact screens', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setViewportSize({ width: 320, height: 640 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./prototip-3d/')
  const tap = page.locator('#tap')
  await expect(tap).toBeVisible()
  await tap.click()
  await expect(page.locator('#count')).toHaveText('1')
  await page.getByRole('button', { name: /Abanoz/ }).click()
  await expect(page.getByRole('button', { name: /Abanoz/ })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: /Sıfırla/ }).click()
  await expect(page.locator('#count')).toHaveText('0')
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  expect(fits).toBe(true)
  expect(errors).toEqual([])
})

test('changing the 3D material does not alter the demo count', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto('./prototip-3d/')
  const bead = page.locator('#tap')
  await bead.click()
  await bead.click()
  await page.getByRole('button', { name: /Abanoz/ }).click()
  await expect(page.locator('#count')).toHaveText('2')
  await page.getByRole('button', { name: /Kehribar/ }).click()
  await expect(page.locator('#count')).toHaveText('2')
  await bead.click()
  await expect(page.locator('#count')).toHaveText('3')
})

test('3D sound uses a local recording and remains optional', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('./prototip-3d/')
  const response = await page.request.get('./prototip-3d/audio/woodblock.wav')
  expect(response.ok()).toBe(true)
  expect((await response.body()).subarray(0, 4).toString()).toBe('RIFF')
  const sound = page.locator('#sound')
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  await page.locator('#tap').click()
  await expect(page.locator('#count')).toHaveText('1')
  await expect(page.getByRole('link', { name: /Woodblock.wav/ })).toBeVisible()
  await sound.click()
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  expect(errors).toEqual([])
})

test('3D gestures do not count on a rightward drag or a cancelled touch', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./prototip-3d/')
  const bead = page.locator('#tap')
  const box = await bead.boundingBox()
  const x = box.x + box.width * .3
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + box.width * .4, y, { steps: 6 })
  await page.mouse.up()
  await expect(page.locator('#count')).toHaveText('0')
  await bead.dispatchEvent('pointerdown', { pointerId: 22, pointerType: 'touch', isPrimary: true, button: 0, clientX: x, clientY: y })
  await bead.dispatchEvent('pointercancel', { pointerId: 22, pointerType: 'touch', isPrimary: true })
  await expect(page.locator('#count')).toHaveText('0')
  await bead.click()
  await expect(page.locator('#count')).toHaveText('1')
})

test('3D completion requires one confirmation and reset enables a new round', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto('./prototip-3d/')
  const bead = page.locator('#tap')
  for (let i = 0; i < 33; i++) await bead.click()
  const confirm = page.locator('#confirm')
  await expect(confirm).toBeFocused()
  await confirm.click()
  await expect(confirm).toBeDisabled()
  await expect(page.locator('#status')).toContainText('Sıfırla')
  await page.locator('#reset').click()
  await expect(page.locator('#count')).toHaveText('0')
  await expect(bead).toBeEnabled()
  for (let i = 0; i < 33; i++) await bead.click()
  await expect(confirm).toBeEnabled()
})

test('3D main counter stays compact, counts once per gesture, and resumes', async ({ page }) => {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.setViewportSize({ width: 320, height: 640 })
  await ready(page)
  await page.locator('.bottom-vakit-chips').getByRole('button', { name: 'Sabah', exact: true }).click()
  await page.getByRole('button', { name: 'Tesbihata Başla' }).click()
  const counter = page.locator('.bead-counter')
  await expect(counter).toBeVisible()
  await expect(counter.locator('canvas')).toHaveAttribute('data-scene', /ready|unavailable/, { timeout: 20000 })
  const box = await counter.boundingBox()
  expect(box.height).toBe(92)
  expect(box.width).toBeGreaterThan(160)
  expect(box.width).toBeLessThanOrEqual(220)
  await expect(counter.locator('.counter-num')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await counter.click()
  await expect(counter.locator('.counter-num b')).toHaveText('1')
  const x=box.x+box.width*.72, y=box.y+box.height/2
  await page.mouse.move(x,y); await page.mouse.down()
  await page.mouse.move(x-50,y,{steps:5}); await page.mouse.up()
  await expect(counter.locator('.counter-num b')).toHaveText('2')
  await page.mouse.move(box.x+30,y); await page.mouse.down()
  await page.mouse.move(box.x+80,y,{steps:5}); await page.mouse.up()
  await expect(counter.locator('.counter-num b')).toHaveText('2')
  await page.reload()
  await expect(page.locator('.counter-num b')).toHaveText('2', { timeout:15000 })
  await page.getByRole('button', { name:'Adım listesini aç' }).click()
  await page.getByRole('dialog', { name:'Adım Listesi' }).getByRole('button', { name:/Yâsîn Suresi/ }).click()
  await expect(page.locator('.quran-text')).toBeVisible()
  await expect(page.locator('.bead-scene')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('main counter works if 3D renderer cannot load', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = window.HTMLCanvasElement.prototype.getContext
    window.HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl' ? null : getContext.call(this, type, ...args)
    }
  })
  await ready(page)
  await page.getByRole('button', { name:'Tesbihata Başla' }).click()
  await expect(page.locator('.bead-scene')).toHaveAttribute('data-scene','unavailable')
  await page.locator('.bead-counter').click()
  await expect(page.locator('.counter-num b')).toHaveText('1')
})

test('offline shell includes the 3D renderer without caching the demo', async ({ page }) => {
  const sw = await (await page.request.get('./sw.js')).text()
  expect(sw).toContain('./prototip-3d/vendor/three.module.min.js')
  expect(sw).not.toContain('./prototip-3d/scene.js')
})

for (const [label, viewport] of [['phone', { width: 320, height: 640 }], ['desktop', { width: 1280, height: 800 }]]) {
  test(`design studio remains isolated and usable on ${label}`, async ({ page }) => {
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.setViewportSize(viewport)
    await page.addInitScript(() => localStorage.setItem('tesbihat.activeVakit', 'studio-test-sentinel'))
    await page.goto('./tasarim-atolyesi/')
    await expect(page.getByRole('heading', { name: /huzur vakti/i })).toBeVisible()
    await page.getByRole('button', { name:'Deneyimi keşfet' }).click()
    await expect(page.getByRole('heading', { name:'Sübhânallâh' })).toBeVisible()
    await expect(page.locator('#bead-canvas')).toHaveAttribute('data-scene', /ready|unavailable/, { timeout:20000 })
    await page.locator('#bead-button').click()
    await expect(page.locator('#count')).toHaveText('1')
    await page.getByRole('button', { name:'Uzun metin' }).click()
    await expect(page.locator('#step-title')).toContainText('Âyetü’l-Kürsî')
    await expect(page.locator('#counter-panel')).toBeHidden()
    await expect(page.locator('#arabic')).toBeVisible()
    await page.locator('summary').click()
    await expect(page.locator('#meaning')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    expect(await page.evaluate(() => localStorage.getItem('tesbihat.activeVakit'))).toBe('studio-test-sentinel')
    await page.getByRole('button', { name:'Kısa zikir' }).click()
    await expect(page.locator('#count')).toHaveText('1')
    await page.getByRole('button', { name:/Geri/ }).click()
    await expect(page.getByRole('button', { name:'Deneyimi keşfet' })).toBeFocused()
    expect(errors).toEqual([])
  })
}

test('design studio bead drag follows pointer and counts only committed left pulls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('./tasarim-atolyesi/')
  await page.getByRole('button', { name:'Deneyimi keşfet' }).click()
  const bead = page.locator('#bead-button')
  await expect(page.locator('#bead-canvas')).toHaveAttribute('data-scene', /ready|unavailable/, { timeout:20000 })
  await bead.scrollIntoViewIfNeeded()
  const box = await bead.boundingBox()
  const x=box.x+box.width*.7, y=box.y+box.height/2
  await page.mouse.move(x,y); await page.mouse.down(); await page.mouse.move(x-16,y,{steps:3})
  await expect(bead).toHaveAttribute('data-drag-progress', /0\./)
  await expect(page.locator('#count')).toHaveText('0')
  await page.mouse.up()
  await expect(page.locator('#count')).toHaveText('0')
  await expect(bead).not.toHaveAttribute('data-drag-progress', /.+/)
  await page.mouse.move(x,y); await page.mouse.down(); await page.mouse.move(x-75,y,{steps:5})
  await expect(page.locator('#count')).toHaveText('0')
  await page.mouse.up()
  await expect(page.locator('#count')).toHaveText('1')
  await page.mouse.move(x-50,y); await page.mouse.down(); await page.mouse.move(x,y,{steps:5}); await page.mouse.up()
  await expect(page.locator('#count')).toHaveText('1')
  await bead.focus(); await page.keyboard.press('Enter')
  await expect(page.locator('#count')).toHaveText('2')
})

test.beforeEach(async ({page})=>{ await page.addInitScript(()=>{if(!localStorage.getItem('ruhi.next.preview.v1'))localStorage.setItem('ruhi.next.preview.v1',JSON.stringify({cityId:'',autoPrayer:false,vibration:false}))}) })

test('new interface has independent themes and full prayer step navigation', async ({ page }) => {
  const errors=[]
  page.on('pageerror', error=>errors.push(error.message))
  await page.setViewportSize({width:320,height:700})
  await page.addInitScript(()=>localStorage.setItem('tesbihat.activeVakit','next-isolation-sentinel'))
  await page.goto('./yeni-tasarim/')
  await expect(page.getByText(/Yeni arayüzdeki kayıtlar/)).toBeVisible()
  await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
  for (const [label,skin] of [['Koyu','dark'],['Açık','light'],['AMOLED','amoled'],['Gül Kurusu','rose'],['Koyu Gül Kurusu','rose-dark']]) {
    const theme=page.getByRole('button',{name:label,exact:true})
    await theme.click();await expect(theme).toHaveAttribute('aria-pressed','true');await expect(page.locator('.nx')).toHaveAttribute('data-skin',skin)
  }
  await page.getByRole('button',{name:'Sistem',exact:true}).click()
  await expect(page.getByRole('button',{name:'Sistem',exact:true})).toHaveAttribute('aria-pressed','true')
  await page.getByRole('button',{name:'Geri',exact:false}).first().click()
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  await expect(page.locator('.nx-paper h1')).toHaveText('İstiğfar')
  await page.locator('.nx-beads').click()
  await expect(page.locator('.nx-number b')).toHaveText('1')
  await page.getByRole('button',{name:'Adım Listesi'}).click()
  await page.getByRole('navigation',{name:'Adım Listesi'}).getByRole('button',{name:/Yâsîn/}).click()
  await expect(page.locator('.nx-paper h1')).toContainText('Yâsîn')
  await expect(page.locator('.nx-arabic')).toBeVisible()
  await expect(page.locator('.nx-beads')).toHaveCount(0)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true)
  expect(await page.evaluate(()=>localStorage.getItem('tesbihat.activeVakit'))).toBe('next-isolation-sentinel')
  expect(errors).toEqual([])
})

test('new interface supports language direction without changing main app preferences', async ({ page }) => {
  await page.addInitScript(()=>localStorage.setItem('tesbihat.lang','fr'))
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
  await page.getByRole('button',{name:'العربية',exact:true}).click()
  await expect(page.locator('html')).toHaveAttribute('dir','rtl')
  await expect(page.getByRole('button',{name:'العربية',exact:true})).toHaveAttribute('aria-pressed','true')
  expect(await page.evaluate(()=>localStorage.getItem('tesbihat.lang'))).toBe('fr')
})

test('new interface resumes isolated per-prayer progress and waits for confirmation', async ({ page }) => {
  await page.setViewportSize({width:390,height:844})
  await page.addInitScript(()=>{
    localStorage.setItem('tesbihat.activeVakit','original-sentinel')
    window.vibrationCalls=[]
    Object.defineProperty(navigator,'vibrate',{configurable:true,value:(value)=>{window.vibrationCalls.push(value);return true}})
  })
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
  await page.getByRole('switch',{name:'Titreşim'}).click()
  await page.getByRole('button',{name:/Geri/}).first().click()
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  const sizeBefore = parseFloat(await page.locator('.nx-arabic').first().evaluate(el => window.getComputedStyle(el).fontSize))
  await page.getByRole('button',{name:'Yazıyı büyüt'}).click()
  await expect.poll(async () => parseFloat(await page.locator('.nx-arabic').first().evaluate(el => window.getComputedStyle(el).fontSize))).toBeGreaterThan(sizeBefore)
  const bead=page.locator('.nx-beads')
  await bead.click()
  await expect(page.locator('.nx-number b')).toHaveText('1')
  await page.reload()
  await expect(page.locator('.nx-number b')).toHaveText('1')
  await expect.poll(async () => parseFloat(await page.locator('.nx-arabic').first().evaluate(el => window.getComputedStyle(el).fontSize))).toBeGreaterThan(sizeBefore)
  await bead.click();await bead.click()
  await expect(page.locator('.nx-paper h1')).toHaveText('İstiğfar')
  await expect(page.getByRole('button',{name:/Okudum — Devam/})).toBeVisible()
  expect(await page.evaluate(()=>window.vibrationCalls)).toEqual([50,90])
  await page.getByRole('button',{name:/Okudum — Devam/}).click()
  await expect(page.locator('.nx-paper h1')).toHaveText('Selâm Zikri')
  await page.getByRole('button',{name:/Geri/}).first().click()
  await page.getByRole('button',{name:'Öğle',exact:true}).click()
  await page.getByRole('button',{name:'Sabah',exact:true}).click()
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  await expect(page.locator('.nx-paper h1')).toHaveText('Selâm Zikri')
  expect(await page.evaluate(()=>localStorage.getItem('tesbihat.activeVakit'))).toBe('original-sentinel')
})

test('new interface stores and forgets an optional GPS location without changing prayer', async ({ browser }) => {
  const context=await browser.newContext({baseURL:'http://127.0.0.1:4188/',timezoneId:'Europe/Istanbul',geolocation:{latitude:37.9144,longitude:40.2306},permissions:['geolocation']})
  const page=await context.newPage()
  const external=[]
  await page.addInitScript(()=>{if(!localStorage.getItem('ruhi.next.preview.v1'))localStorage.setItem('ruhi.next.preview.v1',JSON.stringify({cityId:'',autoPrayer:false,vibration:false}))})
  page.on('request',request=>{if(!request.url().startsWith('http://127.0.0.1:4188/'))external.push(request.url())})
  await page.goto('./yeni-tasarim/')
  const summary=page.getByRole('region',{name:'Vakit ve konum özeti'})
  await expect(summary.getByRole('button',{name:'Vakit ve konum özeti'})).toHaveAttribute('aria-expanded','false')
  await summary.getByRole('button',{name:'Vakit ve konum özeti'}).click()
  await summary.getByRole('button',{name:'Konumumu kullan'}).click()
  await expect(summary.locator('dl div')).toHaveCount(6)
  await expect(summary.locator('dd').first()).toHaveText(/\d\d:\d\d/)
  await expect(page.getByRole('button',{name:'Sabah',exact:true})).toHaveAttribute('aria-pressed','true')
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ruhi.next.preview.v1')).gps)).toEqual({lat:37.9144,lng:40.2306})
  await page.reload()
  await summary.getByRole('button',{name:'Vakit ve konum özeti'}).click()
  await expect(summary.locator('dl div')).toHaveCount(6)
  expect(external).toEqual([])
  await summary.getByRole('button',{name:'Konumu unut'}).click()
  await expect(summary.locator('dl')).toHaveCount(0)
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ruhi.next.preview.v1')).gps)).toBeNull()
  await context.close()
})

test('new interface refuses calculation when device and location time zones differ', async ({ browser }) => {
  const context=await browser.newContext({baseURL:'http://127.0.0.1:4188/',timezoneId:'America/New_York',geolocation:{latitude:37.9144,longitude:40.2306},permissions:['geolocation']})
  const page=await context.newPage()
  await page.addInitScript(()=>{if(!localStorage.getItem('ruhi.next.preview.v1'))localStorage.setItem('ruhi.next.preview.v1',JSON.stringify({cityId:'',autoPrayer:false,vibration:false}))})
  await page.goto('./yeni-tasarim/')
  const summary=page.getByRole('region',{name:'Vakit ve konum özeti'})
  await summary.getByRole('button',{name:'Vakit ve konum özeti'}).click()
  await summary.getByRole('button',{name:'Konumumu kullan'}).click()
  await expect(summary.getByRole('alert')).toContainText('saat dilimi uyuşmuyor')
  await expect(summary.locator('dl')).toHaveCount(0)
  await context.close()
})

test('new interface has an isolated offline shell, including themes and 3D renderer', async ({ page, context }) => {
  await ready(page)
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  const mainCaches=await page.evaluate(async()=> (await caches.keys()).filter(key=>key.startsWith('tesbihat-v')))
  expect(mainCaches.length).toBeGreaterThan(0)
  await page.goto('./yeni-tasarim/')
  await page.waitForFunction(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/yeni-tasarim/sw.js'), null, {timeout:30000})
  const cachesBefore=await page.evaluate(()=>caches.keys())
  expect(cachesBefore.some(key=>key.startsWith('ruhi-next-v'))).toBe(true)
  for (const key of mainCaches) expect(cachesBefore).toContain(key)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('button',{name:'Tesbihata Başla'})).toBeVisible()
  await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
  await page.getByRole('button',{name:'Açık',exact:true}).click()
  await expect(page.locator('.nx')).toHaveAttribute('data-skin','light')
  await page.getByRole('button',{name:/Geri/}).first().click()
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  await expect(page.locator('.nx-beads canvas')).toHaveAttribute('data-scene','ready',{timeout:20000})
  await page.locator('.nx-beads').click()
  await expect(page.locator('.nx-number b')).toHaveText('1')
  await page.goto('./')
  await expect(page.getByRole('button',{name:'Tesbihata Başla'})).toBeVisible()
})

test('new interface preserves Vâkıa provision prayer and return instructions', async ({page}) => {
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Akşam',exact:true}).click()
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  await page.getByRole('button',{name:'Adım Listesi'}).click()
  await page.getByRole('navigation',{name:'Adım Listesi'}).getByRole('button',{name:/Vâkıa/}).click()
  const opener=page.locator('.nx-ayah-hot')
  await opener.scrollIntoViewIfNeeded()
  await opener.click()
  const dialog=page.getByRole('dialog',{name:'Rızık Duası'})
  await expect(dialog).toBeVisible()
  await expect(dialog.locator('.nx-endnote')).toContainText('İKİ ÂYET')
  await dialog.getByRole('button',{name:'Türkçe Anlamı'}).click()
  await expect(dialog.locator('.nx-meaning-text').first()).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(opener).toBeFocused()
  await expect(page.locator('.nx-paper h1')).toContainText('Vâkıa')
})

test('new interface preserves active reading at midnight and resets closed daily progress next day', async ({page}) => {
  await page.clock.install({time:new Date('2026-04-12T23:58:00')})
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  await page.locator('.nx-beads').click()
  await expect(page.locator('.nx-number b')).toHaveText('1')
  await page.clock.fastForward('03:00')
  await page.reload()
  await expect(page.locator('.nx-number b')).toHaveText('1')
  await page.getByRole('button',{name:/Geri/}).first().click()
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  await expect(page.locator('.nx-number b')).toHaveText('1')
  await page.getByRole('button',{name:/Geri/}).first().click()
  await page.clock.fastForward('24:00:00')
  await page.reload()
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  await expect(page.locator('.nx-number b')).toHaveText('0')
})

test('new interface stores city and opt-in online time source separately from main preferences', async ({browser}) => {
  const context=await browser.newContext({baseURL:'http://127.0.0.1:4188/',timezoneId:'Europe/Istanbul'})
  const page=await context.newPage()
  await page.addInitScript(()=>{localStorage.setItem('tesbihat.settings','original-settings');if(!localStorage.getItem('ruhi.next.preview.v1'))localStorage.setItem('ruhi.next.preview.v1',JSON.stringify({cityId:'',autoPrayer:false,vibration:false}))})
  let requests=0
  await page.route('https://api.aladhan.com/**',async route=>{requests++;await route.fulfill({json:{data:{timings:{Fajr:'05:00',Sunrise:'06:30',Dhuhr:'12:00',Asr:'15:00',Maghrib:'18:00',Isha:'19:30'},date:{hijri:{day:'1',month:{number:1},year:'1447'}}}}})})
  await page.goto('./yeni-tasarim/')
  const summary=page.getByRole('region',{name:'Vakit ve konum özeti'})
  await summary.getByRole('button',{name:'Vakit ve konum özeti'}).click()
  await summary.getByLabel('Şehir seçin').selectOption('diyarbakir')
  await expect(summary.locator('dl div')).toHaveCount(6)
  expect(requests).toBe(0)
  await summary.getByRole('switch',{name:'Çevrimiçi vakit hesabı'}).click()
  await expect.poll(()=>requests).toBeGreaterThan(0)
  await expect(summary.locator('dd').first()).toHaveText('05:00')
  await page.reload()
  await summary.getByRole('button',{name:'Vakit ve konum özeti'}).click()
  await expect(summary.getByLabel('Şehir seçin')).toHaveValue('diyarbakir')
  await expect(summary.getByRole('switch',{name:'Çevrimiçi vakit hesabı'})).toHaveAttribute('aria-checked','true')
  expect(await page.evaluate(()=>localStorage.getItem('tesbihat.settings'))).toBe('original-settings')
  await context.close()
})

test('new interface web reminders require a city and preserve per-prayer preferences', async ({browser}) => {
  const context=await browser.newContext({baseURL:'http://127.0.0.1:4188/',timezoneId:'Europe/Istanbul'})
  const page=await context.newPage()
  await page.addInitScript(()=>{
    if(!localStorage.getItem('ruhi.next.preview.v1'))localStorage.setItem('ruhi.next.preview.v1',JSON.stringify({cityId:'',autoPrayer:false,vibration:false}))
    Object.defineProperty(window,'Notification',{configurable:true,value:class {static permission='granted';static async requestPermission(){return 'granted'}}})
  })
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
  await page.getByRole('switch',{name:'Hatırlatmalar',exact:true}).click()
  await expect(page.getByRole('alert')).toContainText('şehir seçin')
  await page.getByRole('button',{name:/Geri/}).first().click()
  await page.getByRole('button',{name:'Vakit ve konum özeti'}).click()
  await page.getByLabel('Şehir seçin').selectOption('diyarbakir')
  await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
  await page.getByRole('switch',{name:'Hatırlatmalar',exact:true}).click()
  await expect(page.getByRole('switch',{name:'Hatırlatmalar',exact:true})).toHaveAttribute('aria-checked','true')
  await page.getByLabel('Sabah · Kaç dakika sonra hatırlat?').selectOption('30')
  await page.getByRole('switch',{name:'Öğle · Hatırlatmalar'}).click()
  await page.reload()
  await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
  await expect(page.getByLabel('Sabah · Kaç dakika sonra hatırlat?')).toHaveValue('30')
  await expect(page.getByRole('switch',{name:'Öğle · Hatırlatmalar'})).toHaveAttribute('aria-checked','false')
  await context.close()
})

test('automatic prayer detection follows chosen city without interrupting an active reading', async ({browser})=>{
  const context=await browser.newContext({baseURL:'http://127.0.0.1:4188/',timezoneId:'Europe/Istanbul'})
  const page=await context.newPage()
  await page.addInitScript(()=>{if(!localStorage.getItem('ruhi.next.preview.v1'))localStorage.setItem('ruhi.next.preview.v1',JSON.stringify({cityId:'',autoPrayer:false,vibration:false}))})
  await page.clock.install({time:new Date('2026-04-12T14:00:00+03:00')})
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Vakit ve konum özeti'}).click()
  await page.getByLabel('Şehir seçin').selectOption('diyarbakir')
  await page.getByRole('button',{name:'Otomatik',exact:true}).click()
  await expect(page.getByText(/Hesaba göre vakit: Öğle/)).toBeVisible()
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  await expect(page.locator('.nx-meta')).toContainText('Öğle')
  await page.clock.fastForward('07:00:00')
  await expect(page.locator('.nx-meta')).toContainText('Öğle')
  await page.getByRole('button',{name:/Geri/}).first().click()
  await page.getByRole('button',{name:'Vakit ve konum özeti'}).click()
  await expect(page.getByText(/Hesaba göre vakit: Yatsı/)).toBeVisible()
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  await expect(page.locator('.nx-meta')).toContainText('Yatsı')
  await context.close()
})

test('web reminder fires at selected delay with isolated prayer preferences', async ({browser})=>{
  const context=await browser.newContext({baseURL:'http://127.0.0.1:4188/',timezoneId:'Europe/Istanbul'})
  const page=await context.newPage()
  await page.clock.install({time:new Date('2026-04-12T04:21:00+03:00')})
  await page.addInitScript(()=>{
    localStorage.setItem('ruhi.next.preview.v1',JSON.stringify({cityId:'diyarbakir',reminders:{sabah:{enabled:true,delay:5},ogle:{enabled:false},ikindi:{enabled:false},aksam:{enabled:false},yatsi:{enabled:false}}}))
    window.reminderMessages=[]
    Object.defineProperty(window,'Notification',{configurable:true,value:class {static permission='granted';static async requestPermission(){return 'granted'};constructor(title,options){window.reminderMessages.push({title,body:options.body})}}})
    Object.defineProperty(navigator.serviceWorker,'getRegistration',{configurable:true,value:async()=>undefined})
  })
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
  await page.getByRole('switch',{name:'Hatırlatmalar',exact:true}).click()
  await page.clock.fastForward('01:01')
  await expect.poll(()=>page.evaluate(()=>window.reminderMessages.length)).toBe(1)
  expect((await page.evaluate(()=>window.reminderMessages))[0].body).toContain('Sabah')
  await context.close()
})

test('native preview configures only its own reminder planner and can cancel it', async ({browser})=>{
  const context=await browser.newContext({baseURL:'http://127.0.0.1:4188/',timezoneId:'Europe/Istanbul'})
  const page=await context.newPage()
  await page.addInitScript(()=>{
    window.nextPlannerCalls=[]
    localStorage.setItem('ruhi.next.preview.v1',JSON.stringify({cityId:'diyarbakir',remindersEnabled:true,reminders:{sabah:{enabled:true,delay:30}}}))
    window.Capacitor={isNativePlatform:()=>true,getPlatform:()=> 'android',Plugins:{
      NextReminderPlanner:{configure:async plan=>window.nextPlannerCalls.push({method:'configure',plan}),cancel:async()=>window.nextPlannerCalls.push({method:'cancel'}),status:async()=>({notificationsEnabled:true,channelEnabled:true,exactAllowed:true,batteryUnrestricted:true,nextAt:0}),openAlarmSettings:async()=>{}},
      ReminderPlanner:{configure:async()=>{throw new Error('main planner used')},cancel:async()=>{throw new Error('main planner used')}},
    }}
  })
  await page.goto('./yeni-tasarim/')
  await expect.poll(()=>page.evaluate(()=>window.nextPlannerCalls.filter(c=>c.method==='configure').length)).toBeGreaterThan(0)
  const plan=await page.evaluate(()=>window.nextPlannerCalls.find(c=>c.method==='configure').plan)
  expect(plan.latitude).toBe(37.91)
  expect(plan.delays[0]).toBe(30)
  await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
  await page.getByRole('switch',{name:'Hatırlatmalar',exact:true}).click()
  await expect.poll(()=>page.evaluate(()=>window.nextPlannerCalls.at(-1).method)).toBe('cancel')
  await context.close()
})

test('new preview retains sound preference and displays counter progress in the step list', async ({page}) => {
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
  const sound=page.getByRole('switch',{name:'Sayaç sesi',exact:true})
  await sound.click()
  await expect(sound).toHaveAttribute('aria-checked','false')
  await page.reload()
  await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
  await expect(sound).toHaveAttribute('aria-checked','false')
  await page.getByRole('button',{name:/Geri/}).first().click()
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  await page.locator('.nx-beads').click()
  await page.getByRole('button',{name:'Adım Listesi'}).click()
  const list=page.getByRole('navigation',{name:'Adım Listesi'})
  await list.getByRole('button',{name:/Selâm Zikri/}).click()
  await page.getByRole('button',{name:'Adım Listesi'}).click()
  await expect(list.getByRole('button',{name:/İstiğfar/})).toContainText('1/3')
})

test('preview resets only the current repeated dhikr, even after its target, and saves it', async ({page}) => {
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  const reset=page.getByRole('button',{name:'Sıfırla',exact:true})
  await expect(reset).toBeDisabled()
  await page.locator('.nx-beads').click()
  await expect(reset).toBeEnabled()
  await page.getByRole('button',{name:'Sonraki adıma geç',exact:false}).click()
  await expect(reset).toHaveCount(0)
  await page.getByRole('button',{name:'Adım Listesi'}).click()
  await page.getByRole('navigation',{name:'Adım Listesi'}).getByRole('button',{name:/Sübhânallâh/}).click()
  await page.locator('.nx-beads').click()
  await reset.click()
  await expect(page.locator('.nx-number b')).toHaveText('0')
  await page.reload()
  await expect(page.locator('.nx-number b')).toHaveText('0')
  await page.getByRole('button',{name:'Adım Listesi'}).click()
  const list=page.getByRole('navigation',{name:'Adım Listesi'})
  await expect(list.getByRole('button',{name:/İstiğfar/})).toContainText('1/3')
  await list.getByRole('button',{name:/İstiğfar/}).click()
  await page.locator('.nx-beads').click();await page.locator('.nx-beads').click()
  await expect(page.getByRole('button',{name:/Okudum — Devam/})).toBeVisible()
  await reset.click()
  await expect(page.locator('.nx-number b')).toHaveText('0')
  await expect(page.getByRole('button',{name:/Okudum — Devam/})).toHaveCount(0)
})

test('all preview themes use readable selected controls on mobile', async ({page}) => {
  await page.setViewportSize({width:320,height:700})
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
  const contrast = await page.evaluate(() => {
    const channel = n => { n/=255;return n<=0.04045?n/12.92:((n+0.055)/1.055)**2.4 }
    const lum = color => { const rgb=color.match(/\d+/g).map(Number);return .2126*channel(rgb[0])+.7152*channel(rgb[1])+.0722*channel(rgb[2]) }
    window.testContrast = el => { const css=window.getComputedStyle(el), a=lum(css.color),b=lum(css.backgroundColor);return (Math.max(a,b)+.05)/(Math.min(a,b)+.05) }
    return true
  })
  expect(contrast).toBe(true)
  for (const label of ['Koyu','Açık','AMOLED','Gül Kurusu','Koyu Gül Kurusu']) {
    const button=page.getByRole('button',{name:label,exact:true})
    await button.click()
    expect(await button.evaluate(el=>window.testContrast(el))).toBeGreaterThanOrEqual(4.5)
    const lang=page.getByRole('button',{name:'Türkçe',exact:true})
    expect(await lang.evaluate(el=>window.testContrast(el))).toBeGreaterThanOrEqual(4.5)
    const sound=page.getByRole('switch',{name:'Sayaç sesi',exact:true})
    expect(await sound.evaluate(el=>window.testContrast(el))).toBeGreaterThanOrEqual(4.5)
  }
  await page.getByRole('button',{name:/Geri/}).first().click()
  const selectedPrayer=page.getByRole('button',{name:'Sabah',exact:true})
  expect(await selectedPrayer.evaluate(el=>window.testContrast(el))).toBeGreaterThanOrEqual(4.5)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true)
})

test('preview bead control suppresses Android tap highlight and remains keyboard accessible', async ({browser}) => {
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  const page=await context.newPage()
  await page.addInitScript(()=>{if(!localStorage.getItem('ruhi.next.preview.v1'))localStorage.setItem('ruhi.next.preview.v1',JSON.stringify({cityId:'',autoPrayer:false,vibration:false}))})
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  const bead=page.locator('.nx-beads')
  await expect(bead).toBeVisible()
  expect(await bead.evaluate(el=>window.getComputedStyle(el).getPropertyValue('-webkit-tap-highlight-color'))).toBe('rgba(0, 0, 0, 0)')
  await bead.tap()
  await expect(page.locator('.nx-number b')).toHaveText('1')
  await bead.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.nx-number b')).toHaveText('2')
  await context.close()
})

test('preview beads render intermediate motion and follow a drag without changing the count early', async ({page}) => {
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  const bead=page.locator('.nx-beads'), canvas=bead.locator('canvas')
  await expect(canvas).toHaveAttribute('data-scene','ready',{timeout:20000})
  await bead.click()
  await expect.poll(async()=>Number(await canvas.getAttribute('data-motion-phase'))).toBeGreaterThan(0)
  const mid=Number(await canvas.getAttribute('data-motion-phase'))
  expect(mid).toBeLessThan(1)
  await expect.poll(async()=>Number(await canvas.getAttribute('data-motion-phase'))).toBe(1)
  const box=await bead.boundingBox()
  await page.mouse.move(box.x+box.width*.65,box.y+box.height*.5)
  await page.mouse.down()
  await page.mouse.move(box.x+box.width*.48,box.y+box.height*.5,{steps:4})
  await expect.poll(async()=>Number(await canvas.getAttribute('data-motion-phase'))).toBeGreaterThan(1.1)
  await expect(page.locator('.nx-number b')).toHaveText('1')
  await page.mouse.up()
  await expect(page.locator('.nx-number b')).toHaveText('2')
  await expect.poll(async()=>Number(await canvas.getAttribute('data-motion-phase'))).toBe(2)
})

test('preview keeps counting and navigation visible while long readings scroll', async ({page}) => {
  await page.setViewportSize({width:360,height:640})
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  const dock=page.locator('.nx-read-dock'), scroller=page.locator('.nx-read-scroll')
  const fits=async locator => locator.evaluate(el=>{const r=el.getBoundingClientRect();return r.top>=0 && r.bottom<=window.innerHeight})
  expect(await fits(dock)).toBe(true)
  await page.locator('.nx-beads').click()
  await expect(page.locator('.nx-number b')).toHaveText('1')
  await page.getByRole('button',{name:'Adım Listesi'}).click()
  await page.getByRole('navigation',{name:'Adım Listesi'}).getByRole('button',{name:/Yâsîn/}).click()
  const size=await scroller.evaluate(el=>({height:el.clientHeight,content:el.scrollHeight}))
  expect(size.content).toBeGreaterThan(size.height)
  expect(await fits(dock)).toBe(true)
  await scroller.evaluate(el=>el.scrollTop=el.scrollHeight)
  await expect.poll(()=>scroller.evaluate(el=>el.scrollTop)).toBeGreaterThan(0)
  expect(await fits(dock)).toBe(true)
  await page.getByRole('button',{name:/Sonraki adıma geç/}).click()
  await expect.poll(()=>scroller.evaluate(el=>el.scrollTop)).toBe(0)
  expect(await fits(dock)).toBe(true)
})

test('preview retains chosen location when GPS fails and schedules online times', async ({browser})=>{
  const context=await browser.newContext({baseURL:'http://127.0.0.1:4188/',timezoneId:'Europe/Istanbul'})
  const page=await context.newPage()
  await page.addInitScript(()=>{
    localStorage.setItem('ruhi.next.preview.v1',JSON.stringify({cityId:'diyarbakir',onlineTimes:true,remindersEnabled:true}))
    Object.defineProperty(navigator,'geolocation',{configurable:true,value:{getCurrentPosition:(_,fail)=>fail({code:1})}})
    window.nextPlannerCalls=[]
    window.Capacitor={isNativePlatform:()=>true,getPlatform:()=> 'android',Plugins:{NextReminderPlanner:{configure:async plan=>window.nextPlannerCalls.push(plan),cancel:async()=>{},status:async()=>({}),openAlarmSettings:async()=>{}}}}
  })
  await page.route('https://api.aladhan.com/**',route=>route.fulfill({json:{data:{timings:{Fajr:'05:00',Sunrise:'06:30',Dhuhr:'12:00',Asr:'15:00',Maghrib:'18:00',Isha:'19:30'}}}}))
  await page.goto('./yeni-tasarim/')
  await expect.poll(()=>page.evaluate(()=>window.nextPlannerCalls.some(p=>p.minutes[0]===300))).toBe(true)
  await page.getByRole('button',{name:'Vakit ve konum özeti'}).click()
  await page.getByRole('button',{name:'Konumu güncelle'}).click()
  await expect(page.getByRole('alert')).toContainText('Konum alınamadı')
  await expect(page.getByLabel('Şehir seçin')).toHaveValue('diyarbakir')
  await expect(page.locator('.nx-times dd').first()).toHaveText('05:00')
  await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
  await expect(page.locator('.nx-reminders')).toContainText('Hatırlatma hesabı')
  await context.close()
})

test('preview reading swipe, scroll cue and extra prayer text size controls work', async ({page})=>{
  await page.setViewportSize({width:360,height:640})
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Akşam',exact:true}).click()
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  const scroll=page.locator('.nx-read-scroll')
  await scroll.dispatchEvent('touchstart',{touches:[{identifier:0,clientX:280,clientY:250}]})
  await scroll.dispatchEvent('touchend',{changedTouches:[{identifier:0,clientX:130,clientY:252}]})
  await expect(page.locator('.nx-paper h1')).toHaveText('Selâm Zikri')
  await page.getByRole('button',{name:'Adım Listesi'}).click()
  await page.getByRole('navigation',{name:'Adım Listesi'}).getByRole('button',{name:/Vâkıa/}).click()
  await expect(page.locator('.nx-scroll-cue')).toBeVisible()
  await page.locator('.nx-scroll-cue').click()
  await expect.poll(()=>scroll.evaluate(el=>el.scrollTop)).toBeGreaterThan(0)
  const opener=page.locator('.nx-ayah-hot');await opener.scrollIntoViewIfNeeded();await opener.click()
  const dialog=page.getByRole('dialog',{name:'Rızık Duası'})
  const ar=dialog.locator('.nx-arabic').first()
  const before=await ar.evaluate(el=>parseFloat(window.getComputedStyle(el).fontSize))
  await dialog.getByRole('button',{name:'Yazıyı büyüt'}).click()
  expect(await ar.evaluate(el=>parseFloat(window.getComputedStyle(el).fontSize))).toBeGreaterThan(before)
})

test('preview setup guide offers language permissions and themes without repeated splash', async ({page})=>{
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'İlk kullanım rehberi'}).click()
  const dialog=page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('button',{name:'Türkçe',exact:true})).toBeVisible()
  await dialog.getByRole('button',{name:'Devam et',exact:true}).click()
  await expect(dialog.getByRole('button',{name:'Konumumu kullan'})).toBeVisible()
  await dialog.getByRole('button',{name:'Devam et',exact:true}).click()
  await dialog.getByRole('button',{name:'Gül Kurusu',exact:true}).click()
  await expect(page.locator('.nx')).toHaveAttribute('data-skin','rose')
  await dialog.getByRole('button',{name:'Başla',exact:true}).click()
  await expect(dialog).toHaveCount(0)
})

test('preview step list returns focus on Escape', async ({page})=>{
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  const button=page.getByRole('button',{name:'Adım Listesi'})
  await button.click()
  await expect(page.getByRole('navigation',{name:'Adım Listesi'})).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('navigation',{name:'Adım Listesi'})).toHaveCount(0)
  await expect(button).toBeFocused()
})

test('native preview keeps reminders enabled if Android cancellation fails', async ({browser})=>{
  const context=await browser.newContext({baseURL:'http://127.0.0.1:4188/',timezoneId:'Europe/Istanbul'})
  const page=await context.newPage()
  await page.addInitScript(()=>{
    localStorage.setItem('ruhi.next.preview.v1',JSON.stringify({cityId:'diyarbakir',remindersEnabled:true}))
    window.Capacitor={isNativePlatform:()=>true,getPlatform:()=> 'android',Plugins:{NextReminderPlanner:{configure:async()=>{},cancel:async()=>{throw new Error('cancel failed')},status:async()=>({}),openAlarmSettings:async()=>{}}}}
  })
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Ayarlar',exact:true}).click()
  const toggle=page.getByRole('switch',{name:'Hatırlatmalar',exact:true})
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-checked','true')
  await expect(page.getByRole('alert')).toContainText('planlanamadı')
  await context.close()
})


test('fresh installation opens optional setup once and preserves its completion', async ({browser})=>{
  const context=await browser.newContext({baseURL:'http://127.0.0.1:4188/',timezoneId:'Europe/Istanbul'})
  const page=await context.newPage()
  await page.goto('./yeni-tasarim/')
  const dialog=page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await page.reload()
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button',{name:'Kapat'}).click()
  await expect(dialog).toHaveCount(0)
  await page.reload()
  await expect(dialog).toHaveCount(0)
  const state=await page.evaluate(()=>JSON.parse(localStorage.getItem('ruhi.next.preview.v1')))
  expect(state.cityId).toBe('diyarbakir');expect(state.autoPrayer).toBe(true);expect(state.vibration).toBe(true)
  await context.close()
})

test('preview step dialog traps focus and restores it on close or selection', async ({page})=>{
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  const open=page.getByRole('button',{name:'Adım Listesi'})
  await open.click()
  const dialog=page.getByRole('dialog',{name:'Adım Listesi'})
  const close=dialog.getByRole('button',{name:'Kapat'})
  await expect(close).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(dialog.locator('nav button').last()).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(close).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(open).toBeFocused()
  await open.click()
  await dialog.getByRole('button',{name:/Selâm Zikri/}).click()
  await expect(dialog).toHaveCount(0)
  await expect(open).toBeFocused()
})

test('preview progress ring reflects the actual count and reset', async ({page})=>{
  await page.goto('./yeni-tasarim/')
  await page.getByRole('button',{name:'Tesbihata Başla'}).click()
  const arc=page.locator('.nx-count-value')
  await expect(arc).toHaveAttribute('stroke-dashoffset','1')
  await page.locator('.nx-beads').click()
  await expect(arc).toHaveAttribute('stroke-dashoffset',String(1-1/3))
  await page.getByRole('button',{name:'Sıfırla'}).click()
  await expect(arc).toHaveAttribute('stroke-dashoffset','1')
})
