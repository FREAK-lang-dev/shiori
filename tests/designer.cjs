const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const { execFileSync, spawn } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { once } = require('node:events')

async function test(browser, dir) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 } })
  await page.route('https://example.invalid/**', (route) => route.abort())
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.setDefaultTimeout(4500)
  const base = process.argv[2] || 'http://127.0.0.1:8091'
  await page.goto(base)
  await page.getByText('Open site designer →').click()
  await page.waitForURL(base + '/designer')
  const block = (kind) => page.locator('#canvas [data-kind="' + kind + '"]').first()
  const palette = (kind) => page.locator('#palette').getByRole('button', { name: kind, exact: true })
  const order = () =>
    page.locator('#canvas .block').evaluateAll((nodes) => nodes.map((el) => el.dataset.kind))
  await palette('Badge').dragTo(block('Hero'), { targetPosition: { x: 80, y: 16 } })
  assert.deepEqual((await order()).slice(0, 3), ['Menu', 'Badge', 'Hero'])
  await block('Badge').dragTo(block('Heading'), { targetPosition: { x: 40, y: 8 } })
  assert.deepEqual((await order()).slice(0, 4), ['Menu', 'Hero', 'Badge', 'Heading'])
  await page.click('#undo')
  assert.equal((await order())[1], 'Badge')
  await page.click('#redo')
  assert.equal((await order())[2], 'Badge')
  await page.click('#showLayers')
  const rows = page.locator('#layers button')
  await rows.nth(2).dragTo(rows.first(), { targetPosition: { x: 10, y: 2 } })
  assert.equal((await order())[0], 'Badge')
  await page.click('#undo')
  await rows.nth(2).click()
  await page.click('#showBlocks')
  await page.click('#clone')
  await page.click('#up')
  await page.click('#down')
  await page.click('#remove')
  assert.equal((await order()).length, 8)
  await block('Badge').click()
  const title = 'A "word" & <script> {2 + 2} \\ 🌸'
  await page.getByLabel('Text', { exact: true }).fill(title)
  await page.selectOption('#fields select', 'Ink')
  await page.click('#live summary')
  await page.waitForFunction(() => document.querySelector('#source').textContent.length > 0)
  assert.match(await page.textContent('#source'), /site_badge/)
  assert.equal(await block('Badge').innerText(), title)
  await page.reload()
  assert.equal(await block('Badge').innerText(), title)
  await page.click('#mobile')
  // A half-width card briefly narrows before the container query stacks it.
  await page.waitForFunction(
    () => document.querySelector('#canvas').getBoundingClientRect().width === 375,
  )
  assert.equal((await block('Card').boundingBox()).width, 375)
  await page.click('#fit')
  await page.click('#preview')
  const frame = page.frameLocator('#viewer iframe')
  await frame.getByRole('link', { name: 'About' }).click()
  await frame.getByText('Small team. Big ideas.').waitFor()
  await page.keyboard.press('Escape')

  page.once('dialog', (d) => d.accept('Extras'))
  await page.click('#addPage')
  assert.equal(await page.textContent('#path'), '/extras')
  for (const name of await page
    .locator('#palette button:not([data-family=Kamishibai])')
    .evaluateAll((nodes) => nodes.map((el) => el.lastChild.textContent))) {
    await palette(name).click()
  }
  assert.equal((await order()).length, 124)
  await block('Image').click()
  await page.getByLabel('Image URL (HTTPS)').fill('https://example.invalid/art.png')
  await block('Button').click()
  await page.getByLabel('Link ·').fill('javascript:alert(1)')
  assert.equal(await block('Button').locator('a').getAttribute('href'), '#')
  const saved = page.waitForEvent('download')
  await page.click('#save')
  const file = path.join(dir, 'project.json')
  await (await saved).saveAs(file)
  page.once('dialog', (d) => d.accept())
  await page.click('#blank')
  assert.equal((await order()).length, 0)
  page.once('dialog', (d) => d.accept())
  await page.setInputFiles('#file', file)
  await block('Badge').waitFor()
  const invalid = JSON.parse(fs.readFileSync(file, 'utf8'))
  invalid.pages[1].path = '/bad"route'
  const rejected = page.waitForEvent('dialog')
  const load = page.setInputFiles('#file', {
    name: 'bad.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(invalid)),
  })
  const warning = await rejected
  assert.match(warning.message(), /Cannot import/)
  await warning.accept()
  await load
  assert.equal(await block('Badge').innerText(), title)
  const previews = await page.evaluate(() => site.pages.map(renderPage))
  await page.click('#export')
  const download = page.waitForEvent('download')
  await page.click('#download')
  const project = path.join(dir, 'export')
  fs.mkdirSync(project)
  const source = path.join(project, 'main.fk')
  await (await download).saveAs(source)
  const exported = fs.readFileSync(source, 'utf8')
  assert.equal(exported, await page.inputValue('#code'))
  assert.equal(exported.match(/data:image\/png;base64,/g)?.length, 1)
  await page.keyboard.press('Escape')
  for (const width of [1440, 980, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 800 })
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
  }
  assert.deepEqual(errors, [])
  execFileSync('freak', ['build', 'main.fk', '--c', '--O0'], { cwd: project, stdio: 'inherit' })
  const server = spawn('./main', [], { cwd: project })
  try {
    const origin = 'http://127.0.0.1:8128'
    // Give the new binary time to bind on slower runners.
    for (let i = 0; i < 50; i++) {
      if (server.exitCode !== null) throw Error('Export stopped. Check port 8128.')
      try {
        await page.request.get(origin, { timeout: 500 })
        break
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 50))
      }
    }
    const result = await page.goto(origin)
    assert.equal(result.status(), 200)
    assert.equal(await result.text(), previews[0])
    assert.equal(await (await page.request.get(origin + '/extras')).text(), previews[2])
    assert.match(result.headers()['content-type'], /^text\/html/)
    assert.equal(await page.locator('.pill').innerText(), title)
    assert.equal(await page.locator('script').count(), 0)
    assert.equal(await page.locator('link[rel=icon]').count(), 0)
    await page.getByRole('link', { name: 'About' }).click()
    await page.getByText('Small team. Big ideas.').waitFor()
    await page.getByRole('link', { name: 'Extras' }).click()
    await page.waitForURL(origin + '/extras')
    assert.equal(await page.locator('.block').count(), 124)
    const icon = await page.locator('link[rel=icon]').getAttribute('href')
    assert.match(icon, /^data:image\/png;base64,/)
    assert.equal(await page.locator('.fkx-sitebar img').getAttribute('src'), icon)
    assert.equal(await page.locator('.fkx-sitemap img').getAttribute('src'), icon)
    assert.equal(await page.locator('.mx').count(), 16)
    assert.equal(
      await page
        .locator('.mx-orbit i')
        .first()
        .evaluate((el) => getComputedStyle(el).animationName),
      'mx-spin',
    )
    await page.locator('.mx-heart input').press('Space')
    assert.ok(await page.locator('.mx-heart input').isChecked())
    await page.locator('.mx-envelope summary').press('Enter')
    await page.locator('.mx-envelope[open]').waitFor()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.equal(
      await page
        .locator('.mx-orbit i')
        .first()
        .evaluate((el) => getComputedStyle(el).animationName),
      'none',
    )
    assert.equal(await page.getByRole('link', { name: 'Explore' }).getAttribute('href'), '#')
    assert.equal((await page.goto(origin + '/missing')).status(), 404)
  } finally {
    if (server.exitCode === null) {
      const exited = once(server, 'exit')
      server.kill()
      await exited
    }
  }
  console.log('PASS: drag, reorder, undo, local save, import, preview and compiled three-page export')
}

