const assert = require('node:assert/strict')
const http = require('node:http')
const fs = require('node:fs')
const path = require('node:path')
const { once } = require('node:events')
const { execFileSync, spawn } = require('node:child_process')

module.exports = async function (browser, base, dir) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(7500)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const add = (op) => page.locator('#actions').getByRole('button', { name: op, exact: true }).click()
  const escape = () => page.keyboard.press('Escape')
  const rows = () => page.evaluate(() => blocks())
  await page.goto(base + '/designer')
  page.once('dialog', (d) => d.accept())
  await page.click('#blank')
  await page.click('#kamiFamily')
  assert.equal(await page.locator('#palette button:visible').count(), 8)
  await page.click('#sequence')
  // The callout uses a semantic aside. It must not inherit the designer's sticky sidebar.
  const calloutStyle = (root) =>
    root.locator('.callout').evaluate((node) => {
      const style = getComputedStyle(node)
      return [style.backgroundColor, style.color, style.position]
    })
  const canvasCallout = await calloutStyle(page.locator('#canvas'))
  const original = await rows()
  assert.equal(original.length, 7)
  await page.click('#sequence')
  assert.deepEqual(
    (await rows())
      .filter((b) => b.kind === 'Stepper')
      .map((b) => b.binding)
      .sort(),
    ['count', 'count_2'],
  )
  await page.click('#undo')
  await page.click('#blueprints')
  await page.selectOption('#trigger', '4')
  await add('Postgres append')
  await page.click('#cancelGraph')
  assert.deepEqual(await rows(), original)
  await page.click('#blueprints')
  await page.selectOption('#trigger', '0')
  assert.match(await page.textContent('#eventKind'), /Enter/)
  await add('Copy text')
  await page.locator('#steps [data-port]').last().fill('result')
  await add('Only if on')
  await page.click('[aria-label="Move up step 2"]')
  await page.selectOption('#trigger', '4')
  await page.fill('#eventName', 'Reserve')
  await add('HTTP POST')
  const remote = page.locator('#steps .node').last()
  const connector = remote.getByLabel('Connection name')
  await connector.fill('http://host')
  assert.ok(await page.isDisabled('#applyGraph'))
  await connector.fill('echo')
  await remote.getByLabel('Read text from').fill('other')
  await page.click('#socket-text_name')
  assert.equal(await remote.getByLabel('Read text from').inputValue(), 'name')
  await page.locator('#steps input[data-port=flag]').focus()
  await page.locator('#socket-text_name').dragTo(remote.getByLabel('Write text to'))
  assert.equal(await remote.getByLabel('Write text to').inputValue(), 'name')
  await remote.getByLabel('Write text to').fill('result')
  assert.ok(await page.locator('#cables path').count())
  await remote.getByLabel('Preview reply').fill('Mock echo')
  await add('Add')
  await page.locator('#steps input[type=number]').last().fill('2')
  await page.setViewportSize({ width: 360, height: 800 })
  assert.ok(await page.locator('#graph').evaluate((el) => el.scrollWidth <= el.clientWidth))
  await page.click('#applyGraph')
  const updated = await rows()
  assert.equal(updated.length, 8)
  assert.equal(updated[7].binding, 'result')
  await page.setViewportSize({ width: 1440, height: 940 })
  await page.click('#undo')
  assert.deepEqual(await rows(), original)
  await page.click('#redo')
  await page.reload()
  assert.deepEqual(await rows(), updated)
  await page.click('#preview')
  const frame = page.frameLocator('#viewer iframe')
  await frame.locator('input').fill('Visitor')
  await frame.locator('input').press('Enter')
  assert.equal(await frame.getByText('result · Visitor').count(), 0)
  await frame.getByRole('button', { name: 'Reserve' }).click()
  await frame.getByText('Mock echo', { exact: false }).waitFor()
  await frame.getByText('See you there!').first().waitFor()
  assert.deepEqual(canvasCallout, await calloutStyle(frame))
  await frame.locator('input').press('Enter')
  await frame.getByText('result · Visitor').waitFor()
  await escape()
  await page.click('#packages')
  await page.fill('#unitName', 'hyakki')
  await page.fill('#unitVersion', '0.2.0')
  await page.press('#unitVersion', 'Enter')
  await page.waitForSelector('#pinWarning')
  await escape()
  await page.click('#export')
  assert.ok(await page.isDisabled('#bundle'))
  await escape()
  await page.click('#packages')
  await page.click('#pins button')
  await escape()
  await page.click('#export')
  assert.ok(await page.isDisabled('#wasm'))
  assert.match(await page.inputValue('#code'), /cue_key\(k, "Enter"/)
  const zip = page.waitForEvent('download')
  await page.click('#bundle')
  const project = fs.mkdtempSync(path.join(dir, 'blueprint-'))
  const archive = path.join(project, 'app.zip')
  await (await zip).saveAs(archive)
  execFileSync('python3', ['-m', 'zipfile', '-e', archive, project])
  assert.match(fs.readFileSync(path.join(project, 'BLUEPRINTS.md'), 'utf8'), /SHIORI_SERVICE_ECHO/)
  assert.ok(!fs.existsSync(path.join(project, 'schema.sql')))
  await escape()
  await page.click('#blueprints')
  await page.selectOption('#trigger', '4')
  await add('Postgres append')
  await add('Postgres latest')
  await page.click('#applyGraph')
  assert.match(await page.evaluate(() => manifest()), /zou = "=0.5.1"/)
  assert.match(await page.evaluate(() => Blueprint.extraFiles()['schema.sql']), /public.shiori_notes/)
  assert.match(await page.evaluate(() => generate(true)), /values \(\$1::text\)/)
  assert.ok(
    await page.evaluate(() => {
      const invalid = [
        { op: 'constructor' },
        { connector: 'notes\n' },
        { key: 'bad/key' },
        { sql: 'unsafe' },
        { from: 'bad key' },
      ]
      return invalid.every((change) => {
        const copy = structuredClone(site)
        Object.assign(copy.pages[0].blocks[4].flow.at(-2), change)
        try {
          validate(copy)
          return false
        } catch {
          return true
        }
      })
    }),
  )
  assert.deepEqual(errors, [])
  await page.close()
  await runProject(browser, project)
  console.log(
    'PASS: visual wiring, preview, guards, undo, schema, dependencies, native Enter and HTTP actions',
  )
}

