const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const path = require('node:path')

async function markup(scope) {
  return scope.locator('.sx').evaluateAll((nodes) =>
    nodes
      .map((node) => {
        const copy = node.cloneNode(true)
        for (const el of [copy, ...copy.querySelectorAll('*')]) el.removeAttribute('data-ks')
        return copy.outerHTML
      })
      .sort(),
  )
}

module.exports = async function testStudio(browser, base, dir) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const escape = () => page.keyboard.press('Escape')
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('shiori.designer.v1')))
  const upload = (el, data) =>
    page.setInputFiles(el, {
      name: 'test.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    })
  let requests = 0
  await page.route('https://hangar.freaklang.dev/**', (route) => {
    assert.equal(route.request().url(), 'https://hangar.freaklang.dev/api/v1/units?per_page=100')
    assert.ok(!route.request().headers().referer)
    requests++
    if (requests === 1) return route.abort()
    return route.fulfill({
      json: {
        units: [
          { name: 'demo', latest_version: '1.2.3', description: '<img src=x onerror=alert(1)>' },
          { name: 'bad\n[other]', latest_version: '1.0.0' },
          { name: 'injected', latest_version: '1.2.3"\n[other]' },
        ],
      },
    })
  })
  await page.goto(base)
  const gallery = await markup(page)
  assert.equal(gallery.length, 24)
  assert.equal(await page.locator('.mast .designer-link').getAttribute('href'), '/designer')
  await page.getByRole('button', { name: 'View Festival code', exact: true }).click()
  await page.locator('.example:popover-open a[href^="/designer?"]').click()
  await page.waitForURL(base + '/designer?block=Festival')
  assert.equal(
    await page
      .locator('#palette button:focus')
      .innerText()
      .then((s) => s.split('\n').pop()),
    'Festival',
  )
  assert.equal(await page.locator('#canvas .sx').count(), 0)
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('#canvas .sx-festival').count(), 1)
  await page.click('#undo')
  await page.keyboard.press('Control+k')
  await page.fill('#query', 'Runbook')
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('#canvas :focus').getAttribute('data-kind'), 'Runbook')
  await page.keyboard.press('Alt+ArrowUp')
  assert.equal((await state()).pages[0].blocks[1].kind, 'Runbook')
  await page.keyboard.press('Delete')
  await page.keyboard.press('ArrowDown')
  assert.equal(await page.locator('#canvas :focus').getAttribute('data-kind'), 'Heading')
  await page.keyboard.press('Enter')
  assert.ok(await page.locator('#fields textarea:focus').count())
  await page.click('#copyTo')
  assert.equal(await page.textContent('#path'), '/about')
  assert.equal((await state()).pages[1].blocks.at(-1).kind, 'Heading')
  await page.click('#undo')
  for (const name of ['Apricot', 'Lagoon', 'Iris', 'Paper', 'Sakura']) {
    await page.getByRole('button', { name: 'Apply ' + name + ' colors' }).click()
    await page.click('#checks')
    assert.equal(await page.locator('#issues button').count(), 0)
    await escape()
  }
  await page.click('#settings')
  await page.click('#duplicatePage')
  assert.equal(await page.textContent('#path'), '/home-copy')
  await page.click('#undo')
  await page.click('#settings')
  await page.fill('#description', '"><script>bad</script>')
  await page.fill('#seo', 'Custom title')
  await page.fill('#locale', 'fr-CA')
  await page.click('#metadata .primary')
  await page.click('#tablet')
  await page.click('#preview')
  const frame = page.frameLocator('#viewer iframe')
  await frame.locator('body').waitFor()
  assert.equal(await frame.locator('html').getAttribute('lang'), 'fr-CA')
  assert.equal(await frame.locator('title').textContent(), 'Custom title')
  assert.equal(await frame.locator('script').count(), 0)
  assert.equal(
    await frame.locator('meta[name=description]').getAttribute('content'),
    '"><script>bad</script>',
  )
  assert.equal((await page.locator('#viewer iframe').boundingBox()).width, 768)
  await escape()
  await page.click('#fit')
  // Repeated layouts keep their anchor links independent when copied as packs.
  page.once('dialog', (d) => d.accept())
  await page.click('#blank')
  await page.getByRole('button', { name: 'Portfolio', exact: true }).click()
  await page.click('#sequence')
  await page.click('#sections')
  await page.fill('#sectionName', 'Portfolio row')
  await page.selectOption('#lastBlock', '7')
  await page.click('#saveSection')
  const saved = page.waitForEvent('download')
  await page.click('#exportPack')
  const data = JSON.parse(require('node:fs').readFileSync(await (await saved).path()))
  await upload('#packFile', data)
  await page.waitForFunction(() => document.querySelectorAll('#savedSections .entry').length === 2)
  const bad = structuredClone(data)
  bad.sections[0].blocks[0].kind = 'constructor'
  await upload('#packFile', bad)
  await page.locator('#packStatus:text("Cannot load")').waitFor()
  assert.equal(await page.locator('#savedSections .entry').count(), 2)
  await page.locator('#savedSections button').first().click()
  const items = (await state()).pages[0].blocks
  assert.equal(items.length, 16)
  assert.deepEqual(
    items.filter((b) => b.kind === 'Archive').map((b) => b.url),
    ['#filmstrip-2', '#filmstrip'],
  )
  await page.click('#undo')
  assert.equal((await state()).pages[0].blocks.length, 8)
  await page.click('#checks')
  await page.locator('#issues button').first().click()
  assert.ok(await page.locator('#canvas :focus').count())
  await page.click('#packages')
  assert.equal(requests, 0)
  await page.click('#browse')
  await page.locator('#registryStatus:text("unavailable")').waitFor()
  await page.click('#browse')
  await page.locator('#units .entry').waitFor()
  assert.equal(await page.locator('#units .entry').count(), 1)
  assert.equal(await page.locator('#units img').count(), 0)
  await page.click('#units button')
  assert.match(await page.textContent('#manifest'), /demo = "=1.2.3"/)
  await page.click('#pins button')
  await page.click('#units button:last-child')
  assert.equal(await page.locator('#canvas .fkx-unit img').count(), 0)
  await page.click('#packages')
  await page.click('#smart404')
  await escape()
  await page.reload()
  const imported = await state()
  assert.equal(imported.dependencies[0].suggestions, true)
  imported.dependencies[0].version = '1.2.3"\n[other]'
  page.once('dialog', async (d) => {
    assert.match(d.message(), /Cannot import/)
    await d.accept()
  })
  await upload('#file', imported)
  await page.click('#export')
  assert.doesNotMatch(await page.inputValue('#code'), /use kotoba/)
  const zip = page.waitForEvent('download')
  await page.click('#bundle')
  const archive = path.join(dir, 'shiori-site.zip')
  await (await zip).saveAs(archive)
  execFileSync('python3', [
    '-c',
    [
      'import sys, zipfile, json',
      'z = zipfile.ZipFile(sys.argv[1])',
      'assert not z.testzip()',
      'assert z.namelist() == ["hangar.toml","src/main.fk","shiori.json","README.md"]',
      `assert z.read("hangar.toml").splitlines()[-1] == b'kotoba = "=0.1.0"'`,
      'assert b"kotoba_did_you_mean(" in z.read("src/main.fk")',
      'assert json.loads(z.read("shiori.json"))["dependencies"][0]["suggestions"]',
    ].join('\n'),
    archive,
  ])
  await escape()
  const previews = []
  for (const name of ['Events', 'Workflow', 'Audio']) {
    page.once('dialog', (d) => d.accept())
    await page.click('#blank')
    await page.getByRole('button', { name, exact: true }).click()
    await page.click('#sequence')
    await page.click('#mobile')
    await page.click('#preview')
    await frame.locator('.sx').first().waitFor()
    previews.push(...(await markup(frame)))
    assert.ok(await frame.locator('body').evaluate((el) => el.scrollWidth <= el.clientWidth))
    if (name === 'Events') {
      await frame.locator('.sx-passes input').check()
      assert.equal(await frame.locator('.sx-passes strong:visible').innerText(), '¥4,200')
    } else if (name === 'Workflow') {
      await frame.locator('.sx-runbook input').first().press('Space')
      assert.ok(await frame.locator('.sx-runbook input').first().isChecked())
    } else {
      assert.equal(await frame.locator('.sx-player audio').getAttribute('preload'), 'none')
    }
    await escape()
  }
  assert.deepEqual(previews.sort(), gallery)
  await page.setViewportSize({ width: 320, height: 680 })
  await page.click('#quick')
  assert.ok(await page.isVisible('#query'))
  await escape()
  await page.click('#packages')
  assert.ok(await page.locator('#libraryBox').evaluate((el) => el.scrollWidth <= el.clientWidth))
  await escape()
  await page.route('**/studio.css', (route) => route.abort())
  await page.reload()
  assert.ok(await page.isDisabled('#export'))
  assert.ok(await page.isEnabled('#save'))
  assert.deepEqual(errors, [])
  await page.close()
  console.log(
    'PASS: studio shortcuts, packs, audit, metadata, Hangar pins, ZIP integrity and 24 gallery matches',
  )
}
