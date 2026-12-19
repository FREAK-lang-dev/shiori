// Run with the gallery server up and FREAK on PATH.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { execFileSync } = require('node:child_process')

async function test(browser) {
  const page = await browser.newPage()
  page.setDefaultTimeout(5000)
  const ready = page.waitForEvent('websocket').then(ws => ws.waitForEvent('framereceived'))
  await page.goto(process.argv[2] || 'http://127.0.0.1:8091/')
  await ready
  const panel = page.locator('.builder')
  await panel.locator('summary').click()
  const snippet = panel.locator('pre code')
  await panel.getByLabel('Palette').selectOption({label:'Mint'})
  await panel.getByLabel('Corners').selectOption({label:'Sharp'})
  await panel.getByRole('slider').press('ArrowRight')
  await panel.locator('.km-ring strong:text-is("73%")').waitFor()
  const text = 'Say "hi" {name} \\ <tag> "again"'
  await panel.getByLabel('Label').fill(text)
  await panel.getByText(text, {exact:true}).waitFor()
  const select = panel.getByLabel('Component')
  const options = await select.locator('option').allTextContents()
  assert.equal(options.length, 18)
  const examples = []
  for (const name of options) {
    const previous = await snippet.textContent()
    await select.selectOption({label:name})
    if (examples.length) await page.waitForFunction(old => document.querySelector('.canvas pre code').textContent !== old, previous)
    const code = await snippet.textContent()
    assert.ok(code.startsWith('frame_start(k, "Mint", "Sharp")'),code)
    assert.ok(code.includes('\\{name\\}'),code)
    assert.ok(await panel.locator('.km-frame').isVisible())
    examples.push(code)
  }
  for(const width of [1440,390,320]) {
    await page.setViewportSize({width,height:800})
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth),width)
  }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(),'shiori-snippets-'))
  try {
    for(const entry of ['vendor','packages','hangar.toml']) fs.cpSync(entry,path.join(tmp,entry),{recursive:true})
    fs.mkdirSync(path.join(tmp,'src'))
    for(const file of fs.readdirSync('src').filter(f=>f.endsWith('.fk'))) fs.copyFileSync('src/'+file,path.join(tmp,'src',file))
    const file = path.join(tmp,'src/shiori.fk')
    fs.writeFileSync(file,fs.readFileSync(file,'utf8').replace('    builder(k)',()=>examples.join('\n')))
    execFileSync('freak',['build','--c','--O0'],{cwd:tmp,stdio:'inherit'})
  } finally { fs.rmSync(tmp,{recursive:true}) }
  console.log('PASS: compiled all 18 generated examples')
}
chromium.launch({executablePath:process.env.CHROMIUM}).then(async browser=>{
  try { await test(browser) } finally { await browser.close() }
}).catch(error=>{console.error(error);process.exitCode=1})