async function runProject(browser, project) {
  // Use the gallery’s vendored dependencies for offline CI. Akuma is one patch behind Hangar.
  const manifest = path.join(project, 'hangar.toml')
  let text = fs.readFileSync(manifest, 'utf8')
  for (const name of ['kamishibai', 'akuma', 'hyakki']) {
    const source = path.resolve('vendor', name)
    const version =
      name === 'akuma'
        ? '0.10.1'
        : fs.readFileSync(path.join(source, 'hangar.toml'), 'utf8').match(/^version = "([^"]+)"/m)[1]
    const pin = name + ' = "=' + version + '"'
    assert.ok(text.includes(pin), pin)
    text = text.replace(pin, name + ' = { path = "vendor/' + name + '" }')
    fs.cpSync(source, path.join(project, 'vendor', name), { recursive: true })
  }
  fs.writeFileSync(manifest, text)
  execFileSync('freak', ['build', '--c', '--O0'], { cwd: project, stdio: 'inherit' })
  const messages = []
  const echo = http.createServer(async (req, res) => {
    let body = ''
    req.setEncoding('utf8')
    for await (const part of req) body += part
    messages.push([req.method, body])
    res.statusCode = messages.length === 1 ? 200 : 503
    res.end('Echo ' + body)
  })
  echo.listen(0, '127.0.0.1')
  await once(echo, 'listening')
  const server = spawn('./src/main', [], {
    cwd: project,
    env: { ...process.env, SHIORI_SERVICE_ECHO: 'http://127.0.0.1:' + echo.address().port },
  })
  const origin = 'http://127.0.0.1:8128'
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    page.setDefaultTimeout(7500)
    for (let i = 0; i < 60; i++) {
      if (server.exitCode !== null) throw Error('Live export stopped. Check port 8128.')
      if (await page.request.get(origin).catch(() => null)) break
      await page.waitForTimeout(100)
    }
    const foreign = await page.request.get(origin, { headers: { Host: 'untrusted.example' } })
    assert.equal(foreign.status(), 403)
    const ready = page.waitForEvent('websocket').then((ws) => ws.waitForEvent('framereceived'))
    await page.goto(origin)
    await ready
    const input = page.locator('input[type=text]')
    const name = '@file <svg> ♥'
    await input.fill(name)
    await page.getByText('Welcome, ' + name).waitFor()
    const reserve = page.getByRole('button', { name: 'Reserve', exact: true })
    await reserve.click()
    await page.getByText('result · Echo ' + name).waitFor()
    await page.getByText('3 / 100').waitFor()
    await input.press('Enter')
    await page.getByText('result · ' + name).waitFor()
    assert.equal(await page.locator('svg').count(), 0)
    await reserve.click()
    await page.getByText('result · Service failed').waitFor()
    // The failed second POST must skip the trailing +2.
    await page.getByText('4 / 100').waitFor()
    assert.deepEqual(messages, [
      ['POST', name],
      ['POST', name],
    ])
    const other = await browser.newPage()
    await other.goto(origin)
    assert.equal(await other.locator('input[type=text]').inputValue(), '')
    assert.equal(await other.locator('.wire-step output').innerText(), '0')
    await other.close()
    await page.close()
  } finally {
    echo.close()
    if (server.exitCode === null) {
      server.kill()
      await once(server, 'exit')
    }
  }
}