async function touchTest(browser) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const base = process.argv[2] || 'http://127.0.0.1:8091'
  await page.goto(base + '/designer')
  const session = await page.context().newCDPSession(page)
  const palette = await page
    .locator('#palette')
    .getByRole('button', { name: 'Navbar', exact: true })
    .boundingBox()
  const target = await page.locator('[data-kind=Hero]').boundingBox()
  const send = (type, x, y) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    })
  await send('touchStart', palette.x + 10, palette.y + 10)
  await page.waitForSelector('#palette .moving')
  await send('touchMove', target.x + 30, target.y + 10)
  await send('touchEnd')
  assert.equal(await page.locator('#canvas .block').nth(1).getAttribute('data-kind'), 'Navbar')
  console.log('PASS: emulated touch drag')
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM })
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shiori-site-'))
  try {
    await test(browser, dir)
    await touchTest(browser)
    await require('./collections.cjs')(browser, process.argv[2] || 'http://127.0.0.1:8091')
    await require('./freak.cjs')(browser, process.argv[2] || 'http://127.0.0.1:8091')
    await require('./studio.cjs')(browser, process.argv[2] || 'http://127.0.0.1:8091', dir)
    await require('./blueprint.cjs')(browser, process.argv[2] || 'http://127.0.0.1:8091', dir)
  } finally {
    await browser.close()
    fs.rmSync(dir, { recursive: true })
  }
}
main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
