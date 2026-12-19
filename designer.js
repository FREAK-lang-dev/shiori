'use strict'
// One block model renders both the canvas and the standalone website.
const $ = (s) => document.querySelector(s)
const types = {
  Menu: ['☰', 'Hanami'],
  Navbar: ['↔', 'Hanami', 'Work', '/#work'],
  Hero: ['H₁', 'Design for tomorrow.', 'An independent studio building playful tools for the web.'],
  Heading: ['H₂', 'Our work'],
  Text: ['¶', 'Write a paragraph here.'],
  Button: ['↗', 'Explore', '', '/#work'],
  Image: ['▧', 'Image description', '', ''],
  Card: ['▤', 'Project title', 'Add a description.'],
  Quote: ['“', 'Less, but better.', 'Dieter Rams'],
  FAQ: ['＋', 'How does this work?', 'Open the panel to read more.'],
  Metric: ['%', '100%', 'Made with FREAK'],
  Badge: ['◈', 'Now available'],
  Code: ['</>', 'say "Hello!"'],
  Callout: ['✳', 'In the studio', 'Join the next open day.'],
  Testimonial: ['❝', 'The best part of our launch.', 'Rae · Product designer'],
  Price: ['＄', 'Studio', '$24 / month'],
  Contact: ['✉', 'Get in touch', 'Email us', 'mailto:hello@example.com'],
  Divider: ['—'],
  Spacer: ['↕'],
  Footer: ['©', '© Hanami Studio', 'Back to top', '/#top'],
}
const tones = ['Paper', 'Tint', 'Accent', 'Ink']
const widths = ['Full', 'Half', 'Third']
const alignments = ['Left', 'Center', 'Right']
const artwork = ['Bloom', 'None']
function make(kind, overrides = {}) {
  const [, title = '', body = '', url = ''] = types[kind]
  return {
    kind,
    title,
    body,
    url,
    anchor: '',
    tone: 'Paper',
    width: 'Full',
    align: 'Left',
    art: 'None',
    gap: 24,
    ...overrides,
  }
}
const fresh = () => ({
  accent: '#ffbba4',
  paper: '#fff8eb',
  ink: '#232135',
  font: 'Sans',
  pages: [{ name: 'Home', path: '/', blocks: [] }],
})
const starter = fresh()
starter.pages[0].blocks = [
  make('Menu'),
  make('Hero', { tone: 'Accent', gap: 52, art: 'Bloom' }),
  make('Heading', { title: 'Selected work', anchor: 'work' }),
  make('Card', {
    width: 'Half',
    tone: 'Ink',
    title: '01   /   Kumo',
    body: 'A home for independent artists.',
  }),
  make('Card', {
    width: 'Half',
    tone: 'Tint',
    title: '02   /   Yoru',
    body: 'A playground for creative coding.',
  }),
  make('FAQ', { title: 'Can we work together?', body: 'Send a note to hello@example.com.' }),
  make('Footer', { tone: 'Ink' }),
]
starter.pages.push({
  name: 'About',
  path: '/about',
  blocks: [
    make('Menu'),
    make('Hero', { title: 'Small team. Big ideas.', tone: 'Tint' }),
    make('Button', { title: 'See our work' }),
    make('Footer', { url: '/about#top' }),
  ],
})

