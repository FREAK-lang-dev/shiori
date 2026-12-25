'use strict'
// Loaded after designer.js. All edits use the same validated site, history and renderer.
function action(label, run) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = label
  button.onclick = run
  return button
}
function entry(parent, title, detail, ...buttons) {
  const row = document.createElement('div')
  row.className = 'entry'
  const text = document.createElement('div')
  text.textContent = title
  const hint = document.createElement('small')
  hint.textContent = detail
  text.append(hint)
  row.append(text, ...buttons)
  $(parent).append(row)
}
function focusBlock() {
  const el = canvas.children[selected] || $('#workspace')
  el.scrollIntoView({ block: 'center' })
  el.focus({ preventScroll: true })
  $('#announcement').textContent = current()
    ? current().kind + ', block ' + (selected + 1) + ' of ' + blocks().length
    : 'Empty page'
}
function visit(i, j = 0) {
  pageIndex = i
  selected = j
  draw()
  focusBlock()
}

const presets = {
  Apricot: ['#ffbba4', '#fff8eb', '#232135'],
  Lagoon: ['#006859', '#103238', '#ecfff6'],
  Iris: ['#5d45ac', '#17152a', '#f7f3ff'],
  Paper: ['#fddd49', '#fafaf7', '#191b21'],
  Sakura: ['#ffa8c4', '#fff2f5', '#481830'],
}
for (const [name, [accent, paper, ink]] of Object.entries(presets)) {
  const button = action('', () => {
    remember()
    Object.assign(site, { accent, paper, ink })
    draw()
    $('#announcement').textContent = name + ' applied to all pages'
  })
  button.setAttribute('aria-label', 'Apply ' + name + ' colors')
  button.title = name
  button.style.background = 'linear-gradient(120deg,' + paper + ' 34%,' + accent + ' 34% 67%,' + ink + ' 67%)'
  $('#presets').append(button)
}
$('#settings').onclick = () => {
  for (const key of ['seo', 'description', 'locale']) $('#' + key).value = page()[key] || ''
  $('#seo').placeholder = page().name
  $('#duplicatePage').disabled = site.pages.length >= 24
  $('#preferences').showModal()
}
$('#metadata').onsubmit = (e) => {
  e.preventDefault()
  remember()
  for (const key of ['seo', 'description', 'locale']) page()[key] = $('#' + key).value.trim()
  $('#preferences').close()
  draw()
}
function uniqueId(base, used) {
  let id = base
  for (let i = 2; used.has(id); i++) {
    const suffix = '-' + i
    id = base.slice(0, 49 - suffix.length) + suffix
  }
  used.add(id)
  return id
}
$('#duplicatePage').onclick = () => {
  if (site.pages.length >= 24) return
  const copy = structuredClone(page())
  copy.name = copy.name.slice(0, 75) + ' copy'
  copy.path =
    '/' +
    uniqueId((copy.path.slice(1, 45) || 'home') + '-copy', new Set(site.pages.map((p) => p.path.slice(1))))
  for (const b of copy.blocks) {
    for (const link of ['url', 'secondary']) {
      if (typeof b[link] === 'string' && b[link].startsWith(page().path + '#'))
        b[link] = copy.path + b[link].slice(page().path.length)
    }
  }
  remember()
  $('#preferences').close()
  visit(site.pages.push(copy) - 1)
}

// Copy a range as one undo step. Keep links between its blocks local after renaming IDs.
function insertGroup(group, destination = pageIndex) {
  const target = site.pages[destination]
  if (target.blocks.length + group.length > blockLimit) {
    alert('Not enough space on ' + target.name + '. Limit of ' + blockLimit + ' blocks per page.')
    return
  }
  const copies = structuredClone(group)
  const used = new Set(target.blocks.map((b) => b.anchor))
  const ids = new Map()
  for (const b of copies) {
    if (!anchor.test(b.anchor) || b.anchor === 'top') continue
    const id = uniqueId(b.anchor, used)
    if (!ids.has(b.anchor)) ids.set(b.anchor, id)
    b.anchor = id
  }
  for (const b of copies) {
    for (const key of ['url', 'secondary']) {
      if (typeof b[key] === 'string' && b[key].startsWith('#') && ids.has(b[key].slice(1)))
        b[key] = '#' + ids.get(b[key].slice(1))
    }
  }
  remember()
  const at = destination === pageIndex ? Math.min(selected + 1, blocks().length) : target.blocks.length
  target.blocks.splice(at, 0, ...copies)
  $('#libraryBox').close()
  visit(destination, at)
  play(Array.from(canvas.children).slice(at, at + copies.length))
}
$('#copyTo').onclick = () => insertGroup([current()], Number($('#targetPage').value))

