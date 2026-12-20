const assert = require('node:assert/strict')

// Compare the Kamishibai tasks against the standalone HTML templates. Destinations
// differ intentionally, since clicking a gallery link takes you to the designer.
async function markup(root) {
  return root.locator('.sc').evaluateAll((nodes) =>
    nodes
      .map((node) => {
        const copy = node.cloneNode(true)
        for (const el of [copy, ...copy.querySelectorAll('*')]) {
          el.removeAttribute('data-ks')
          if (el.matches('a')) el.removeAttribute('href')
        }
        return copy.outerHTML
      })
      .sort(),
  )
}

module.exports = async function testCollections(browser, base) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' })
  const errors = []
  page.setDefaultTimeout(4500)
  page.on('pageerror', (err) => errors.push(err.message))
  await page.goto(base)
  const gallery = await markup(page)
  assert.equal(gallery.length, 32)
  await page.goto(base + '/designer')
  page.once('dialog', (d) => d.accept())
  await page.click('#blank')
  const field = (name) => page.getByLabel(name, { exact: true })
  const frames = []
  for (const name of ['Portfolio', 'Journal', 'Developer', 'Shop']) {
    await page.locator('#families').getByRole('button', { name, exact: true }).click()
    assert.equal(await page.locator('#palette button:visible').count(), 8)
    await page.click('#sequence')
    const blocks = page.locator('#canvas .sc')
    assert.equal(await blocks.count(), 8)
    await page.click('#preview')
    const frame = page.frameLocator('#viewer iframe')
    await frame.locator('.sc').first().waitFor()
    frames.push(...(await markup(frame)))
    for (const link of await frame.locator('a[href^="#"]').all()) {
      assert.equal(await frame.locator(await link.getAttribute('href')).count(), 1)
    }
    await page.keyboard.press('Escape')
    await page.click('#export')
    await page.click('#wasm')
    assert.ok(await page.isEnabled('#build'))
    const script = await page.inputValue('#code')
    assert.equal(
      JSON.parse(script.slice(4).replace(/\\([{}])/g, '$1')),
      await page.locator('#viewer iframe').getAttribute('srcdoc'),
    )
    await page.keyboard.press('Escape')
    await page.click('#undo')
    assert.equal(await blocks.count(), 0)
  }
  assert.deepEqual(frames.sort(), gallery)
  await page.click('#redo')
  await page.click('#sequence')
  assert.deepEqual(
    await page.locator('#canvas .sc-product a').evaluateAll((nodes) => nodes.map((a) => a.hash)),
    ['#sizes', '#sizes-2'],
  )
  await page.click('#undo')
  await page.locator('#canvas [data-kind=Billing]').click()
  const price = '€99 & "friends" <img> {2 + 2}'
  await field('Annual price').fill(price)
  await page.reload()
  await page.locator('#canvas [data-kind=Sizes]').click()
  await page.click('#clone')
  await page.click('#mobile')
  await page.click('#preview')
  const frame = page.frameLocator('#viewer iframe')
  await frame.locator('.sc-billing input').press('Space')
  assert.equal(await frame.locator('.sc-billing b:visible').innerText(), price)
  assert.equal(await frame.locator('img,script').count(), 0)
  const sizes = frame.locator('.sc-sizes')
  await sizes.first().getByLabel('Small').check()
  await sizes.last().getByLabel('Large').check()
  assert.ok(await sizes.first().getByLabel('Small').isChecked())
  await frame.locator('.sc-product a').click()
  await frame.locator('#sizes').waitFor()
  assert.ok(await sizes.first().getByLabel('Small').isChecked())
  assert.ok(await sizes.last().getByLabel('Large').isChecked())
  assert.equal(await frame.locator('.sc-billing b:visible').innerText(), price)
  await frame.getByLabel('4 stars').press('Space')
  await frame.locator('.sc-product a').click()
  await frame.locator('#sizes').waitFor()
  assert.ok(await sizes.first().getByLabel('Small').isChecked())
  assert.ok(await sizes.last().getByLabel('Large').isChecked())
  assert.equal(await frame.locator('.sc-billing b:visible').innerText(), price)
  await frame.getByLabel('4 stars').press('ArrowRight')
  assert.ok(await frame.getByLabel('5 stars').isChecked())
  await frame.locator('.sc-comparison input').press('Space')
  assert.equal(await frame.locator('.sc-comparison span:visible').innerText(), '15 × 16.5 in')
  await frame.locator('.sc-voucher summary').press('Enter')
  await frame.getByText('WASHI15').waitFor()
  await frame.locator('.sc-delivery select').selectOption({ index: 2 })
  assert.equal(await frame.locator('.sc-delivery select').inputValue(), 'Pick up in store')
  await frame.getByLabel('Gift wrap').check()
  assert.ok(await frame.getByLabel('Gift wrap').isChecked())
  assert.ok(await frame.locator('body').evaluate((el) => el.scrollWidth <= el.clientWidth))
  await page.keyboard.press('Escape')
  await page.route('**/collections.css', (route) => route.abort())
  await page.reload()
  assert.ok(await page.isDisabled('#export'))
  assert.ok(await page.isEnabled('#save'))
  page.once('dialog', (d) => d.accept())
  await page.click('#blank')
  assert.ok(await page.isEnabled('#export'))
  assert.deepEqual(errors, [])
  await page.close()
  console.log(
    'PASS: 32 matching Kumiki and designer blocks, four layouts, WASM scripts and native controls',
  )
}
