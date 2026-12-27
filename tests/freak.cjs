const assert = require('node:assert/strict')

// Compare the same editable blocks on both sides. Sitebar and Sitemap derive
// their links from the project. Exports also embed the logo for offline use.
async function examples(scope) {
  return scope.locator('.fkx').evaluateAll((nodes) =>
    nodes
      .map((node) => {
        const copy = node.cloneNode(true)
        if (copy.matches('.fkx-sitebar,.fkx-sitemap')) {
          copy.querySelector('div').replaceChildren()
          copy.querySelector('img').removeAttribute('src')
        }
        for (const el of [copy, ...copy.querySelectorAll('*')]) el.removeAttribute('data-ks')
        return copy.outerHTML
      })
      .sort(),
  )
}

module.exports = async function testFreak(browser, base) {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(5000)
  // Wait for Kamishibai to reconcile the prerender before decoding logo nodes.
  const ready = page.waitForEvent('websocket').then(ws => ws.waitForEvent('framereceived'))
  await page.goto(base)
  await ready
  for (const [kind, size] of [
    ['sitebar', 32],
    ['sitemap', 28],
  ]) {
    const logo = page.locator('.fkx-' + kind + ' img')
    assert.equal(await logo.getAttribute('src'), '/FKlg2.png')
    const dimensions = await logo.evaluate(async (img) => {
      await img.decode()
      return [img.naturalWidth, img.naturalHeight, img.width, img.height]
    })
    assert.deepEqual(dimensions, [1000, 1000, size, size])
  }
  const gallery = await examples(page)
  assert.equal(gallery.length, 32)
  await page.goto(base + '/designer')
  assert.equal(await page.locator('link[rel=icon]').getAttribute('href'), '/favicon.svg')
  const replace = async (id, accept = true) => {
    page.once('dialog', (d) => (accept ? d.accept() : d.dismiss()))
    await page.click(id)
  }
  const frame = page.frameLocator('#viewer iframe')
  const preview = async () => {
    await page.click('#preview')
    await frame.locator('.fkx').first().waitFor()
  }
  const names = ['FREAK', 'Academy', 'Releases', 'Community']
  const rows = page.locator('#canvas .block')
  const source = () => page.locator('#viewer iframe').getAttribute('srcdoc')
  const previewBlocks = []
  await replace('#blank')
  for (const name of names) {
    await page.selectOption('#families', name)
    assert.equal(await page.locator('#palette button:visible').count(), 8)
    await page.click('#sequence')
    assert.equal(await rows.count(), 8)
    await preview()
    const hasBrand = name === 'FREAK' || name === 'Community'
    assert.equal(await frame.locator('link[rel=icon]').count(), hasBrand ? 1 : 0)
    if (!hasBrand) assert.doesNotMatch(await source(), /data:image\/png/)
    previewBlocks.push(...(await examples(frame)))
    assert.doesNotMatch(await source(), /\.sc-poster|\.mx-orbit/)
    await page.keyboard.press('Escape')
    await page.click('#undo')
    assert.equal(await rows.count(), 0)
  }
  assert.deepEqual(previewBlocks.sort(), gallery)
  await replace('#freakSite', false)
  assert.equal(await rows.count(), 0)
  await replace('#freakSite')
  assert.equal(await page.inputValue('#families'), 'FREAK')
  await page.click('#undo')
  assert.equal(await rows.count(), 0)
  await page.click('#redo')
  await page.reload()
  assert.equal(await page.locator('#pages option').count(), 4)
  assert.equal(await page.locator('#canvas .fkx-sitebar a').count(), 4)
  await page.click('#mobile')
  for (const i of [0, 1, 2, 3]) {
    await page.selectOption('#pages', String(i))
    await preview()
    assert.ok(await frame.locator('body').evaluate((el) => el.scrollWidth <= el.clientWidth))
    const icon = await frame.locator('link[rel=icon]').getAttribute('href')
    assert.match(icon, /^data:image\/png;base64,/)
    const logos = frame.locator('.fkx-sitebar img,.fkx-sitemap img')
    assert.equal(await logos.count(), i === 3 ? 2 : 1)
    for (const logo of await logos.all()) {
      assert.equal(await logo.getAttribute('src'), icon)
      assert.equal(
        await logo.evaluate(async (img) => {
          await img.decode()
          return img.naturalWidth
        }),
        64,
      )
    }
    const html = await source()
    assert.doesNotMatch(html, /FKlg2\.png/)
    await page.keyboard.press('Escape')
    await page.click('#export')
    await page.click('#wasm')
    assert.ok(await page.isEnabled('#build'))
    const program = await page.inputValue('#code')
    assert.equal(JSON.parse(program.slice(4).replace(/\\([{}])/g, '$1')), html)
    await page.keyboard.press('Escape')
  }
  await page.selectOption('#pages', '0')
  await preview()
  const headline = frame.locator('.fkx-starfield h1 span')
  assert.equal(await headline.innerText(), 'Built at freak speed.')
  // CSSOM can drop a variable gradient if its shorthand is partially overridden.
  for (const selector of ['.fkx-starfield h1 span', '.fkx-starfield i']) {
    assert.match(
      await frame.locator(selector).evaluate((el) => getComputedStyle(el).backgroundImage),
      /linear-gradient/,
    )
  }
  assert.equal(await headline.evaluate((el) => getComputedStyle(el).animationName), 'none')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  assert.equal(
    await frame.locator('.fkx-starfield i').evaluate((el) => getComputedStyle(el).animationName),
    'fkx-grid',
  )
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await frame.getByLabel('Windows').check()
  assert.match(await frame.locator('.fkx-installer code:visible').innerText(), /install\.ps1/)
  await frame.locator('.fkx-actions a').first().click()
  await frame.locator('.fkx-playground summary').press('Enter')
  await frame.getByText('Hello, Mika!', { exact: true }).waitFor()
  await frame.getByLabel('task', { exact: true }).check()
  await frame.getByText('Try again').waitFor()
  await frame.getByLabel('task', { exact: true }).press('ArrowRight')
  await frame.getByText('Correct', { exact: true }).waitFor()
  await frame.locator('.fkx-sitebar').getByText('Releases').click()
  await frame.getByLabel('Verify checksums').check()
  await frame.locator('.fkx-sitebar').getByText('Community').click()
  await frame.locator('.fkx-sitemap').getByText('Home').click()
  await headline.waitFor()
  await page.keyboard.press('Escape')
  await page.locator('#canvas [data-kind=Actions]').click()
  await page.getByLabel('Secondary link').fill('javascript:alert(1)')
  assert.equal(await page.locator('#canvas .fkx-actions a').last().getAttribute('href'), '#')
  await page.locator('#canvas [data-kind=Installer]').click()
  await page.click('#clone')
  await preview()
  const installers = frame.locator('.fkx-installer')
  await installers.first().getByLabel('Windows').check()
  assert.ok(await installers.last().getByLabel('Linux / macOS').isChecked())
  await page.keyboard.press('Escape')
  await page.route('**/FKlg2.png', (r) => r.abort())
  await page.reload()
  await page.getByText('Component styles or logo failed', { exact: false }).waitFor()
  assert.ok(await page.isDisabled('#export'))
  assert.ok(await page.isEnabled('#save'))
  await page.unroute('**/FKlg2.png')
  await page.route('**/freak.css', (r) => r.abort())
  await page.reload()
  await page.getByText('Component styles or logo failed', { exact: false }).waitFor()
  assert.ok(await page.isDisabled('#export'))
  assert.ok(await page.isEnabled('#save'))
  await replace('#blank')
  assert.ok(await page.isEnabled('#export'))
  assert.deepEqual(errors, [])
  await page.close()
  console.log(
    'PASS: freaklang.dev blocks, linked starter, local interactions, original logo, offline icons, gradients and WASM source',
  )
}