function contrast(a, b) {
  function luminance(hex) {
    const [r, g, b] = hex
      .slice(1)
      .match(/../g)
      .map((c) => {
        const v = parseInt(c, 16) / 255
        return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
      })
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const x = luminance(a),
    y = luminance(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}
$('#checks').onclick = () => {
  const list = $('#issues')
  list.replaceChildren()
  function issue(label, run) {
    list.append(
      action(label, () => {
        $('#audit').close()
        run()
      }),
    )
  }
  for (const surface of ['paper', 'accent']) {
    const ratio = contrast(site.ink, site[surface])
    if (ratio < 4.5)
      issue('Ink on ' + surface + ' · ' + ratio.toFixed(2) + ':1, below 4.5:1 for normal text', () =>
        $('#theme input').focus(),
      )
  }
  site.pages.forEach((p, i) => {
    let headings = 0
    const ids = new Set(['top'])
    const report = (msg, j) =>
      issue(p.name + (j === undefined ? '' : ' · ' + (j + 1) + ' ' + p.blocks[j].kind) + ' — ' + msg, () =>
        visit(i, j),
      )
    p.blocks.forEach((b, j) => {
      if (templates[b.kind].includes('<h1') && ++headings > 1) report('Additional page heading', j)
      if (b.anchor && (!anchor.test(b.anchor) || ids.has(b.anchor))) report('Invalid or duplicate anchor', j)
      ids.add(b.anchor)
      if (b.kind === 'Image' && !b.title.trim()) report('Review empty alternative text', j)
      for (const key of ['url', 'secondary']) {
        if (!templates[b.kind].includes('~' + key + '~')) continue
        if (b.flow?.length) continue
        const url = b[key]
        if (!url || url === '#' || safeUrl(url, ['Image', 'Player'].includes(b.kind)) !== url) {
          report('Missing or unsupported ' + key, j)
          continue
        }
        if (/^https:/i.test(url)) {
          try {
            new URL(url)
          } catch {
            report('Invalid HTTPS address', j)
          }
          continue
        }
        if (!/^[#/]/.test(url)) continue
        const [path, id] = url.split('#')
        const dest = path ? site.pages.find((q) => q.path === path.split('?')[0]) : p
        if (!dest || (id && id !== 'top' && !dest.blocks.some((x) => x.anchor === id)))
          report('Missing destination ' + url, j)
      }
    })
    if (!headings) report('Add a main heading such as Hero')
  })
  if (!list.children.length) list.textContent = 'No issues found in these checks.'
  $('#audit').showModal()
}

const commands = $('#commandBox')
function showCommands() {
  $('#query').value = ''
  search()
  commands.showModal()
  $('#query').focus()
}
function search() {
  const query = $('#query').value.trim().toLowerCase()
  const results = $('#results')
  results.replaceChildren()
  const offer = (name, fn) => {
    if (!name.toLowerCase().includes(query)) return
    results.append(
      action(name, () => {
        commands.close()
        fn()
      }),
    )
  }
  for (const [name, id] of [
    ['Blueprints · events and connections', 'blueprints'],
    ['Packages · Hangar', 'packages'],
    ['Sections · import or save', 'sections'],
    ['Page settings · duplicate page', 'settings'],
    ['Check site', 'checks'],
    ['Save JSON', 'save'],
    ['Import project', 'load'],
    ['Add page', 'addPage'],
    ['Preview site', 'preview'],
    ['Export FREAK · ZIP or WASM', 'export'],
    ['Undo', 'undo'],
    ['Redo', 'redo'],
  ])
    if (!$('#' + id).disabled) offer(name, () => $('#' + id).click())
  site.pages.forEach((p, i) => offer('Page · ' + p.name, () => visit(i)))
  if (blocks().length < blockLimit) {
    for (const name of Object.keys(layouts))
      offer('Layout · ' + name, () => {
        showLayers(false)
        selectFamily(name)
        $('#sequence').click()
        focusBlock()
      })
    for (const kind of Object.keys(types))
      offer('Add · ' + kind, () => {
        insert({ kind }, Math.min(selected + 1, blocks().length))
        focusBlock()
      })
  }
  if (!results.children.length) results.textContent = 'No matching actions.'
}
$('#commands').onclick = $('#quick').onclick = showCommands
$('#query').oninput = search
commands.onkeydown = (e) => {
  if (e.key === 'Enter' && e.target === $('#query')) {
    e.preventDefault()
    $('#results button')?.click()
  }
  if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return
  e.preventDefault()
  const items = [$('#query'), ...$('#results').children]
  const i = items.indexOf(e.target)
  items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus()
}
document.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !$('dialog[open]')) {
    e.preventDefault()
    showCommands()
  }
})

// Section packs are data only. Rebuild through the closed block schema, never carry
// scripts, raw templates, package pins or extra project fields into the destination.
const packKey = 'shiori.sections.v1'
function readPack(data) {
  if (data.format !== packKey || !Array.isArray(data.sections) || data.sections.length > 50)
    throw Error('Unsupported section pack')
  return data.sections.map(({ name, blocks }) => {
    if (typeof name !== 'string' || !name.trim() || name.length > 60 || !blocks.length)
      throw Error('Invalid section')
    const project = fresh()
    project.pages[0].blocks = blocks
    validate(project)
    const clean = blocks.map((b) => {
      const result = make(b.kind)
      for (const prop of Object.keys(result)) result[prop] = b[prop]
      return Blueprint.copySettings(b, result)
    })
    return { name, blocks: clean }
  })
}
let sections = []
try {
  const saved = localStorage.getItem(packKey)
  if (saved) sections = readPack(JSON.parse(saved))
} catch {
  $('#packStatus').textContent = 'Could not load saved sections. Check browser storage.'
}
function packData(list) {
  return JSON.stringify({ format: packKey, sections: list })
}
function storeSections(next) {
  const data = packData(next)
  if (next.length > 50 || new Blob([data]).size > 4000000) {
    $('#packStatus').textContent = 'Keep up to 50 sections and 4 MB per library.'
    return
  }
  sections = next
  $('#packStatus').textContent = 'Saved to this browser.'
  try {
    localStorage.setItem(packKey, data)
  } catch {
    $('#packStatus').textContent = 'Storage unavailable. Download this pack to keep changes.'
  }
  renderSections()
}
function renderSections() {
  $('#savedSections').replaceChildren()
  $('#exportPack').disabled = !sections.length
  sections.forEach(({ name, blocks }, i) => {
    entry(
      '#savedSections',
      name,
      blocks.length +
        ' blocks · ' +
        blocks
          .slice(0, 4)
          .map((b) => b.kind)
          .join(', '),
      action('Insert', () => insertGroup(blocks)),
      action('Remove', () => {
        if (confirm('Remove ' + name + ' from this browser?'))
          storeSections(sections.filter((_, n) => n !== i))
      }),
    )
  })
}
$('#capture').onsubmit = (e) => {
  e.preventDefault()
  const name = $('#sectionName').value.trim()
  const selectedBlocks = blocks().slice(Number($('#firstBlock').value), Number($('#lastBlock').value) + 1)
  if (!name || !selectedBlocks.length) {
    $('#packStatus').textContent = 'Enter a name and choose a range from first to last.'
    return
  }
  storeSections([...sections, { name, blocks: structuredClone(selectedBlocks) }])
}
$('#importPack').onclick = () => $('#packFile').click()
$('#packFile').onchange = async (e) => {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  try {
    if (file.size > 4000000) throw Error()
    const incoming = readPack(JSON.parse(await file.text()))
    if (!incoming.length) throw Error()
    storeSections([...sections, ...incoming])
  } catch {
    $('#packStatus').textContent = 'Cannot load this section pack. Check the format and size.'
  }
}
$('#exportPack').onclick = () => save('sections.shiori.json', packData(sections))

function openLibrary(hangar) {
  $('#hangarTab').setAttribute('aria-pressed', hangar)
  $('#sectionsTab').setAttribute('aria-pressed', !hangar)
  $('#hangarPanel').hidden = !hangar
  $('#sectionPanel').hidden = hangar
  if (hangar) {
    $('#pinStatus').textContent = ''
    renderPins()
  } else {
    for (const field of ['#firstBlock', '#lastBlock']) {
      $(field).replaceChildren(...blocks().map((b, i) => new Option(i + 1 + ' · ' + b.kind, i)))
      $(field).value = selected
    }
    $('#sectionName').value = (current()?.title || current()?.kind || '').slice(0, 60)
    $('#saveSection').disabled = !current()
    renderSections()
  }
  if (!$('#libraryBox').open) $('#libraryBox').showModal()
}
$('#packages').onclick = $('#hangarTab').onclick = () => openLibrary(true)
$('#sections').onclick = $('#sectionsTab').onclick = () => openLibrary(false)

function manifest() {
  return [
    '[project]',
    'name = "shiori-site"',
    'version = "0.1.0"',
    'kind = "app"',
    'entry = "src/main.fk"',
    '',
    '[dependencies]',
    ...Blueprint.pins().map((d) => d.name + ' = "=' + d.version + '"'),
    '',
  ].join('\n')
}
function renderPins() {
  const pins = site.dependencies || []
  $('#manifest').textContent = manifest()
  const conflicts = Blueprint.conflicts()
  $('#pinWarning').hidden = !conflicts.length
  $('#autoPins').textContent = Blueprint.enabled()
    ? 'Required for live pages · ' +
      Blueprint.runtimePins()
        .map((p) => p.name + ' ' + p.version)
        .join(', ')
    : ''
  $('#pins').replaceChildren()
  $('#smart404').disabled = pins.some((d) => d.suggestions)
  for (const d of pins) {
    entry(
      '#pins',
      d.name + ' @ ' + d.version,
      d.suggestions ? 'Suggests nearby page paths on a 404' : 'Pinned for use in your FREAK code',
      action('Remove', () => {
        remember()
        site.dependencies = pins.filter((pin) => pin !== d)
        draw()
        renderPins()
        $('#pinStatus').textContent = d.name + ' removed.'
      }),
    )
  }
}
function pin(d) {
  const pins = site.dependencies || []
  const old = pins.find((p) => p.name === d.name)
  const status = $('#pinStatus')
  if (!validPin(d)) {
    status.textContent = 'Use a lowercase package name and an exact version such as 0.1.0.'
    return
  }
  if (!old && pins.length >= 32) {
    status.textContent = 'This project already has 32 dependencies.'
    return
  }
  if (old?.version === d.version && (!d.suggestions || old.suggestions)) {
    status.textContent = 'Already pinned.'
    return
  }
  if (
    old &&
    old.version !== d.version &&
    !confirm(
      'Replace ' +
        old.name +
        ' ' +
        old.version +
        ' with ' +
        d.version +
        '?' +
        (old.suggestions ? ' This disables smart 404s.' : ''),
    )
  )
    return
  remember()
  site.dependencies = [...pins.filter((p) => p !== old), d]
  draw()
  renderPins()
  status.textContent = 'Pinned ' + d.name + ' ' + d.version + ' in the project ZIP.'
  status.scrollIntoView({ block: 'nearest' })
}
$('#smart404').onclick = () => pin({ name: 'kotoba', version: '0.1.0', suggestions: true })
$('#pinForm').onsubmit = (e) => {
  e.preventDefault()
  pin({ name: $('#unitName').value.trim(), version: $('#unitVersion').value.trim() })
}
let registry = []
function showUnits() {
  const query = $('#packageSearch').value.toLowerCase().trim()
  $('#units').replaceChildren()
  for (const { name, version, description } of registry) {
    if (!(name + ' ' + description).toLowerCase().includes(query)) continue
    entry(
      '#units',
      name + ' @ ' + version,
      description,
      action('Pin', () => pin({ name, version })),
      action('Add card', () =>
        insertGroup([
          make('Unit', {
            title: name,
            body: 'Hangar · v' + version,
            extra: description,
            note: 'hangar add ' + name,
            url: 'https://hangar.freaklang.dev/units/' + name,
          }),
        ]),
      ),
    )
  }
  $('#registryStatus').textContent =
    $('#units').childElementCount + ' packages shown · Cards are editable snapshots.'
}
$('#packageSearch').oninput = showUnits
$('#browse').onclick = async () => {
  $('#browse').disabled = true
  $('#registryStatus').textContent = 'Loading Hangar…'
  try {
    const response = await fetch('https://hangar.freaklang.dev/api/v1/units?per_page=100', {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
      signal: AbortSignal.timeout(12000),
    })
    if (!response.ok) throw Error()
    const payload = await response.json()
    registry = payload.units.slice(0, 100).flatMap((unit) => {
      const pin = { name: unit.name, version: unit.latest_version }
      const description = typeof unit.description === 'string' ? unit.description.slice(0, 600) : ''
      return validPin(pin) ? [{ ...pin, description }] : []
    })
    showUnits()
  } catch {
    $('#registryStatus').textContent = 'Registry unavailable. Pin an exact version above or try again.'
  } finally {
    $('#browse').disabled = false
  }
}

// A deterministic store-only ZIP. All filenames are fixed ASCII paths, with UTF-8
// contents. The same bytes and checksum go into each local and central entry.
function projectZip() {
  if (Blueprint.conflicts().length) throw Error('Resolve conflicting runtime pins in Packages')
  const encoder = new TextEncoder()
  const parts = [],
    directory = []
  let offset = 0,
    size = 0
  const files = {
    ...Blueprint.extraFiles(),
    'hangar.toml': manifest(),
    'src/main.fk': generate(true),
    'shiori.json': JSON.stringify(site, null, 2),
    'README.md': [
      '# Shiori site',
      ...(Blueprint.enabled() ? ['Read BLUEPRINTS.md before enabling any service or database.'] : []),
      '',
      'Review hangar.toml and the selected packages before installing. Use FREAK 0.16.2 and Clang.',
      '',
      '    hangar install',
      '    hangar audit',
      '    freak build --c --O0',
      '    ./src/main',
      '',
      'Open http://127.0.0.1:8128. Keep the generated hangar.lock to reproduce dependency resolution.',
      'Import shiori.json in Shiori to edit the site. Standalone source changes are separate.',
      '',
    ].join('\n'),
  }
  for (const [path, content] of Object.entries(files)) {
    const name = encoder.encode(path),
      bytes = encoder.encode(content)
    let crc = -1
    for (const byte of bytes) {
      crc ^= byte
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true)
    local.setUint16(4, 20, true)
    local.setUint16(12, 33, true) // 1980-01-01
    local.setUint32(14, ~crc, true)
    local.setUint32(18, bytes.length, true)
    local.setUint32(22, bytes.length, true)
    local.setUint16(26, name.length, true)
    const index = new DataView(new ArrayBuffer(46))
    index.setUint32(0, 0x02014b50, true)
    index.setUint16(4, 20, true)
    new Uint8Array(index.buffer).set(new Uint8Array(local.buffer, 4), 6)
    index.setUint32(42, offset, true)
    parts.push(local, name, bytes)
    directory.push(index, name)
    offset += local.byteLength + name.length + bytes.length
    size += index.byteLength + name.length
  }
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, directory.length / 2, true)
  end.setUint16(10, directory.length / 2, true)
  end.setUint32(12, size, true)
  end.setUint32(16, offset, true)
  return new Blob([...parts, ...directory, end], { type: 'application/zip' })
}
$('#bundle').onclick = () => save('shiori-site.zip', projectZip())

// Deep links narrow the palette without mutating a saved project on navigation.
const requestedBlock = new URLSearchParams(location.search).get('block')
if (requestedBlock && Object.hasOwn(types, requestedBlock)) {
  $('#find').value = requestedBlock
  filterPalette()
  const match = Array.from($('#palette').children).find((btn) => btn.lastChild.textContent === requestedBlock)
  match.focus()
  $('#announcement').textContent = 'Choose ' + requestedBlock + ' to insert it after the selected block.'
}