const key = 'shiori.designer.v1'
const color = /^#[0-9a-f]{6}$/i
const anchor = /^[a-z][a-z0-9-]{0,48}$/
function validate(s) {
  function check(ok) {
    if (!ok) throw Error('Invalid project')
  }
  check([s.ink, s.paper, s.accent].every((v) => typeof v === 'string' && color.test(v)))
  check(['Sans', 'Serif', 'Mono'].includes(s.font))
  check(Array.isArray(s.pages) && s.pages.length && s.pages.length <= 24)
  const paths = new Set()
  s.pages.forEach((p, i) => {
    check(typeof p.name === 'string' && p.name.length <= 80 && typeof p.path === 'string')
    check((i ? /^\/[a-z][a-z0-9-]{0,48}$/.test(p.path) : p.path === '/') && !paths.has(p.path))
    paths.add(p.path)
    check(Array.isArray(p.blocks) && p.blocks.length <= 100)
    for (const b of p.blocks) {
      check(Object.hasOwn(types, b.kind) && typeof b.kind === 'string' && tones.includes(b.tone))
      if (b.art === undefined) b.art = 'None'
      check(artwork.includes(b.art))
      check(
        widths.includes(b.width) &&
          alignments.includes(b.align) &&
          Number.isInteger(b.gap) &&
          b.gap >= 0 &&
          b.gap <= 100,
      )
      for (const field of ['title', 'body', 'url', 'anchor'])
        check(typeof b[field] === 'string' && b[field].length <= 1500)
    }
  })
  return s
}
let site = starter,
  pageIndex = 0,
  selected = 1
try {
  const saved = localStorage.getItem(key)
  if (saved) {
    site = validate(JSON.parse(saved))
    selected = 0
  }
} catch {
  $('#status').textContent = 'Local save unavailable'
}
const page = () => site.pages[pageIndex]
const blocks = () => page().blocks
const current = () => blocks()[selected]
const past = [],
  future = []
const snapshot = () => JSON.stringify([site, pageIndex, selected])
function remember() {
  past.push(snapshot())
  if (past.length > 50) past.shift()
  future.length = 0
}
function historyStep(from, to) {
  if (!from.length) return
  to.push(snapshot())
  ;[site, pageIndex, selected] = JSON.parse(from.pop())
  draw()
}
function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(site))
    $('#status').textContent = 'Saved locally'
  } catch {
    $('#status').textContent = 'Save JSON to keep changes'
  }
  $('#undo').disabled = !past.length
  $('#redo').disabled = !future.length
}

