'use strict'
// A page owns typed slots. Wires and events are data, never expressions supplied
// by a visitor or imported project. Preview and the FREAK emitter use the same plan.
const Blueprint = (() => {
  const controls = {
    Stepper: ['±', 'Seats', 'number'],
    Readout: ['#', 'Total seats', 'number'],
    Goal: ['◴', 'Group goal', 'number'],
    Toggle: ['◐', 'Show details', 'flag'],
    Check: ['✓', 'Include a guest', 'flag'],
    Status: ['●', 'Guest added', 'flag', 'No guest yet'],
    LiveField: ['Aa', 'Your name', 'text', 'Type your name'],
    Mirror: ['↳', 'Welcome, ', 'text', 'guest'],
  }
  const ops = {
    Add: 'number',
    Subtract: 'number',
    Reset: 'number',
    Toggle: 'flag',
    'Turn on': 'flag',
    'Turn off': 'flag',
    'Only if on': 'flag',
    'Only if off': 'flag',
    'Set text': 'text',
    'Copy text': 'text',
    'Clear text': 'text',
    'HTTP GET': 'text',
    'HTTP POST': 'text',
    'Postgres append': 'text',
    'Postgres latest': 'text',
  }
  const connections = ['HTTP GET', 'HTTP POST', 'Postgres append', 'Postgres latest']
  const withInput = ['Copy text', 'HTTP POST', 'Postgres append']
  const names = { number: 'count', flag: 'details', text: 'name' }
  const identifier = /^[a-z][a-z0-9_]{0,31}$/
  const choices = ['Always', 'When on', 'When off']
  const canTrigger = (b) => b?.kind === 'Button' || b?.kind === 'LiveField'
  const eventKind = (b) => (b.kind === 'LiveField' ? 'Enter' : 'Click')
  const type = (b) => controls[b.kind]?.[2]
  const binding = (b) => b.binding || names[type(b)]
  const isLive = (b) => Boolean(type(b) || b.flow?.length || (b.visibility && b.visibility !== 'Always'))
  const livePage = (p) => p.blocks.some(isLive)
  const enabled = () => site.pages.some(livePage)
  const slot = (t, key) => t + '_' + key
  const channel = (b) => slot(type(b), binding(b))
  const watched = (b) => slot('flag', b.watch || names.flag)
  const conditional = (b) => b.visibility && b.visibility !== 'Always'
  const operations = () => site.pages.flatMap((p) => p.blocks.flatMap((b) => b.flow || []))
  const needsDB = () => operations().some((s) => s.op.startsWith('Postgres'))
  const needsHTTP = () => operations().some((s) => s.op.startsWith('HTTP'))
  function runtimePins() {
    if (!enabled()) return []
    const pins = { kamishibai: '0.3.0', akuma: '0.10.1', hyakki: '0.1.0' }
    if (needsDB()) pins.zou = '0.5.1'
    return Object.entries(pins).map(([name, version]) => ({ name, version }))
  }
  function conflicts() {
    return runtimePins().filter((pin) =>
      (site.dependencies || []).some((d) => d.name === pin.name && d.version !== pin.version),
    )
  }
  function pins() {
    const manual = site.dependencies || []
    return [...manual, ...runtimePins().filter((pin) => !manual.some((d) => d.name === pin.name))]
  }

  function newStep(op) {
    const remote = connections.includes(op)
    return {
      op,
      key: remote ? 'result' : names[ops[op]],
      ...(withInput.includes(op) && { from: 'name' }),
      ...(['Add', 'Subtract'].includes(op) && { amount: 1 }),
      ...(op === 'Set text' && { value: 'Saved' }),
      ...(remote && { connector: op.startsWith('HTTP') ? 'service' : 'notes', sample: 'Sample response' }),
    }
  }
  function validate(b, check) {
    const id = (v) => typeof v === 'string' && identifier.test(v)
    const text = (v) => typeof v === 'string' && v.length <= 500
    if (b.binding !== undefined) check(type(b) && id(b.binding))
    if (b.watch !== undefined) check(id(b.watch))
    if (b.visibility !== undefined) check(choices.includes(b.visibility))
    if (b.flow === undefined) return
    check(canTrigger(b) && Array.isArray(b.flow) && b.flow.length <= 16)
    for (const step of b.flow) {
      check(step && typeof step.op === 'string' && Object.hasOwn(ops, step.op) && id(step.key))
      const schema = newStep(step.op)
      check(Object.keys(step).every((key) => Object.hasOwn(schema, key)))
      if ('from' in schema) check(id(step.from))
      if ('amount' in schema) check(Number.isInteger(step.amount) && step.amount >= 1 && step.amount <= 1000)
      if ('value' in schema) check(text(step.value))
      if ('connector' in schema) check(id(step.connector) && text(step.sample))
    }
  }
  function copySettings(b, result) {
    for (const k of ['binding', 'visibility', 'watch', 'flow']) if (Object.hasOwn(b, k)) result[k] = b[k]
    return result
  }

  // An entry in this list is one real Kamishibai cue.
  function events(b) {
    if (canTrigger(b) && b.flow?.length) return { press: b.flow }
    if (b.kind === 'Stepper')
      return {
        minus: [{ op: 'Subtract', key: binding(b), amount: 1 }],
        plus: [{ op: 'Add', key: binding(b), amount: 1 }],
      }
    if (b.kind === 'Toggle') return { toggle: [{ op: 'Toggle', key: binding(b) }] }
    return {}
  }
  // The tree is shared by the design canvas, preview and server. 'event',
  // 'field' and 'read' become native cues, bindings and escaped text on export.
  function tree(b) {
    const key = channel(b)
    const button = (event, text, label) => ['button', { type: 'button', event, 'aria-label': label }, text]
    const output = (read) => ['output', { 'aria-live': 'polite', read }]
    switch (b.kind) {
      case 'Button':
        return ['button', { type: 'button', class: 'cta', event: 'press' }, b.title]
      case 'Stepper':
        return [
          'div',
          { class: 'wire-step' },
          ['strong', {}, b.title],
          [
            'div',
            {},
            button('minus', '−', 'Decrease ' + b.title),
            output('number'),
            button('plus', '+', 'Increase ' + b.title),
          ],
        ]
      case 'Readout':
        return ['div', { class: 'wire-count' }, ['span', {}, b.title], output('number')]
      case 'Goal':
        return [
          'div',
          { class: 'wire-goal' },
          ['strong', {}, b.title],
          ['progress', { max: '100', meter: key, 'aria-label': b.title }],
          output('percent'),
        ]
      case 'Toggle':
        return ['button', { type: 'button', class: 'wire-toggle', pressed: key, event: 'toggle' }, b.title]
      case 'Check':
        return ['label', { class: 'wire-check' }, ['input', { type: 'checkbox', field: key }], b.title]
      case 'Status':
        return output('flag')
      case 'LiveField':
        return [
          'label',
          { class: 'wire-field' },
          b.title,
          [
            'input',
            {
              type: 'text',
              placeholder: b.body,
              maxlength: '500',
              field: key,
              ...(b.flow?.length && { submit: 'press' }),
            },
          ],
        ]
      case 'Mirror':
        return output('text')
    }
  }
  function value(b, read, v) {
    if (read === 'flag') return v ? b.title : b.body
    if (read === 'text') return b.title + (v || b.body)
    return String(v || 0) + (read === 'percent' ? ' / 100' : '')
  }
  function markup(b) {
    const encode = (item) => {
      if (typeof item === 'string') return escapeHTML(item)
      const [tag, attrs, ...children] = item
      const attributes = Object.entries(attrs)
        .map(([k, v]) => {
          if (k === 'pressed') return ' aria-pressed="false"'
          if (k === 'meter') return ' value="0"'
          const name = ['read', 'field', 'event', 'submit'].includes(k) ? 'data-wire-' + k : k
          return ' ' + name + '="' + escapeHTML(v) + '"'
        })
        .join('')
      const content = attrs.read ? escapeHTML(value(b, attrs.read)) : children.map(encode).join('')
      return '<' + tag + attributes + '>' + (tag === 'input' ? '' : content + '</' + tag + '>')
    }
    return '<div class="wire">' + encode(tree(b)) + '</div>'
  }
  function preview(doc, p) {
    if (!livePage(p)) return
    const state = new Map()
    const rows = [...doc.querySelector('.site').children]
    const refresh = () =>
      p.blocks.forEach((b, i) => {
        const row = rows[i]
        if (conditional(b)) row.hidden = Boolean(state.get(watched(b))) !== (b.visibility === 'When on')
        if (!type(b)) return
        const v = state.get(channel(b))
        for (const node of row.querySelectorAll('[data-wire-read]'))
          node.textContent = value(b, node.dataset.wireRead, v)
        const field = row.querySelector('[data-wire-field]')
        if (field?.type === 'checkbox') field.checked = !!v
        else if (field && field.value !== (v || '')) field.value = v || ''
        if (b.kind === 'Toggle') row.querySelector('button').setAttribute('aria-pressed', !!v)
        if (b.kind === 'Goal') row.querySelector('progress').value = v || 0
      })
    for (const [i, b] of p.blocks.entries()) {
      const row = rows[i]
      const field = row.querySelector('[data-wire-field]')
      if (field)
        field.addEventListener(field.type === 'checkbox' ? 'change' : 'input', () => {
          state.set(channel(b), field.type === 'checkbox' ? field.checked : field.value)
          refresh()
        })
      for (const btn of row.querySelectorAll('[data-wire-event],[data-wire-submit]'))
        btn.addEventListener(btn.dataset.wireSubmit ? 'keydown' : 'click', (e) => {
          if (btn.dataset.wireSubmit && (e.key !== 'Enter' || e.isComposing)) return
          for (const s of events(b)[btn.dataset.wireSubmit || btn.dataset.wireEvent]) {
            const key = slot(ops[s.op], s.key),
              v = state.get(key)
            if ((s.op === 'Only if on' && !v) || (s.op === 'Only if off' && v)) break
            switch (s.op) {
              case 'Add':
                state.set(key, Math.min(999999, (v || 0) + s.amount))
                break
              case 'Subtract':
                state.set(key, Math.max(0, (v || 0) - s.amount))
                break
              case 'Reset':
                state.set(key, 0)
                break
              case 'Toggle':
                state.set(key, !v)
                break
              case 'Turn on':
                state.set(key, true)
                break
              case 'Turn off':
                state.set(key, false)
                break
              case 'Clear text':
                state.set(key, '')
                break
              case 'Copy text':
                state.set(key, state.get(slot('text', s.from)) || '')
                break
              case 'Set text':
                state.set(key, s.value)
                break
              default:
                if (connections.includes(s.op)) state.set(key, s.sample)
            }
          }
          refresh()
        })
    }
    refresh()
  }
  const css = `
.site .block[hidden]{display:none}
.site .wire {font:inherit;color:inherit;overflow-wrap:anywhere}
.site .wire :is(button,input){font:inherit;border:1px solid currentColor;border-radius:12px;padding:10px 16px;min-height:44px;max-width:100%;margin:0;color:inherit;background:transparent}
.site .wire button {cursor:pointer;font-weight:650;transition:background .15s ease}
.site .wire button:hover {background:color-mix(in srgb,currentColor 12%,transparent)}
.site .wire button:focus-visible,.site .wire input:focus-visible {outline:3px solid currentColor;outline-offset:3px}
.site .wire button.cta,.site .wire button[aria-pressed=true]{background:var(--ink);color:var(--paper)}
.site .Ink .wire button.cta,.site .Ink .wire button[aria-pressed=true]{background:var(--paper);color:var(--ink)}
.site .wire-toggle::before {content:'○';margin-right:8px}
.site .wire-toggle[aria-pressed=true]::before {content:'●'}
.site .wire :is(label,output){font:inherit;color:inherit;margin:0}
.site .wire output{font-variant-numeric:tabular-nums;font-weight:650}
.site .wire-step,.site .wire-step>div,.site .wire-check{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.site .wire-step {justify-content:space-between}
.site .wire-step button {width:44px;padding:0;border-radius:50%;font-size:1.35rem}
.site .wire-step output {font-size:1.6em}
.site .wire-count output {display:block;font-size:2.6rem;line-height:1.2}
.site .wire label {cursor:pointer}
.site .wire-check input {width:22px;min-height:22px;accent-color:var(--ink)}
.site .wire-field,.site .wire-goal {display:grid;gap:8px}
.site .wire-field input,.site .wire-goal progress {width:100%;min-width:0;accent-color:var(--ink)}
.site .wire-field input::placeholder {color:inherit;opacity:.72}
`

  // Fixed templates keep the exported .fk readable. Only operators choose endpoints
  // or credentials, using environment variables after inspecting the project.
  const schema = `CREATE TABLE IF NOT EXISTS public.shiori_notes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  note text NOT NULL CHECK (octet_length(note) <= 4096)
);
`
  const database = `
task database_note(setting: word, write_note: bool, message: word) -> WireResult {
    pilot dsn = process::env(setting)
    if dsn == "" { give back wire_error("Database not configured") }
    if message.length() > 4096 { give back wire_error("Note too long") }
    pilot db = zou_summon(dsn)
    if db.cursed() {
        db.close()
        give back wire_error("Database unavailable")
    }
    if write_note {
        pilot saved = db.ask1("insert into public.shiori_notes (note) values ($1::text) returning note", message)
        pilot mut stored = wire_error("Could not save note")
        if not saved.cursed() and saved.count() == 1 { stored = wire_success(saved.get(0, "note")) }
        saved.release()
        db.close()
        give back stored
    }
    pilot rows = db.ask0("select note from public.shiori_notes order by id desc limit 1")
    pilot mut answer = wire_success("")
    if rows.cursed() { answer = wire_error("Could not load note") }
    else if rows.count() > 0 { answer = wire_success(rows.get(0, "note")) }
    rows.release()
    db.close()
    give back answer
}
`
  const service = `
task service_request(setting: word, send: bool, message: word) -> WireResult {
    pilot url = process::env(setting)
    if not url.starts_with("https://") and not url.starts_with("http://127.0.0.1:") {
        give back wire_error("Service not configured")
    }
    if message.length() > 4096 { give back wire_error("Message too long") }
    -- No shell, no redirects or curlrc. Pass visitor input exclusively on stdin.
    pilot command = process::command_new("curl")
    process::command_arg(command, "--disable")
    process::command_arg(command, "--silent")
    process::command_arg(command, "--globoff")
    process::command_arg(command, "--proto")
    process::command_arg(command, "=http,https")
    process::command_arg(command, "--max-time")
    process::command_arg(command, "4")
    process::command_arg(command, "--max-filesize")
    process::command_arg(command, "4096")
    process::command_arg(command, "--write-out")
    process::command_arg(command, "%\\{http_code\\}")
    if send {
        process::command_arg(command, "--header")
        process::command_arg(command, "Content-Type: text/plain; charset=utf-8")
        process::command_arg(command, "--data-binary")
        process::command_arg(command, "@-")
        process::command_stdin_pipe(command)
        pilot queued = process::command_write(command, message)
        process::command_close_stdin(command)
        if queued != 0 {
            process::command_release(command)
            give back wire_error("Could not send message")
        }
    }
    process::command_arg(command, "--url")
    process::command_arg(command, url)
    pilot status = process::command_run(command, 5000, 4100, 1024)
    pilot good = status == 2 and process::command_exit_code(command) == 0
    pilot response = process::command_stdout(command)
    process::command_release(command)
    pilot size = response.length()
    if not good or size < 3 or size > 4099 { give back wire_error("Service failed") }
    if response.char_at(size - 3) != "2" { give back wire_error("Service failed") }
    give back wire_success(response.substring(0, size - 3))
}
`
  const resultType = `
shape WireResult {
    good: bool
    value: word
}

task wire_success(text: word) -> WireResult {
    give back WireResult { good: true, value: text }
}

task wire_error(text: word) -> WireResult {
    give back WireResult { good: false, value: text }
}
`
  const settingName = (s) =>
    'SHIORI_' + (s.op.startsWith('HTTP') ? 'SERVICE_' : 'DATABASE_') + s.connector.toUpperCase()
  function extraFiles() {
    if (!enabled()) return {}
    const env = new Set(
      operations()
        .filter((s) => connections.includes(s.op))
        .map(settingName),
    )
    const result = {
      'BLUEPRINTS.md': [
        '# Kamishibai application',
        '',
        'Open the loopback server on port 8128. Each tab and page starts with its own values. The Kamishibai client uses a same-origin WebSocket. Keep the listener local.',
        'This starter has no user authentication or authorization. Add access controls and rate limits before exposing it. A hidden control is not an authorization check.',
        'Inspect the generated FREAK and all actions before configuring connections. Clicking a button or pressing Enter in a field can write data. Successful steps run in order and cannot be rolled back by a later failure.',
        ...(!env.size ? [] : ['', '## Server environment', '', ...[...env].map((key) => '- ' + key)]),
        ...(needsHTTP()
          ? [
              '',
              'HTTP actions need curl on PATH. Set each service variable to an operator-approved HTTPS URL or http://127.0.0.1:PORT/path. Use a trusted gateway for service credentials. Never put secrets in a URL. GET and text/plain POST expect a successful 2xx UTF-8 text response of at most 4096 bytes. No redirects. Calls block the handler for up to five seconds.',
            ]
          : []),
        ...(needsDB()
          ? [
              '',
              'Each database variable is a Zou PostgreSQL connection string. Apply schema.sql manually in a dedicated database, then give a least-privilege app role the required SELECT and/or INSERT rights. Use verified TLS for remote databases. Configure connection and statement timeouts on the server. Append and latest use one shared table across visitors, so use only public notes.',
            ]
          : []),
        '',
      ].join('\n'),
    }
    if (needsDB()) result['schema.sql'] = schema
    return result
  }

  const getFlag = (key) => `hold_bool(k, ${literal(key)}, false)`
  const getCount = (key) => `hold_int(k, ${literal(key)}, 0)`
  const getText = (key) => `hold_word(k, ${literal(key)}, "")`
  const visible = (b) => (b.visibility === 'When off' ? 'not ' : '') + getFlag(watched(b))
  function emitStep(s, i) {
    const key = slot(ops[s.op], s.key),
      name = literal(key)
    const source = () => getText(slot('text', s.from))
    const store = (t, v) => `pilot updated_${i} = stir_${t}(k, ${name}, ${v})`
    switch (s.op) {
      case 'Only if on':
        return [`if not ${getFlag(key)} { give back }`]
      case 'Only if off':
        return [`if ${getFlag(key)} { give back }`]
      case 'Add':
      case 'Subtract':
        return [
          `pilot mut next_${i} = ${getCount(key)} ${s.op === 'Add' ? '+' : '-'} ${s.amount}`,
          `if next_${i} > 999999 { next_${i} = 999999 }`,
          `if next_${i} < 0 { next_${i} = 0 }`,
          store('int', 'next_' + i),
        ]
      case 'Reset':
        return [store('int', '0')]
      case 'Toggle':
        return [store('bool', 'not ' + getFlag(key))]
      case 'Turn on':
        return [store('bool', 'true')]
      case 'Turn off':
        return [store('bool', 'false')]
      case 'Clear text':
        return [store('word', '""')]
      case 'Copy text':
        return [store('word', source())]
      case 'Set text':
        return [store('word', literal(s.value))]
      default: {
        const fn = s.op.startsWith('HTTP') ? 'service_request' : 'database_note'
        const send = withInput.includes(s.op)
        return [
          `pilot response_${i} = ${fn}(${literal(settingName(s))}, ${send}, ${send ? source() : '""'})`,
          store('word', `response_${i}.value`),
          `if not response_${i}.good { give back }`,
        ]
      }
    }
  }
  function emitTree(b, item, eventName, lines) {
    if (typeof item === 'string') {
      lines.push(`ink(k, ${literal(item)})`)
      return
    }
    const [tag, attrs, ...children] = item
    lines.push(`el(k, "${tag}")`)
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'event') lines.push(`cue(k, "click", "${eventName}_${v}")`)
      else if (k === 'submit') lines.push(`cue_key(k, "Enter", "${eventName}_${v}")`)
      else if (k === 'field') lines.push(`${b.kind === 'Check' ? 'bind_check' : 'bind'}(k, ${literal(v)})`)
      else if (k === 'pressed')
        lines.push(
          `if ${getFlag(v)} { attr(k, "aria-pressed", "true") } else { attr(k, "aria-pressed", "false") }`,
        )
      else if (k === 'meter') lines.push(`attr(k, "value", word_from_int(${getCount(v)}))`)
      else if (k !== 'read') lines.push(`attr(k, "${k}", ${literal(v)})`)
    }
    const key = channel(b)
    if (attrs.read === 'flag')
      lines.push(`if ${getFlag(key)} { ink(k, ${literal(b.title)}) } else { ink(k, ${literal(b.body)}) }`)
    if (attrs.read === 'text')
      lines.push(
        `if ${getText(key)} == "" { ink(k, ${literal(b.title + b.body)}) } else { ink(k, ${literal(b.title)} + ${getText(key)}) }`,
      )
    if (['number', 'percent'].includes(attrs.read))
      lines.push(`ink(k, word_from_int(${getCount(key)})${attrs.read === 'percent' ? ' + " / 100"' : ''})`)
    for (const child of children) emitTree(b, child, eventName, lines)
    lines.push('shut(k)')
  }
  function emitPage(p, index) {
    const handlers = [],
      triggers = [],
      lines = []
    const task = (name, body) => `task ${name}(k: Koma) -> void {\n    ${body.join('\n    ')}\n}`
    lines.push(
      `stage_title(k, ${literal(p.seo || p.name)})`,
      'el(k, "main")',
      'attr(k, "id", "top")',
      `attr(k, "lang", ${literal(p.locale || 'en')})`,
      'cls(k, "site")',
      `attr(k, "style", ${literal(theme())})`,
    )
    p.blocks.forEach((b, i) => {
      const eventName = 'p' + index + '_b' + i
      for (const [event, steps] of Object.entries(events(b))) {
        const name = eventName + '_' + event
        handlers.push(task(name, steps.flatMap(emitStep)))
        triggers.push(`if cued(k, "${name}")${conditional(b) ? ' and ' + visible(b) : ''} { ${name}(k) }`)
      }
      const { attrs } = properties(b, p)
      lines.push('el(k, "div")')
      for (const [name, v] of Object.entries(attrs)) lines.push(`attr(k, "${name}", ${literal(v)})`)
      if (conditional(b))
        lines.push(
          `if ${b.visibility === 'When on' ? 'not ' : ''}${getFlag(watched(b))} { attr(k, "hidden", "hidden") }`,
        )
      if (type(b) || b.flow?.length) {
        lines.push('el(k, "div")', 'cls(k, "wire")')
        emitTree(b, tree(b), eventName, lines)
        lines.push('shut(k)')
      } else {
        // Only pre-escaped design-time templates enter ink_raw. State uses ink.
        lines.push(`ink_raw(k, ${literal(blockBody(b, p, exportLogo))})`)
      }
      lines.push('shut(k)')
    })
    return [...handlers, task('page_' + index, [...triggers, ...lines, 'shut(k)'])].join('\n\n')
  }
  function generateServer(smart, missing) {
    const sheets = stylePacks.filter((pack) => site.pages.some((p) => packsFor(p).includes(pack)))
    let head = site.pages.some(usesLogo) ? '<link rel="icon" type="image/png" href="' + exportLogo + '">' : ''
    const desc = site.pages[0].description
    if (desc && site.pages.every((p) => p.description === desc))
      head += '<meta name="description" content="' + escapeHTML(desc) + '">'
    return `-- Generated by Shiori. Install the accompanying Hangar project with FREAK 0.16.2.
use akuma::{Offering, header, summon, rite_get, reply_text, path_of, unleash_rift, rift_awake, rift_error, rift_keep, rift_kept, rift_accept, rift_offering, ritual_next, finish}
use hyakki::{parade, detach}
use kamishibai::{Koma, kamishibai_bind, kamishibai_answer, kamishibai_rite, kamishibai_head, scene, act, acting, koma_name, stage_title, el, cls, attr, shut, ink, ink_raw, cue, cue_key, cued, hold_int, hold_bool, hold_word, stir_int, stir_bool, stir_word, bind, bind_check}
${smart ? 'use kotoba::{kotoba_did_you_mean}\n' : ''}${needsDB() ? 'use zou::{Zou, Mure, zou_summon}\n' : ''}
${styleTask('site_head', head + '<style>' + siteCSS() + sheets.map((pack) => pack.css).join('\n') + '</style>')}
${needsDB() || needsHTTP() ? resultType : ''}${needsDB() ? database : ''}${needsHTTP() ? service : ''}
${site.pages.map(emitPage).join('\n\n')}
${missing}
task dispatch(req: Offering) -> void {
    -- Only accept the local authorities documented for this starter.
    pilot host = header(req, "host").to_lower()
    if host != "127.0.0.1:8128" and host != "localhost:8128" {
        reply_text(req, 403, "Local requests only")
        give back
    }
    if kamishibai_rite(req) {
        pilot ito = kamishibai_answer(req)
        repeat while act(ito) {
            pilot k = acting(ito)
            when koma_name(k) {
${site.pages.map((_, i) => `                "page_${i}" -> { page_${i}(k) }`).join('\n')}
                _ -> {}
            }
        }
        give back
    }
    reply_text(req, 404, ${smart ? 'missing_page(path_of(req))' : '"Page not found"'})
}

task main() {
    pilot app = summon()
    pilot show = kamishibai_bind(app)
    kamishibai_head(show, site_head())
${site.pages.map((p, i) => `    scene(show, ${literal(p.path)}, "page_${i}")`).join('\n')}
    rite_get(app, "/*missing", "not_found")
    pilot rift = unleash_rift(app, "127.0.0.1", 8128)
    if rift_error(rift) != "" {
        say rift_error(rift)
        process::exit(1)
    }
    say "Serving http://127.0.0.1:8128"
    oni::summon("gate", rift_keep(rift))
    parade()
}

task gate(keeper: int) -> void {
    pilot rift = rift_kept(keeper)
    repeat while rift_awake(rift) {
        pilot sock = rift_accept(rift)
        if sock != 0 { detach(oni::summon("serve", sock)) }
    }
}

task serve(sock: int) -> void {
    pilot req = rift_offering(rift_kept(0), sock)
    repeat while ritual_next(req) { dispatch(req) }
    finish(req)
}
`
  }

  function element(tag, text) {
    const node = document.createElement(tag)
    if (text !== undefined) node.textContent = text
    return node
  }
  function button(label, fn) {
    const node = element('button', label)
    node.type = 'button'
    node.onclick = fn
    return node
  }
  function recipe(rows) {
    const used = slots(blocks())
    let suffix = ''
    for (
      let i = 2;
      Object.values(names).some((name) => [...used.values()].some((s) => s.key === name + suffix));
      i++
    )
      suffix = '_' + i
    for (const b of rows) {
      if (type(b)) b.binding = names[type(b)] + suffix
      if (b.kind === 'Button') {
        b.title = 'Reserve a seat'
        b.flow = [
          { op: 'Add', amount: 1, key: 'count' + suffix },
          { op: 'Turn on', key: 'details' + suffix },
        ]
      }
      if (b.kind === 'Status') Object.assign(b, { title: 'Seat reserved', body: 'Choose your seats' })
      if (b.kind === 'Callout')
        Object.assign(b, {
          title: 'See you there!',
          body: 'Doors open at 7 pm.',
          visibility: 'When on',
          watch: 'details' + suffix,
        })
    }
  }

  function slots(rows) {
    const found = new Map()
    const add = (t, key, role, index) => {
      const id = slot(t, key)
      if (!found.has(id)) found.set(id, { t, key, id, readers: new Set(), writers: new Set() })
      found.get(id)[role].add(index)
    }
    rows.forEach((b, index) => {
      if (type(b)) {
        add(type(b), binding(b), 'readers', index)
        if (['LiveField', 'Check', 'Toggle', 'Stepper'].includes(b.kind))
          add(type(b), binding(b), 'writers', index)
      }
      if (conditional(b)) add('flag', b.watch || names.flag, 'readers', index)
      for (const s of b.flow || []) {
        add(ops[s.op], s.key, s.op.startsWith('Only') ? 'readers' : 'writers', index)
        if (s.from) add('text', s.from, 'readers', index)
      }
    })
    return found
  }
  function identifierInput(input) {
    input.required = true
    input.pattern = identifier.source
    input.maxLength = 32
    input.autocomplete = 'off'
    input.spellcheck = false
    input.title = 'Start with a lowercase letter. Use lowercase letters, digits and underscores.'
  }
  function inspector(b) {
    const box = $('#logicFields')
    $('#logic').hidden = !b
    box.replaceChildren()
    if (!b) return
    $('#logic').open = isLive(b) || b.kind === 'Button'
    if (canTrigger(b)) {
      const configure = button(
        b.flow?.length
          ? 'Edit ' + eventKind(b) + ' · ' + b.flow.length + ' action' + (b.flow.length === 1 ? '' : 's')
          : 'Wire ' + eventKind(b) + ' event',
        () => openGraph(selected),
      )
      configure.id = 'editClick'
      box.append(configure)
    }
    function bindField(prop, t, key, caption) {
      const label = element('label', caption + ' · ' + t)
      const input = element('input')
      const list = element('datalist')
      list.id = 'choices-' + prop
      identifierInput(input)
      input.value = key
      input.setAttribute('list', list.id)
      for (const entry of slots(blocks()).values()) if (entry.t === t) list.append(new Option(entry.key))
      input.onchange = () => {
        if (!input.checkValidity()) {
          input.reportValidity()
          input.value = b[prop] || key
          return
        }
        remember()
        b[prop] = input.value
        paint()
        persist()
      }
      label.append(input)
      box.append(label, list)
    }
    if (type(b)) bindField('binding', type(b), binding(b), 'Value name')
    const label = element('label', 'Show block')
    const choice = element('select')
    choice.add(new Option('Always'))
    for (const mode of choices.slice(1)) choice.add(new Option(mode))
    choice.value = b.visibility || 'Always'
    choice.onchange = () => {
      remember()
      b.visibility = choice.value
      draw()
      $('#logic').open = true
      $('#logicFields select').focus()
    }
    label.append(choice)
    box.append(label)
    if (conditional(b)) bindField('watch', 'flag', b.watch || names.flag, 'Condition')
    if (isLive(b)) box.append(element('p', 'Same name and type share state. Test in Preview.'))
  }

  // The graph is a transaction. Switching event sources keeps draft edits, while
  // Cancel and Escape leave both the project and its undo history untouched.
  let draft, index, activePort
  const graph = () => $('#graph')
  const trigger = () => draft[index]
  function addTrigger() {
    if (draft.length >= blockLimit) return
    index = draft.length
    draft.push(make('Button', { title: 'Add one', flow: [newStep('Add')] }))
    drawGraph()
  }
  function openGraph(at) {
    draft = structuredClone(blocks())
    index = canTrigger(draft[at]) ? at : draft.findIndex((b) => b.kind === 'Button')
    if (index < 0) index = draft.findIndex(canTrigger)
    $('#makeOutputs').checked = true
    if (index < 0 && draft.length === blockLimit)
      return alert('Make space for a button or choose an existing one.')
    graph().showModal()
    if (index < 0) addTrigger()
    else drawGraph()
    $('#eventName').focus()
  }
  function pendingDisplays() {
    if (!$('#makeOutputs').checked) return []
    return [...slots(draft).values()]
      .filter((s) => s.writers.size && !s.readers.size)
      .map((s) => {
        const title = s.key.replaceAll('_', ' ')
        if (s.t === 'number') return make('Readout', { title, binding: s.key })
        if (s.t === 'flag')
          return make('Status', { title: title + ' · On', body: title + ' · Off', binding: s.key })
        return make('Mirror', { title: title + ' · ', body: '…', binding: s.key })
      })
  }
  function applyGraph() {
    for (const b of draft)
      if (canTrigger(b) && b.flow?.length && !b.title.trim()) {
        index = draft.indexOf(b)
        drawGraph()
        $('#eventName').focus()
        return
      }
    const displays = pendingDisplays()
    if (draft.length + displays.length > blockLimit) return
    remember()
    page().blocks = draft.concat(displays)
    selected = index
    graph().close()
    draw()
    focusBlock()
  }
  function drawCables() {
    if (!graph().open) return
    const svg = $('#cables')
    svg.replaceChildren()
    if (!svg.clientWidth) return
    const area = svg.getBoundingClientRect()
    const scroll = $('.graph-surface').getBoundingClientRect()
    const bank = $('.sockets').getBoundingClientRect()
    for (const input of $('#steps').querySelectorAll('[data-port]')) {
      const end = document.getElementById('socket-' + slot(input.dataset.port, input.value))
      if (!end) continue
      const a = input.getBoundingClientRect(),
        b = end.getBoundingClientRect()
      const x = a.right - area.left + 5,
        y = a.top + a.height / 2 - area.top
      const x2 = b.left - area.left - 6,
        y2 = b.top + b.height / 2 - area.top
      if (a.top < scroll.top || a.bottom > scroll.bottom || b.top < bank.top || b.bottom > bank.bottom)
        continue
      const line = document.createElementNS(svg.namespaceURI, 'path')
      const mid = x + (x2 - x) * 0.55
      line.setAttribute('d', `M${x} ${y} C${mid} ${y} ${mid} ${y2} ${x2} ${y2}`)
      line.dataset.type = input.dataset.port
      if (input === activePort) line.classList.add('current')
      svg.append(line)
    }
  }
  function selectPort(node) {
    activePort?.classList.remove('current')
    activePort = node
    node?.classList.add('current')
    for (const choice of $('#slots').children) {
      // Even when a click can't connect this value, it can still be dragged to a matching port.
      const canConnect = node && choice.dataset.type === node.dataset.port
      choice.setAttribute('aria-disabled', canConnect ? 'false' : 'true')
      choice.tabIndex = canConnect ? 0 : -1
    }
    drawCables()
  }
  function updateGraph() {
    const options = $('#slots'),
      consumers = $('#consumers')
    options.replaceChildren()
    consumers.replaceChildren()
    for (const s of slots(draft).values()) {
      const item = button(s.key, () => {
        if (activePort && activePort.dataset.port === s.t) {
          activePort.value = s.key
          activePort.dispatchEvent(new Event('input'))
          activePort.focus()
        }
      })
      item.append(element('small', s.t))
      item.dataset.type = s.t
      item.id = 'socket-' + s.id
      item.draggable = true
      item.ondragstart = (e) => e.dataTransfer.setData('application/x-shiori-slot', s.id)
      options.append(item)
      for (const i of s.readers) {
        const row = element('div', draft[i].kind + ' · ' + (i + 1))
        row.append(element('small', s.key + ' / ' + s.t))
        consumers.append(row)
      }
    }
    const count = pendingDisplays().length
    const tooMany = draft.length + count > blockLimit
    const invalid = $('#steps input:invalid') || !trigger().title.trim()
    $('#applyGraph').disabled = !!invalid || tooMany
    $('#graphFoot').textContent = tooMany
      ? 'Not enough space on this page.'
      : invalid
        ? 'Check the label, value names and amounts.'
        : count
          ? count + ' new display' + (count === 1 ? '' : 's') + ' on apply'
          : 'Apply as one edit'
    $('#graphHint').textContent = !trigger().flow?.length
      ? trigger().kind === 'LiveField'
        ? 'Add an action to run when you press Enter in this field.'
        : 'Add an action to replace this button’s link. Remove all actions to restore it.'
      : 'Actions run top to bottom. A failed connection stops the chain.'
    $('#newTrigger').disabled = draft.length >= blockLimit || !!invalid
    $('#trigger').disabled = !!invalid
    for (const btn of $('#actions').children) btn.disabled = !!invalid || trigger().flow?.length >= 16
    selectPort(activePort || $('#steps [data-port]'))
  }
  function drawGraph() {
    selectPort(null)
    $('#trigger').replaceChildren()
    draft.forEach((b, i) => {
      if (canTrigger(b)) $('#trigger').add(new Option(i + 1 + ' · ' + eventKind(b) + ' · ' + b.title, i))
    })
    $('#trigger').value = index
    $('#eventKind').textContent = 'Event · ' + eventKind(trigger())
    $('#eventName').value = trigger().title
    const list = $('#steps')
    list.replaceChildren()
    const flow = trigger().flow || []
    flow.forEach((s, i) => {
      const node = element('div')
      node.className = 'node'
      node.dataset.type = ops[s.op]
      const bar = element('div')
      bar.className = 'node-bar'
      bar.append(element('strong', s.op))
      function tool(title, label, fn, disabled) {
        const btn = button(label, fn)
        btn.setAttribute('aria-label', title + ' step ' + (i + 1))
        btn.title = title
        btn.disabled = disabled
        bar.append(btn)
      }
      function move(delta) {
        flow.splice(i + delta, 0, flow.splice(i, 1)[0])
        drawGraph()
        list.children[i + delta].querySelector('input').focus()
      }
      tool('Move up', '↑', () => move(-1), i === 0)
      tool('Move down', '↓', () => move(1), i === flow.length - 1)
      tool('Remove', '×', () => {
        flow.splice(i, 1)
        drawGraph()
      })
      node.append(bar)
      const field = (caption, prop, t) => {
        const label = element('label', caption)
        const input = element('input')
        input.value = s[prop]
        if (t || prop === 'connector') identifierInput(input)
        else input.maxLength = 500
        if (prop === 'amount') {
          input.type = 'number'
          input.min = 1
          input.max = 1000
          input.required = true
        }
        if (t) {
          input.dataset.port = t
          input.onfocus = () => selectPort(input)
          input.ondragover = (e) => e.preventDefault()
          input.ondrop = (e) => {
            e.preventDefault()
            const key = e.dataTransfer.getData('application/x-shiori-slot')
            const match = slots(draft).get(key)
            if (match?.t === t) {
              input.value = match.key
              input.dispatchEvent(new Event('input'))
              input.focus()
            }
          }
        }
        input.oninput = () => {
          s[prop] = prop === 'amount' ? input.valueAsNumber : input.value
          if (prop === 'connector') node.querySelector('code').textContent = settingName(s)
          updateGraph()
        }
        label.append(input)
        node.append(label)
      }
      if ('amount' in s) field('Amount', 'amount')
      if ('value' in s) field('Text', 'value')
      if ('connector' in s) {
        field('Connection name', 'connector')
        node.append(element('code', settingName(s)))
        field('Preview reply', 'sample')
      }
      if ('from' in s) field('Read text from', 'from', 'text')
      field(s.op.startsWith('Only') ? 'Check flag' : 'Write ' + ops[s.op] + ' to', 'key', ops[s.op])
      list.append(node)
    })
    updateGraph()
    selectPort($('#steps [data-port]'))
  }
  function setup() {
    $('#kamiFamily').onclick = () => selectFamily(family === 'Kamishibai' ? 'All' : 'Kamishibai')
    $('#blueprints').onclick = () => openGraph(selected)
    $('#newTrigger').onclick = addTrigger
    $('#trigger').onchange = (e) => {
      index = Number(e.target.value)
      drawGraph()
    }
    $('#makeOutputs').onchange = updateGraph
    $('#eventName').oninput = (e) => {
      trigger().title = e.target.value
      $('#trigger').selectedOptions[0].textContent =
        index + 1 + ' · ' + eventKind(trigger()) + ' · ' + e.target.value
      updateGraph()
    }
    $('#cancelGraph').onclick = () => graph().close()
    $('#applyGraph').onclick = applyGraph
    for (const op of Object.keys(ops)) {
      const item = button(op, () => {
        if (!trigger().flow) trigger().flow = []
        trigger().flow.push(newStep(op))
        drawGraph()
        const last = $('#steps').lastElementChild
        last.scrollIntoView({ block: 'nearest' })
        last.querySelector('[data-port]').focus({ preventScroll: true })
      })
      item.dataset.type = ops[op]
      $('#actions').append(item)
    }
    for (const id of ['.sockets', '.graph-surface']) $(id).addEventListener('scroll', drawCables)
    addEventListener('resize', drawCables)
    graph().addEventListener('animationend', drawCables)
  }
  return {
    controls,
    type,
    validate,
    copySettings,
    isLive,
    livePage,
    enabled,
    runtimePins,
    pins,
    conflicts,
    extraFiles,
    markup,
    preview,
    css,
    generateServer,
    inspector,
    recipe,
    setup,
  }
})()
