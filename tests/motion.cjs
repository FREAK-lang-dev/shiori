const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const base = process.argv[2] || 'http://127.0.0.1:8091'
const api = 'https://freaklang.dev/api/academy/compile'

async function test(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 980 } })
  const errors = []
  const posts = []
  await context.route(api, (route) => {
    posts.push(route.request().postData())
    return route.fulfill({
      contentType: 'application/wasm',
      body: Buffer.from([0, 97, 115, 109, 1, 0, 0, 0]),
    })
  })
  const page = await context.newPage()
  page.on('pageerror', (err) => errors.push(err.message))
  page.setDefaultTimeout(5000)
  await page.goto(base + '/designer')
  const field = (name) => page.getByLabel(name, { exact: true })
  const palette = (name) => page.locator('#palette').getByRole('button', { name, exact: true })
  const count = () => page.locator('#palette button:visible').count()
  const entering = page.locator('#canvas [data-kind=Hero]')
  const anim = (locator) => locator.evaluate((el) => getComputedStyle(el).animationName)
  await page.selectOption('#families', 'Motion')
  assert.equal(await count(), 16)
  await page.click('#sequence')
  const tiles = page.locator('#canvas .Third')
  assert.deepEqual(
    await tiles.evaluateAll((nodes) => nodes.map((n) => getComputedStyle(n).animationDelay)),
    ['0.2s', '0.3s', '0.4s', '0.5s', '0.6s', '0.7s'],
  )
  await page.click('#undo')
  assert.equal(await tiles.count(), 0)
  await page.fill('#find', 'raDaR')
  assert.equal(await count(), 1)
  await page.fill('#find', '')
  for (const effect of ['Fade', 'Rise', 'Drift', 'Scale', 'Wipe', 'Swing', 'Fold', 'Spring']) {
    await field('Entrance').selectOption(effect)
    assert.equal(await anim(entering), 'in-' + effect)
  }
  await field('Easing').selectOption('Bounce')
  await field('Time').fill('1050')
  await field('Delay').fill('100')
  await field('Hover · try in Preview').selectOption('Tilt')
  await page.click('#replay')
  assert.deepEqual(
    await entering.evaluate((el) => {
      const css = getComputedStyle(el)
      return [css.animationDuration, css.animationDelay, el.dataset.hover]
    }),
    ['1.05s', '0.1s', 'Tilt'],
  )
  await page.click('#undo')
  assert.equal(await entering.getAttribute('data-hover'), null)
  await page.click('#redo')
  await page.reload()
  assert.equal(await entering.getAttribute('data-hover'), 'Tilt')
  await entering.click()
  for (const name of ['Orbit', 'Heart', 'Eclipse', 'Flip', 'Envelope', 'Expand', 'Shine'])
    await palette(name).click()
  const value = 'A "<tag>" & {2+2} 🌸'
  await field('Text').fill(value)
  await page.click('#preview')
  const frame = page.frameLocator('#viewer iframe')
  await frame.locator('.mx-orbit').waitFor()
  assert.equal(await anim(frame.locator('.mx-orbit i').first()), 'mx-spin')
  assert.equal(await frame.locator('.mx-shine').textContent(), value)
  assert.equal(await frame.locator('script').count(), 0)
  for (const kind of ['heart', 'eclipse']) {
    const box = frame.locator('.mx-' + kind + ' input')
    await box.press('Space')
    assert.ok(await box.isChecked())
  }
  for (const kind of ['flip', 'envelope', 'expand']) {
    const panel = frame.locator('.mx-' + kind)
    await panel.locator('summary').press('Enter')
    await panel.locator(':scope > span').waitFor({ state: 'visible' })
  }
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.waitForFunction(() => document.querySelector('#replay').disabled)
  assert.equal(await anim(frame.locator('.mx-orbit i').first()), 'none')
  assert.equal(await anim(frame.locator('.bloom')), 'none')
  await frame.locator('.mx-eclipse input').press('Space')
  assert.equal(await frame.locator('.mx-eclipse input').isChecked(), false)
  await page.keyboard.press('Escape')
  const preview = await page.locator('#viewer iframe').getAttribute('srcdoc')
  await page.click('#export')
  const server = await page.inputValue('#code')
  assert.match(server, /task site_heart/)
  await page.click('#wasm')
  const script = await page.inputValue('#code')
  assert.equal(script.slice(0, 4), 'say ')
  assert.equal(JSON.parse(script.slice(4).replace(/\\([{}])/g, '$1')), preview)
  assert.doesNotMatch(script, /Small team. Big ideas./)
  assert.equal(posts.length, 0)
  const download = page.waitForEvent('download')
  await page.click('#build')
  await download
  assert.deepEqual(posts, ['-- Shiori=\r\n' + script + '\r\n'])
  await page.click('#server')
  assert.equal(await page.inputValue('#code'), server)
  await page.keyboard.press('Escape')

  const project = await page.evaluate(() => JSON.parse(localStorage.getItem(key)))
  const importProject = async (data, warning) => {
    const dialog = page.waitForEvent('dialog')
    const load = page.setInputFiles('#file', {
      name: 'project.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    })
    const d = await dialog
    assert.match(d.message(), warning)
    await d.accept()
    await load
  }
  const b = project.pages[0].blocks[0]
  for (const [name, bad] of Object.entries({
    enter: 'Fade" onload="bad',
    hover: 'Roll',
    duration: 0,
    delay: '0',
    curve: '__proto__',
  })) {
    const original = b[name]
    b[name] = bad
    await importProject(project, /Cannot import/)
    b[name] = original
  }
  for (const prop of ['enter', 'hover', 'duration', 'delay', 'curve']) delete b[prop]
  await importProject(project, /Replace/)
  assert.equal(await field('Entrance').inputValue(), 'None')
  const huge = { ...b, kind: 'Text', title: '🌸'.repeat(700) }
  project.pages[0].blocks = Array(30).fill(huge)
  await importProject(project, /Replace/)
  await page.click('#export')
  await page.click('#wasm')
  assert.ok(await page.isDisabled('#build'))
  assert.match(await page.textContent('#size'), /Over 64 KiB/)
  assert.equal(posts.length, 1)
  // A missing component sheet must not silently produce a broken export.
  await context.route('**/motion.css', (route) => route.abort())
  await page.reload()
  await page.selectOption('#families', 'Motion')
  await palette('Orbit').click()
  assert.ok(await page.isDisabled('#export'))
  assert.ok(await page.isDisabled('#preview'))
  assert.ok(await page.isVisible('#missing'))
  assert.ok(await page.isEnabled('#save'))
  await page.click('#undo')
  assert.ok(await page.isEnabled('#export'))
  assert.deepEqual(errors, [])
  console.log(
    'PASS: entrances, timing, undo, keyboard, reduced motion, import validation, opt-in WASM form and byte limit',
  )
}

chromium
  .launch({ executablePath: process.env.CHROMIUM })
  .then(async (browser) => {
    try {
      await test(browser)
    } finally {
      await browser.close()
    }
  })
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