const styles = `
.site {display:grid;grid-template-columns:repeat(6,minmax(0,1fr));font:16px/1.55 var(--font);color:var(--ink);background:var(--paper);overflow-wrap:anywhere;align-content:start}
.site * {box-sizing:border-box}
.site .block {grid-column:span 6;min-width:0;background:var(--paper);color:var(--ink);padding:var(--gap) min(6%,60px);text-align:var(--align)}
.site .Half {grid-column:span 3}
.site .Third {grid-column:span 2}
.site .bloom{display:flex;align-items:center;gap:4%}
.site .bloom .hero-art{min-width:0;flex:1}
.site .bloom::after{content:"";flex:0 0 29%;aspect-ratio:1;transform:rotate(12deg);background:
radial-gradient(circle at center, var(--accent) 0 11%,currentColor 11.4% 14%,transparent 14.4%),
radial-gradient(ellipse 20% 29% at 50% 29%,currentColor 99%,transparent),
radial-gradient(ellipse 20% 29% at 50% 71%,currentColor 99%,transparent),
radial-gradient(ellipse 29% 20% at 29% 50%,currentColor 99%,transparent),
radial-gradient(ellipse 29% 20% at 71% 50%,currentColor 99%,transparent)}
.site nav strong::before{content:"";display:inline-block;width:.78em;height:.78em;background:currentColor;border-radius:4px;transform:rotate(45deg);margin-right:10px}
.site nav div{display:flex;gap:14px;flex-wrap:wrap}
.site nav a[aria-current]{text-decoration-thickness:3px;text-underline-offset:6px}
.site .callout{border-left:4px solid currentColor;padding:12px 20px}
.site .testimonial {border:1px solid currentColor;border-radius:16px;margin:0;padding:16px}
.site .testimonial figcaption{margin-top:12px;font-style:italic}
.site .price{font-size:1.75em;font-weight:650}
.site .contact{display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.site .Tint {background:color-mix(in srgb,var(--accent) 25%,var(--paper))}
.site .Ink {background:var(--ink);color:var(--paper)}
.site .Accent {background:var(--accent)}
.site :is(h1,h2,h3,p,pre,blockquote){margin:0;color:inherit;white-space:pre-wrap}
.site h1 {font-size:clamp(34px,7cqw,84px);line-height:1.04;letter-spacing:-.055em}
.site h2 {font-size:clamp(22px,4cqw,42px);line-height:1.2;letter-spacing:-.04em;text-transform:none}
.site h3 {font-size:1.45em}
.site p {font-size:1em}
.site :is(h1,h3,summary)+p {margin-top:12px}
.site nav,.site footer {display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.site nav strong {font-size:1.4em;letter-spacing:-.04em}
.site a {color:inherit;text-underline-offset:4px}
.site .cta,.site .pill {display:inline-block;padding:10px 20px;border-radius:32px}
.site .cta {background:var(--ink);color:var(--paper);text-decoration:none;font-weight:bold}
.site .Ink .cta {background:var(--accent);color:var(--ink)}
.site .pill {border:1px solid;font-size:.85em;padding:4px 12px}
.site img {display:block;width:100%;height:auto;border-radius:12px}
.site summary {cursor:pointer;font-weight:bold}
.site blockquote {font-size:1.6em;font-style:italic}
.site hr {border:none;border-top:1px solid currentColor}
.site pre {font-size:.9em}
@container(max-width:540px){.site .Half,.site .Third{grid-column:span 6}.site .bloom::after{display:none}}
`
const sheet = document.createElement('style')
sheet.textContent = styles
document.head.append(sheet)
function theme() {
  const font = { Sans: 'system-ui,sans-serif', Serif: 'Georgia,serif', Mono: 'monospace' }[site.font]
  return `--ink:${site.ink};--paper:${site.paper};--accent:${site.accent};--font:${font}`
}
const escapeHTML = (value) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
function safeUrl(url, image = false) {
  if (/^https:\/\/[^\s\\]+$/i.test(url)) return url
  if (!image && /^(?:\/(?![\/\\])|#|mailto:|tel:)[^\s\\]*$/i.test(url)) return url
  return image ? '' : '#'
}
// A closed set of templates feeds the browser and the FREAK emitter.
// Only text and validated URLs are substituted, never raw markup.
const templates = {
  Menu: '<nav><strong>~title~</strong><div>~links~</div></nav>',
  Callout: '<aside class="callout"><strong>~title~</strong><p>~detail~</p></aside>',
  Contact: '<div class="contact"><strong>~title~</strong><a class="cta" href="~url~">~detail~</a></div>',
  Price: '<strong>~title~</strong><p class="price">~detail~</p>',
  Testimonial: '<figure class="testimonial"><p>~title~</p><figcaption>~detail~</figcaption></figure>',
  Navbar: '<nav><strong>~title~</strong><a href="~url~">~detail~</a></nav>',
  Footer: '<footer><strong>~title~</strong><a href="~url~">~detail~</a></footer>',
  Hero: '<div class="hero-art"><h1>~title~</h1><p>~detail~</p></div>',
  Heading: '<h2>~title~</h2>',
  Card: '<h3>~title~</h3><p>~detail~</p>',
  Text: '<p>~title~</p>',
  Button: '<a class="cta" href="~url~">~title~</a>',
  Image: '<img src="~url~" alt="~title~" referrerpolicy="no-referrer">',
  Quote: '<blockquote>~title~</blockquote><cite>~detail~</cite>',
  FAQ: '<details><summary>~title~</summary><p>~detail~</p></details>',
  Metric: '<h2>~title~</h2><p>~detail~</p>',
  Badge: '<span class="pill">~title~</span>',
  Code: '<pre><code>~title~</code></pre>',
  Divider: '<hr>',
  Spacer: '',
}
// Menu markup comes only from validated project paths and escaped page titles.
function menuLinks(p) {
  return site.pages
    .map(
      (other) =>
        `<a href="${other.path}"${other === p ? ' aria-current="page"' : ''}>${escapeHTML(other.name)}</a>`,
    )
    .join('')
}
function properties(b, p) {
  const url = safeUrl(b.url, b.kind === 'Image')
  const kind = b.kind === 'Image' && !url ? 'Text' : b.kind
  const values = { title: b.title, detail: b.body, url }
  if (kind === 'Menu') values.links = menuLinks(p)
  const id = anchor.test(b.anchor) && b.anchor !== 'top' ? ` id="${b.anchor}"` : ''
  const art = b.kind === 'Hero' && b.art === 'Bloom' ? ' bloom' : ''
  const start = `<div${id} class="block ${b.width} ${b.tone}${art}" style="--gap:${b.gap}px;--align:${b.align.toLowerCase()}">`
  return { start, kind, values }
}
function blockHTML(b, p) {
  const { start, kind, values } = properties(b, p)
  const body = templates[kind].replace(/~(\w+)~/g, (_, name) =>
    name === 'links' ? values.links : escapeHTML(values[name]),
  )
  return start + body + '</div>'
}

function siteCSS() {
  return `body{margin:0;container-type:inline-size;background:${site.paper}}\n${styles}`
}
function headParts(p) {
  return [
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHTML(p.name)}</title>`,
    `<body id="top"><main class="site" style="${theme()}">`,
  ]
}

// FREAK interpolates braces inside quoted words. Escape after HTML serialization.
function literal(text) {
  return JSON.stringify(text.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')).replace(/[{}]/g, '\\$&')
}
function component(kind) {
  const fragments = templates[kind].split('~')
  const params = fragments.filter((_, i) => i % 2)
  const name = 'site_' + kind.toLowerCase()
  const expression = fragments
    .map((part, i) => (i % 2 ? (part === 'links' ? part : `escape_text(${part})`) : literal(part)))
    .join(' + ')
  const signature = params.map((param) => param + ': word').join(', ')
  return {
    name,
    params,
    source: `task ${name}(${signature}) -> word {
    give back ${expression}
}`,
  }
}
function generate() {
  const used = new Map()
  const pages = site.pages.map((p, i) => {
    const lines = []
    const append = (expr) => lines.push(`    word_builder::append(out, ${expr})`)
    const [head, body] = headParts(p)
    append(literal(head + '<style>'))
    append('stylesheet()')
    append(literal('</style></head>' + body))
    for (const block of p.blocks) {
      const { start, kind, values } = properties(block, p)
      const task = component(kind)
      used.set(kind, task.source)
      const args = task.params.map((key) => literal(values[key])).join(', ')
      append(literal(start))
      append(`${task.name}(${args})`)
      append(literal('</div>'))
    }
    append(literal('</main></body></html>'))
    return `task page_${i}() -> word {
    pilot out = word_builder::new()
${lines.join('\n')}
    give back word_builder::finish(out)
}`
  })
  const routes = site.pages.map((p, i) => `        "${p.path}" -> { give back page_${i}() }`)
  return `-- Generated by Shiori. Run with FREAK 0.16.1.
use std::http_server::{http_bind, http_server_status, http_server_error, http_next_request, http_request_status, http_request_path, http_response_status, http_response_header, http_send_text, http_request_release, http_close}

task escape_text(value: word) -> word {
    give back value.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace(${literal('"')}, "&quot;")
}

task stylesheet() -> word {
    pilot out = word_builder::new()
${siteCSS()
  .trim()
  .split('\n')
  .map((line) => '    word_builder::append(out, ' + literal(line) + ')')
  .join('\n')}
    give back word_builder::finish(out)
}

${[...used.values()].join('\n\n')}

${pages.join('\n\n')}

task render(path: word) -> word {
    when path {
${routes.join('\n')}
        _ -> { give back "" }
    }
}

task main() {
    pilot server = http_bind("127.0.0.1", 8128, 0)
    if http_server_status(server) != 0 {
        say http_server_error(server)
        http_close(server)
        process::exit(1)
    }
    say "Serving http://127.0.0.1:8128"
    pilot mut running = true
    repeat while running {
        pilot request = http_next_request(server)
        if http_request_status(request) == 0 {
            pilot html = render(http_request_path(request))
            if html == "" {
                pilot status = http_response_status(request, 404)
                pilot sent = http_send_text(request, "Page not found")
            } else {
                pilot header = http_response_header(request, "Content-Type", "text/html; charset=utf-8")
                pilot sent = http_send_text(request, html)
            }
        }
        if http_request_status(request) == 503 { running = false }
        http_request_release(request)
    }
    http_close(server)
}
`
}

const canvas = $('#canvas')
function paint() {
  if (!$('#layers').hidden) drawLayers()
  canvas.style.cssText = theme()
  $('#path').textContent = page().path
  canvas.innerHTML = blocks()
    .map((b) => blockHTML(b, page()))
    .join('')
  if ($('#live').open) $('#source').textContent = generate()
  Array.from(canvas.children).forEach((el, i) => {
    // Page anchors only belong in the preview and exported document.
    el.removeAttribute('id')
    el.dataset.kind = blocks()[i].kind
    el.classList.toggle('selected', i === selected)
    el.tabIndex = 0
    el.setAttribute('role', 'button')
    el.setAttribute('aria-label', 'Edit ' + blocks()[i].kind + ' ' + (i + 1))
    el.querySelectorAll('a,summary').forEach((child) => (child.tabIndex = -1))
    el.onclick = (event) => {
      event.preventDefault()
      selected = i
      draw()
    }
    el.onkeydown = (event) => {
      if (['Enter', ' '].includes(event.key)) {
        event.preventDefault()
        selected = i
        draw()
        $('#fields :is(input,textarea,select)').focus()
      }
    }
    draggable(el, { index: i })
  })
}
function control(container, model, prop, label, kind = 'text') {
  const group = document.createElement('label')
  group.textContent = label
  const el = document.createElement(
    Array.isArray(kind) ? 'select' : kind === 'textarea' ? 'textarea' : 'input',
  )
  if (Array.isArray(kind)) kind.forEach((item) => el.add(new Option(item, item)))
  else if (kind !== 'textarea') el.type = kind
  el.value = model[prop]
  if (el.tagName !== 'SELECT') el.maxLength = prop === 'anchor' ? 49 : 1500
  if (prop === 'anchor') el.pattern = '(?!top$)[a-z][a-z0-9\\-]{0,48}'
  let started = false
  el.onblur = () => {
    started = false
  }
  el.oninput = () => {
    if (!started) remember()
    started = el.tagName !== 'SELECT'
    model[prop] = kind === 'range' ? Number(el.value) : el.value
    paint()
    persist()
  }
  group.append(el)
  container.append(group)
  return el
}
function draw() {
  $('#pages').replaceChildren(...site.pages.map((p, i) => new Option(p.name, i)))
  $('#pages').value = pageIndex
  $('#destinations').replaceChildren(...site.pages.map((p) => new Option(p.name, p.path)))
  $('#removePage').disabled = pageIndex === 0
  $('#addPage').disabled = site.pages.length >= 24
  const themePanel = $('#theme'),
    fields = $('#fields'),
    b = current()
  themePanel.replaceChildren()
  fields.replaceChildren()
  for (const name of ['accent', 'paper', 'ink'])
    control(themePanel, site, name, name[0].toUpperCase() + name.slice(1), 'color')
  control(themePanel, site, 'font', 'Font', ['Sans', 'Serif', 'Mono'])
  $('#selected').textContent = b ? b.kind + ' · Properties' : 'Choose a block'
  $('#tools').hidden = !b
  if (b) {
    const type = types[b.kind]
    if (b.kind === 'Menu') {
      const hint = document.createElement('p')
      hint.textContent = 'This menu links to every page automatically.'
      fields.append(hint)
    }
    if (type.length > 1)
      control(fields, b, 'title', b.kind === 'Image' ? 'Alt text' : 'Text', 'textarea')
    if (type.length > 2 && b.kind !== 'Button' && b.kind !== 'Image')
      control(
        fields,
        b,
        'body',
        ['Navbar', 'Footer', 'Contact'].includes(b.kind) ? 'Link label' : 'Detail',
        'textarea',
      )
    if (type.length > 3) {
      const url = control(
        fields,
        b,
        'url',
        b.kind === 'Image' ? 'Image URL (HTTPS)' : 'Link · /path, #id, HTTPS, mailto or tel',
      )
      if (b.kind !== 'Image') url.setAttribute('list', 'destinations')
      const validateURL = () =>
        url.setCustomValidity(
          safeUrl(url.value, b.kind === 'Image') !== url.value ? 'Unsupported address' : '',
        )
      url.addEventListener('input', validateURL)
      validateURL()
    }
    if (b.kind === 'Hero') control(fields, b, 'art', 'Artwork', artwork)
    control(fields, b, 'tone', 'Surface', tones)
    control(fields, b, 'width', 'Width', widths)
    control(fields, b, 'align', 'Alignment', alignments)
    control(fields, b, 'gap', 'Vertical padding', 'range')
    control(fields, b, 'anchor', 'Anchor ID · lowercase, e.g. work')
    $('#up').disabled = selected === 0
    $('#down').disabled = selected === blocks().length - 1
  }
  paint()
  persist()
}
function showLayers(active) {
  $('#library').hidden = active
  $('#layers').hidden = !active
  $('#showBlocks').setAttribute('aria-pressed', !active)
  $('#showLayers').setAttribute('aria-pressed', active)
  if (active) drawLayers()
}
$('#showLayers').onclick = () => showLayers(true)
$('#showBlocks').onclick = () => showLayers(false)
function drawLayers() {
  const layers = $('#layers')
  layers.replaceChildren()
  if (!blocks().length) layers.textContent = 'Choose Blocks to add your first layer.'
  blocks().forEach((b, index) => {
    const row = document.createElement('button')
    row.textContent = index + 1 + ' · ' + b.kind + (b.title ? ' — ' + b.title : '')
    row.setAttribute('aria-pressed', index === selected)
    row.dataset.index = index
    row.onclick = () => {
      selected = index
      draw()
      canvas.children[index].scrollIntoView({ block: 'center' })
      layers.children[index].focus({ preventScroll: true })
    }
    draggable(row, { index })
    layers.append(row)
  })
}
let dragging = null
function clearDrop() {
  document
    .querySelectorAll('#canvas .before,#canvas .after,#layers .before,#layers .after')
    .forEach((el) => el.classList.remove('before', 'after'))
}
function draggable(el, item) {
  el.draggable = true
  el.ondragstart = (e) => {
    dragging = item
    e.dataTransfer.effectAllowed = item.kind ? 'copy' : 'move'
    e.dataTransfer.setData('text/plain', item.kind || 'block')
  }
  el.ondragend = () => {
    dragging = null
    clearDrop()
  }
  // Long press to pick up a block without taking over normal page scrolling.
  let timer
  function cancel() {
    clearTimeout(timer)
    if (dragging === item) {
      dragging = null
      el.classList.remove('moving')
      clearDrop()
    }
  }
  el.addEventListener(
    'touchstart',
    (event) => {
      cancel()
      if (event.touches.length !== 1) return
      timer = setTimeout(() => {
        dragging = item
        el.classList.add('moving')
      }, 350)
    },
    { passive: true },
  )
  function touchPoint(touch) {
    const target = document.elementFromPoint(touch.clientX, touch.clientY)
    clearDrop()
    if (target && (canvas.contains(target) || $('#layers').contains(target))) {
      return dropPoint({ target, clientX: touch.clientX, clientY: touch.clientY })
    }
  }
  el.addEventListener(
    'touchmove',
    (event) => {
      clearTimeout(timer)
      if (dragging !== item) return
      event.preventDefault()
      const touch = event.touches[0]
      const rect = $('#workspace').getBoundingClientRect()
      if (touch.clientY < rect.top + 32) $('#workspace').scrollTop -= 10
      if (touch.clientY > rect.bottom - 32) $('#workspace').scrollTop += 10
      touchPoint(touch)
    },
    { passive: false },
  )
  el.addEventListener('touchcancel', cancel)
  el.addEventListener(
    'touchend',
    (event) => {
      if (dragging !== item) {
        cancel()
        return
      }
      event.preventDefault()
      const pos = touchPoint(event.changedTouches[0])
      cancel()
      if (pos !== undefined) insert(item, pos)
    },
    { passive: false },
  )
}
function insert(item, pos) {
  if (item.kind && blocks().length >= 100) return alert('Limit of 100 blocks per page')
  remember()
  const block = item.kind ? make(item.kind) : blocks().splice(item.index, 1)[0]
  if (item.index < pos) pos--
  blocks().splice(pos, 0, block)
  selected = pos
  draw()
  canvas.children[selected].scrollIntoView({ block: 'nearest' })
}
function dropPoint(e) {
  const row = e.target.closest('#layers button')
  if (row) {
    const rect = row.getBoundingClientRect()
    const after = e.clientY > rect.top + rect.height / 2
    row.classList.add(after ? 'after' : 'before')
    return Number(row.dataset.index) + Number(after)
  }
  const el = e.target.closest('.block')
  if (!el) return blocks().length
  const rect = el.getBoundingClientRect()
  const after = el.classList.contains('Full')
    ? e.clientY > rect.top + rect.height / 2
    : e.clientX > rect.left + rect.width / 2
  el.classList.add(after ? 'after' : 'before')
  return Array.from(canvas.children).indexOf(el) + Number(after)
}
for (const target of [canvas, $('#layers')]) {
  target.ondragover = (e) => {
    if (!dragging) return
    e.preventDefault()
    clearDrop()
    dropPoint(e)
  }
  target.ondragleave = clearDrop
  target.ondrop = (e) => {
    e.preventDefault()
    if (dragging) insert(dragging, dropPoint(e))
    dragging = null
    clearDrop()
  }
}
for (const [kind, [icon]] of Object.entries(types)) {
  const btn = document.createElement('button')
  const symbol = document.createElement('b')
  symbol.setAttribute('aria-hidden', 'true')
  symbol.textContent = icon
  btn.append(symbol, kind)
  btn.onclick = () => insert({ kind }, Math.min(selected + 1, blocks().length))
  draggable(btn, { kind })
  $('#palette').append(btn)
}
$('#up').onclick = () => insert({ index: selected }, selected - 1)
$('#down').onclick = () => insert({ index: selected }, selected + 2)
$('#clone').onclick = () => {
  if (blocks().length >= 100) return alert('Limit of 100 blocks per page')
  remember()
  const copy = { ...current(), anchor: '' }
  blocks().splice(++selected, 0, copy)
  draw()
}
$('#remove').onclick = () => {
  remember()
  blocks().splice(selected, 1)
  selected = Math.max(0, Math.min(selected, blocks().length - 1))
  draw()
}
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input,textarea,select') || $('dialog[open]')) return
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault()
    if (e.shiftKey) historyStep(future, past)
    else historyStep(past, future)
  }
})
$('#undo').onclick = () => historyStep(past, future)
$('#redo').onclick = () => historyStep(future, past)
$('#pages').onchange = (e) => {
  pageIndex = Number(e.target.value)
  selected = 0
  draw()
}
function namePage(add) {
  const name = prompt('Page title', add ? '' : page().name)?.trim()
  if (!name) return
  if (name.length > 80) return alert('Use at most 80 characters')
  if (add) {
    const path =
      '/' +
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
    if (!anchor.test(path.slice(1)) || site.pages.some((p) => p.path === path))
      return alert('Use a unique short name starting with a letter')
    remember()
    pageIndex = site.pages.push({ name, path, blocks: [] }) - 1
    selected = 0
  } else {
    remember()
    page().name = name
  }
  draw()
}
$('#addPage').onclick = () => namePage(true)
$('#rename').onclick = () => namePage(false)
$('#removePage').onclick = () => {
  if (pageIndex && confirm('Delete this page?')) {
    remember()
    site.pages.splice(pageIndex, 1)
    selected = pageIndex = 0
    draw()
  }
}
function replaceSite(data) {
  remember()
  site = data
  selected = pageIndex = 0
  draw()
}
$('#blank').onclick = () => {
  if (confirm('Start a new site? Save JSON first to keep a backup.')) replaceSite(fresh())
}
function device(phone) {
  canvas.classList.toggle('phone', phone)
  $('#mobile').setAttribute('aria-pressed', phone)
  $('#fit').setAttribute('aria-pressed', !phone)
}
$('#mobile').onclick = () => device(true)
$('#fit').onclick = () => device(false)
function showPage(p, hash = '') {
  const frame = $('#viewer iframe')
  const [head, body] = headParts(p)
  $('#previewPath').textContent = p.path
  frame.onload = () => {
    const doc = frame.contentDocument
    if (!doc) return
    doc.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') $('#viewer').close()
    })
    if (hash) doc.getElementById(hash)?.scrollIntoView()
    doc.addEventListener('click', (event) => {
      const link = event.target.closest('a')
      if (!link) return
      event.preventDefault()
      const href = link.getAttribute('href')
      const [path, id] = href.split('#')
      const next = path ? site.pages.find((item) => item.path === path.split('?')[0]) : p
      if (next) showPage(next, id)
      else $('#previewPath').textContent = path.startsWith('/') ? 'Page not found' : href
    })
  }
  frame.srcdoc = [
    head,
    '<style>',
    siteCSS(),
    '</style></head>',
    body,
    ...p.blocks.map((b) => blockHTML(b, p)),
    '</main></body></html>',
  ].join('')
}
$('#preview').onclick = () => {
  $('#viewer iframe').style.maxWidth = canvas.classList.contains('phone') ? '375px' : '100%'
  showPage(page())
  $('#viewer').showModal()
}
function save(name, data) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([data], { type: 'text/plain;charset=utf-8' }))
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}
$('#save').onclick = () => save('shiori.json', JSON.stringify(site, null, 2))
$('#load').onclick = () => $('#file').click()
$('#file').onchange = async (e) => {
  const file = e.target.files[0]
  if (!file) return
  e.target.value = ''
  try {
    if (file.size > 16000000) throw Error()
    const parsed = validate(JSON.parse(await file.text()))
    if (confirm('Replace the current site with this project?')) replaceSite(parsed)
  } catch {
    alert('Cannot import this project. Check the file and version.')
  }
}
$('#live').ontoggle = () => {
  if ($('#live').open) $('#source').textContent = generate()
}
$('#export').onclick = () => {
  $('#copy').textContent = 'Copy code'
  $('#code').value = generate()
  $('#output').showModal()
}
$('#download').onclick = () => save('main.fk', $('#code').value)
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('#code').value)
    $('#copy').textContent = 'Copied'
  } catch {
    $('#code').select()
    $('#copy').textContent = 'Press Ctrl/Cmd+C'
  }
}
draw()
