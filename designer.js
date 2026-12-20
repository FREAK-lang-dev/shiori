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
  Orbit: ['◎', 'In orbit', 'Three satellites online'],
  Radar: ['◔', 'Signal found', 'Tokyo · 18 ms'],
  Equalizer: ['▥', 'Soundcheck', 'Studio session 04'],
  Vinyl: ['◉', 'Side A', 'Late night frequencies'],
  Deck: ['▱', 'Print collection', 'A study in color'],
  Beacon: ['◌', 'Available', 'Taking on projects'],
  Shine: ['✧', 'Get early access', '', '/#work'],
  Launch: ['↗', 'Visit the lab', '', '/#work'],
  Underline: ['⌁', 'Read the story', '', '/#work'],
  Ticket: ['✧', 'Claim a pass', '', '/#work'],
  Heart: ['♡', 'Favorite'],
  Bookmark: ['⚑', 'Read later'],
  Eclipse: ['◑', 'Night mode'],
  Flip: ['↻', 'Flip the card', 'A little surprise.'],
  Envelope: ['◇', 'Open invitation', 'See you Friday at six.'],
  Expand: ['⊕', 'Delivery details', 'Ships in two working days.'],
}
// The ordered fields supply inspector labels and starter copy. Placeholders
// in each template map to title, detail (body), extra and note in that order.
const collections = {
  Poster: {
    family: 'Portfolio',
    icon: '◩',
    fields: [
      ['Edition', 'PRINT FESTIVAL   /   07'],
      ['Title', 'Paper & light'],
      ['Location', 'Kyoto · Oct 16–18'],
    ],
    template:
      '<div class="sc sc-poster"><small>~title~</small><i aria-hidden="true"></i><strong>~detail~</strong><span>~extra~</span></div>',
  },
  Artist: {
    family: 'Portfolio',
    icon: '◈',
    fields: [
      ['Artist', 'Mika Ito'],
      ['Discipline', 'Printmaker & illustrator'],
      ['Signature', 'MI'],
    ],
    template:
      '<div class="sc sc-artist"><b aria-hidden="true">~extra~</b><div><strong>~title~</strong><span>~detail~</span></div></div>',
  },
  Filmstrip: {
    family: 'Portfolio',
    icon: '▥',
    fields: [
      ['Series', 'Contact sheet'],
      ['Caption', 'Studies in motion · 01–03'],
    ],
    template:
      '<div class="sc sc-filmstrip"><div aria-hidden="true"><i></i><i></i><i></i></div><strong>~title~</strong><small>~detail~</small></div>',
  },
  Postcard: {
    family: 'Portfolio',
    icon: '▱',
    fields: [
      ['Place', 'Arashiyama'],
      ['Message', 'A walk along the river at sunrise.'],
      ['Postmark', 'KYOTO   /   06:12'],
    ],
    template:
      '<div class="sc sc-postcard"><div aria-hidden="true"><i></i></div><small>~extra~</small><strong>~title~</strong><span>~detail~</span></div>',
  },
  Record: {
    family: 'Portfolio',
    icon: '◉',
    fields: [
      ['Album', 'Paper skies'],
      ['Artist', 'Hana & Kei'],
      ['Link label', 'Listen to the score'],
    ],
    template:
      '<div class="sc sc-record"><i aria-hidden="true"></i><div><small>~detail~</small><strong>~title~</strong><a href="~url~">~extra~</a></div></div>',
  },
  Exhibit: {
    family: 'Portfolio',
    icon: '◫',
    fields: [
      ['Month', 'OCT'],
      ['Day', '17'],
      ['Event', 'Open studio'],
      ['Time and venue', '11:00–16:00 · Hall B'],
    ],
    template:
      '<div class="sc sc-exhibit"><div><small>~title~</small><b>~detail~</b></div><div><strong>~extra~</strong><span>~note~</span></div></div>',
  },
  Colorway: {
    family: 'Portfolio',
    icon: '◒',
    fields: [
      ['Collection', 'Festival colors'],
      ['Ink label', 'Ink'],
      ['Accent label', 'Apricot'],
      ['Paper label', 'Washi'],
    ],
    template:
      '<div class="sc sc-colorway"><strong>~title~</strong><div><span>~detail~</span><span>~extra~</span><span>~note~</span></div></div>',
  },
  Archive: {
    family: 'Portfolio',
    icon: '↗',
    fields: [
      ['Project', 'See the complete series'],
      ['Project number', 'Archive 07'],
    ],
    template:
      '<div class="sc sc-archive"><a href="~url~"><small>~detail~</small><strong>~title~</strong></a></div>',
  },
  Masthead: {
    family: 'Journal',
    icon: 'M',
    fields: [
      ['Publication', 'Fieldnotes'],
      ['Issue', 'NO. 08'],
      ['Date', 'Autumn edition'],
    ],
    template:
      '<div class="sc sc-masthead"><strong>~title~</strong><div><small>~detail~</small><small>~extra~</small></div></div>',
  },
  Feature: {
    family: 'Journal',
    icon: '▰',
    fields: [
      ['Headline', 'The quiet side of Kyoto'],
      ['Section', 'Travel journal'],
      ['Link label', 'Read the essay'],
    ],
    template:
      '<div class="sc sc-feature"><i aria-hidden="true"></i><small>~detail~</small><strong>~title~</strong><a href="~url~">~extra~</a></div>',
  },
  Byline: {
    family: 'Journal',
    icon: '✎',
    fields: [
      ['Author', 'Aoi Kato'],
      ['Role', 'Words & photographs'],
      ['Reading time', '6 min read'],
    ],
    template:
      '<div class="sc sc-byline"><div><strong>~title~</strong><span>~detail~</span></div><small>~extra~</small></div>',
  },
  Chapter: {
    family: 'Journal',
    icon: '§',
    fields: [
      ['Number', '01'],
      ['Chapter', 'The river'],
      ['Subtitle', 'North of the bridge'],
    ],
    template:
      '<div class="sc sc-chapter"><b>~title~</b><div><strong>~detail~</strong><small>~extra~</small></div></div>',
  },
  Pullquote: {
    family: 'Journal',
    icon: '“',
    fields: [
      ['Quote', 'The first ferry cut the sky in half.'],
      ['Credit', 'Aoi Kato'],
    ],
    template: '<div class="sc sc-pullquote"><q>~title~</q><cite>~detail~</cite></div>',
  },
  Dropcap: {
    family: 'Journal',
    icon: '¶',
    fields: [
      [
        'Paragraph',
        'We arrived before the first train. On the far bank a shopkeeper was arranging baskets of oranges under a faded blue awning.',
      ],
    ],
    template: '<div class="sc sc-dropcap"><p>~title~</p></div>',
  },
  Footnote: {
    family: 'Journal',
    icon: '⁕',
    fields: [
      ['Marker', '01'],
      ['Label', 'A note on the route'],
      ['Note', 'Follow the west bank until the last stone bridge.'],
    ],
    template:
      '<details class="sc sc-footnote"><summary><sup>~title~</sup>~detail~</summary><span>~extra~</span></details>',
  },
  Glossary: {
    family: 'Journal',
    icon: 'Aa',
    fields: [
      ['Term', 'Komorebi'],
      ['Pronunciation', 'ko·mo·re·bi'],
      ['Meaning', 'Sunlight filtering through the leaves of trees.'],
    ],
    template: '<dl class="sc sc-glossary"><dt>~title~</dt><dd><em>~detail~</em>~extra~</dd></dl>',
  },
  Browser: {
    family: 'Developer',
    icon: '▣',
    fields: [
      ['Address', 'localhost:8128'],
      ['Heading', 'Hello, Shiori.'],
      ['Link label', 'Visit project'],
    ],
    template:
      '<div class="sc sc-browser"><small>~title~</small><div><strong>~detail~</strong><a href="~url~">~extra~</a></div></div>',
  },
  Shell: {
    family: 'Developer',
    icon: '>_',
    fields: [
      ['Window title', 'Terminal'],
      ['Command', 'freak build main.fk'],
      ['Output', 'Build successful'],
    ],
    template:
      '<div class="sc sc-shell"><small>~title~</small><code>~detail~</code><samp>~extra~</samp></div>',
  },
  Endpoint: {
    family: 'Developer',
    icon: '↔',
    fields: [
      ['Method', 'GET'],
      ['Path', '/api/components'],
      ['Description', 'List public components.'],
    ],
    template:
      '<div class="sc sc-endpoint"><div><b>~title~</b><code>~detail~</code></div><span>~extra~</span></div>',
  },
  Patch: {
    family: 'Developer',
    icon: '±',
    fields: [
      ['Filename', 'main.fk'],
      ['Removed line', 'say "Hello"'],
      ['Added line', 'say "Hello, Shiori!"'],
    ],
    template:
      '<div class="sc sc-patch"><small>~title~</small><del>~detail~</del><ins>~extra~</ins></div>',
  },
  Release: {
    family: 'Developer',
    icon: '◷',
    fields: [
      ['Version', 'v1.4.0'],
      ['Title', 'Release notes'],
      ['Notes', 'Adds keyboard navigation and a compact layout.'],
    ],
    template:
      '<details class="sc sc-release"><summary><small>~title~</small><strong>~detail~</strong></summary><span>~extra~</span></details>',
  },
  Toolchain: {
    family: 'Developer',
    icon: '⌘',
    fields: [
      ['Label', 'Built with'],
      ['First tool', 'FREAK'],
      ['Second tool', 'Akuma'],
      ['Third tool', 'Shiori'],
    ],
    template:
      '<div class="sc sc-toolchain"><small>~title~</small><div><b>~detail~</b><b>~extra~</b><b>~note~</b></div></div>',
  },
  Tree: {
    family: 'Developer',
    icon: '└',
    fields: [
      ['Folder', 'src/'],
      ['First file', 'main.fk'],
      ['Second file', 'layout.fk'],
      ['Third file', 'pages.fk'],
    ],
    template:
      '<details class="sc sc-tree"><summary>~title~</summary><ul><li>~detail~</li><li>~extra~</li><li>~note~</li></ul></details>',
  },
  Keycaps: {
    family: 'Developer',
    icon: '⌨',
    fields: [
      ['Action', 'Open command menu'],
      ['Modifier', 'Ctrl'],
      ['Second key', 'Shift'],
      ['Last key', 'P'],
    ],
    template:
      '<div class="sc sc-keycaps"><span>~title~</span><div><kbd>~detail~</kbd><kbd>~extra~</kbd><kbd>~note~</kbd></div></div>',
  },
  Product: {
    family: 'Shop',
    icon: '▢',
    fields: [
      ['Product', 'Everyday tote'],
      ['Price', '$32'],
      ['Material', 'Natural cotton · 12 oz'],
      ['Link label', 'View product'],
    ],
    template:
      '<div class="sc sc-product"><i aria-hidden="true"></i><div><strong>~title~</strong><b>~detail~</b></div><span>~extra~</span><a href="~url~">~note~</a></div>',
  },
  Billing: {
    family: 'Shop',
    icon: '⇄',
    fields: [
      ['Plan', 'Studio membership'],
      ['Toggle label', 'Pay annually'],
      ['Monthly price', '$12 / month'],
      ['Annual price', '$120 / year'],
    ],
    template:
      '<div class="sc sc-billing"><strong>~title~</strong><label><input type="checkbox">~detail~</label><div aria-live="polite"><b>~extra~</b><b>~note~</b></div></div>',
  },
  Sizes: {
    family: 'Shop',
    icon: 'S',
    fields: [
      ['Legend', 'Choose a size'],
      ['First size', 'Small'],
      ['Second size', 'Medium'],
      ['Third size', 'Large'],
    ],
    template:
      '<form class="sc sc-sizes"><fieldset><legend>~title~</legend><label><input type="radio" name="size"><span>~detail~</span></label><label><input type="radio" name="size"><span>~extra~</span></label><label><input type="radio" name="size"><span>~note~</span></label></fieldset></form>',
  },
  Stars: {
    family: 'Shop',
    icon: '☆',
    fields: [['Legend', 'Rate this product']],
    template:
      '<form class="sc sc-stars"><fieldset><legend>~title~</legend><label><input type="radio" name="score" aria-label="1 star"><span aria-hidden="true">★</span></label><label><input type="radio" name="score" aria-label="2 stars"><span aria-hidden="true">★</span></label><label><input type="radio" name="score" aria-label="3 stars"><span aria-hidden="true">★</span></label><label><input type="radio" name="score" aria-label="4 stars"><span aria-hidden="true">★</span></label><label><input type="radio" name="score" aria-label="5 stars"><span aria-hidden="true">★</span></label></fieldset></form>',
  },
  Packing: {
    family: 'Shop',
    icon: '☑',
    fields: [
      ['Legend', 'Packing list'],
      ['First item', 'Cotton tote'],
      ['Second item', 'Care guide'],
      ['Third item', 'Gift wrap'],
    ],
    template:
      '<form class="sc sc-packing"><fieldset><legend>~title~</legend><label><input type="checkbox"><span>~detail~</span></label><label><input type="checkbox"><span>~extra~</span></label><label><input type="checkbox"><span>~note~</span></label></fieldset></form>',
  },
  Delivery: {
    family: 'Shop',
    icon: '➜',
    fields: [
      ['Label', 'Delivery speed'],
      ['First option', 'Standard · 3–5 days'],
      ['Second option', 'Express · 1–2 days'],
      ['Third option', 'Pick up in store'],
    ],
    template:
      '<div class="sc sc-delivery"><label>~title~<select><option>~detail~</option><option>~extra~</option><option>~note~</option></select></label></div>',
  },
  Voucher: {
    family: 'Shop',
    icon: '%',
    fields: [
      ['Offer', 'Save 15% today'],
      ['Code', 'WASHI15'],
      ['Action', 'Reveal code'],
      ['Terms', 'One use per order'],
    ],
    template:
      '<details class="sc sc-voucher"><summary><b>~title~</b><span>~extra~</span></summary><code>~detail~</code><small>~note~</small></details>',
  },
  Comparison: {
    family: 'Shop',
    icon: '⇆',
    fields: [
      ['Product', 'Tote dimensions'],
      ['Toggle label', 'Show inches'],
      ['Metric', '38 × 42 cm'],
      ['Imperial', '15 × 16.5 in'],
    ],
    template:
      '<div class="sc sc-comparison"><strong>~title~</strong><label><input type="checkbox">~detail~</label><div aria-live="polite"><span>~extra~</span><span>~note~</span></div></div>',
  },
}
const contentKeys = ['title', 'body', 'extra', 'note']
for (const [kind, spec] of Object.entries(collections)) {
  const title = spec.fields[0][1]
  types[kind] = [spec.icon, title, spec.fields[1]?.[1] ?? '']
  if (spec.template.includes('~url~')) types[kind].push('/#top')
}
const entrances = ['None', 'Fade', 'Rise', 'Drift', 'Scale', 'Wipe', 'Swing', 'Fold', 'Spring']
const curves = {
  Soft: 'cubic-bezier(.22,.82,.22,1)',
  Bounce: 'cubic-bezier(.24,1.42,.4,1)',
  Snappy: 'cubic-bezier(.16,1,.3,1)',
  Linear: 'linear',
}
const hovers = ['None', 'Lift', 'Tilt', 'Grow', 'Glow', 'Press']
const defaults = { enter: 'None', curve: 'Soft', duration: 650, delay: 0, hover: 'None' }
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
    ...(collections[kind] && {
      extra: collections[kind].fields[2]?.[1] ?? '',
      note: collections[kind].fields[3]?.[1] ?? '',
    }),
    gap: 24,
    ...defaults,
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
  make('Hero', { tone: 'Accent', gap: 52, art: 'Bloom', enter: 'Rise', duration: 850 }),
  make('Heading', { title: 'Selected work', anchor: 'work', enter: 'Fade', delay: 150 }),
  make('Card', {
    width: 'Half',
    tone: 'Ink',
    title: '01   /   Kumo',
    enter: 'Rise',
    delay: 250,
    hover: 'Lift',
    body: 'A home for independent artists.',
  }),
  make('Card', {
    width: 'Half',
    tone: 'Tint',
    title: '02   /   Yoru',
    enter: 'Rise',
    delay: 350,
    hover: 'Lift',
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
      for (const [field, value] of Object.entries(defaults)) if (b[field] === undefined) b[field] = value
      check(
        entrances.includes(b.enter) && Object.keys(curves).includes(b.curve) && hovers.includes(b.hover),
      )
      check(
        Number.isInteger(b.duration) && b.duration >= 150 && b.duration <= 2000 && b.duration % 50 === 0,
      )
      check(Number.isInteger(b.delay) && b.delay >= 0 && b.delay <= 2000 && b.delay % 50 === 0)
      check(
        widths.includes(b.width) &&
          alignments.includes(b.align) &&
          Number.isInteger(b.gap) &&
          b.gap >= 0 &&
          b.gap <= 100,
      )
      const fields = collections[b.kind] ? contentKeys : ['title', 'body']
      for (const field of [...fields, 'url', 'anchor'])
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
.site {overflow-x:clip}
@media (prefers-reduced-motion:no-preference) {
  @keyframes in-Fade { from {opacity:0} }
  @keyframes in-Rise { from {opacity:0;transform:translateY(25px)} }
  @keyframes in-Drift { from {opacity:0;transform:translateX(-42px)} }
  @keyframes in-Scale { from {opacity:0;transform:scale(.88)} }
  @keyframes in-Wipe { from {clip-path:inset(0 100% 0 0)} to {clip-path:inset(0)} }
  @keyframes in-Swing { from {opacity:0;transform:translateY(20px) rotate(-5deg)} }
  @keyframes in-Fold { from {opacity:0;transform:perspective(900px) rotateX(-45deg) translateY(-12px)} }
  @keyframes in-Spring { 0% {opacity:0;transform:scale(.78)} 55% {transform:scale(1.035)} 78% {transform:scale(.987)} }
  @keyframes in-Bloom { from {opacity:0;transform:rotate(-110deg) scale(.5)} }
  .site:not(#canvas) .block[data-enter],.site .playing[data-enter] { animation:var(--arrival) var(--duration) var(--curve) var(--delay) backwards }
  .site:not(#canvas) .bloom[data-enter]::after,.site .playing.bloom[data-enter]::after { animation:in-Bloom var(--duration) var(--curve) calc(var(--delay) + 70ms) backwards }
  .site:not(#canvas) .block[data-hover] { transition:translate .34s cubic-bezier(.22,1.25,.25,1),rotate .34s,scale .34s,box-shadow .3s }
  .site:not(#canvas) .block[data-hover]:is(:hover,:focus-within) { z-index:1 }
  .site:not(#canvas) [data-hover=Lift]:is(:hover,:focus-within) {translate:0 -6px;box-shadow:0 12px 24px #0002}
  .site:not(#canvas) [data-hover=Tilt]:is(:hover,:focus-within) {rotate:-2deg}
  .site:not(#canvas) [data-hover=Grow]:is(:hover,:focus-within) {scale:1.04}
  .site:not(#canvas) [data-hover=Glow]:is(:hover,:focus-within) {box-shadow:inset 0 0 0 3px var(--accent),0 0 30px var(--accent)}
  .site:not(#canvas) [data-hover=Press]:is(:hover,:focus-within) {scale:.97}
  .site .cta {transition:transform .32s cubic-bezier(.24,1.5,.4,1)}
  .site .cta:is(:hover,:focus-visible) {transform:translateY(-3px)}
  .site .cta:active {transform:scale(.94)}
  .site details:not(.mx)[open] p {animation:in-Rise .34s ease-out}
}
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
  Orbit:
    '<div class="mx mx-orbit"><span class="mx-art" aria-hidden="true"><i></i><i></i><i></i></span><span class="mx-caption"><strong>~title~</strong><small>~detail~</small></span></div>',
  Radar:
    '<div class="mx mx-radar"><span class="mx-art" aria-hidden="true"><i></i><i></i></span><span class="mx-caption"><strong>~title~</strong><small>~detail~</small></span></div>',
  Equalizer:
    '<div class="mx mx-equalizer"><span class="mx-art" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><span class="mx-caption"><strong>~title~</strong><small>~detail~</small></span></div>',
  Vinyl:
    '<div class="mx mx-vinyl"><span class="mx-art" aria-hidden="true"><i></i></span><span class="mx-caption"><strong>~title~</strong><small>~detail~</small></span></div>',
  Deck: '<div class="mx mx-deck"><span class="mx-art" aria-hidden="true"><i></i><i></i><i></i></span><span class="mx-caption"><strong>~title~</strong><small>~detail~</small></span></div>',
  Beacon:
    '<div class="mx mx-beacon"><span class="mx-art" aria-hidden="true"><i></i><i></i></span><span class="mx-caption"><strong>~title~</strong><small>~detail~</small></span></div>',
  Shine:
    '<a class="mx mx-shine" href="~url~">~title~<span class="mx-art" aria-hidden="true"><i></i></span></a>',
  Launch:
    '<a class="mx mx-launch" href="~url~">~title~<span class="mx-art" aria-hidden="true"><i></i></span></a>',
  Underline:
    '<a class="mx mx-underline" href="~url~">~title~<span class="mx-art" aria-hidden="true"><i></i></span></a>',
  Ticket:
    '<a class="mx mx-ticket" href="~url~">~title~<span class="mx-art" aria-hidden="true"><i></i></span></a>',
  Heart:
    '<label class="mx mx-heart"><input type="checkbox"><span class="mx-art" aria-hidden="true"><i></i></span>~title~</label>',
  Bookmark:
    '<label class="mx mx-bookmark"><input type="checkbox"><span class="mx-art" aria-hidden="true"><i></i></span>~title~</label>',
  Eclipse:
    '<label class="mx mx-eclipse"><input type="checkbox"><span class="mx-art" aria-hidden="true"><i></i></span>~title~</label>',
  Flip: '<details class="mx mx-flip"><summary><span class="mx-art" aria-hidden="true"><i></i></span>~title~</summary><span>~detail~</span></details>',
  Envelope:
    '<details class="mx mx-envelope"><summary><span class="mx-art" aria-hidden="true"><i></i></span>~title~</summary><span>~detail~</span></details>',
  Expand:
    '<details class="mx mx-expand"><summary><span class="mx-art" aria-hidden="true"><i></i></span>~title~</summary><span>~detail~</span></details>',
}
for (const [kind, spec] of Object.entries(collections)) templates[kind] = spec.template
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
  const values = { title: b.title, detail: b.body, extra: b.extra, note: b.note, url }
  if (kind === 'Menu') values.links = menuLinks(p)
  const id = anchor.test(b.anchor) && b.anchor !== 'top' ? ` id="${b.anchor}"` : ''
  const art = b.kind === 'Hero' && b.art === 'Bloom' ? ' bloom' : ''
  const enter = b.enter === 'None' ? '' : ` data-enter="${b.enter}"`
  const hover = b.hover === 'None' ? '' : ` data-hover="${b.hover}"`
  const timing = enter
    ? `;--arrival:in-${b.enter};--duration:${b.duration}ms;--delay:${b.delay}ms;--curve:${curves[b.curve]}`
    : ''
  const start = `<div${id}${enter}${hover} class="block ${b.width} ${b.tone}${art}" style="--gap:${b.gap}px;--align:${b.align.toLowerCase()}${timing}">`
  return { start, kind, values }
}
function blockHTML(b, p) {
  const { start, kind, values } = properties(b, p)
  const body = templates[kind].replace(/~(\w+)~/g, (_, name) =>
    name === 'links' ? values.links : escapeHTML(values[name]),
  )
  return start + body + '</div>'
}

const isMotion = (kind) => templates[kind].includes('class="mx ')
function componentStyles(selector) {
  // A failed request can leave an unreadable stylesheet in Chromium.
  try {
    return Array.from($(selector).sheet?.cssRules ?? [], (rule) => rule.cssText).join('\n')
  } catch {
    return ''
  }
}
// The preview and both exports include the same optional sheets, in document order.
const stylePacks = [
  { name: 'motion_styles', css: componentStyles('#motion-sheet'), matches: isMotion },
  {
    name: 'collection_styles',
    css: componentStyles('#collection-sheet'),
    matches: (kind) => Object.hasOwn(collections, kind),
  },
]
const packsFor = (p) => stylePacks.filter((pack) => p.blocks.some((b) => pack.matches(b.kind)))
const missingStyles = (p) => packsFor(p).some((pack) => !pack.css)
function siteCSS() {
  return `body{margin:0;container-type:inline-size;background:${site.paper}}\n${styles}\n`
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
function styleTask(name, css) {
  const calls = css
    .split(/(?<=\n)/)
    .map((line) => '    word_builder::append(out, ' + literal(line) + ')')
  return `task ${name}() -> word {
    pilot out = word_builder::new()
${calls.join('\n')}
    give back word_builder::finish(out)
}`
}
function generate() {
  const used = new Map()
  const sheets = new Set()
  const pages = site.pages.map((p, i) => {
    const lines = []
    const append = (expr) => lines.push(`    word_builder::append(out, ${expr})`)
    const [head, body] = headParts(p)
    append(literal(head + '<style>'))
    append('stylesheet()')
    for (const pack of packsFor(p)) {
      sheets.add(pack)
      append(pack.name + '()')
    }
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

${styleTask('stylesheet', siteCSS())}
${Array.from(sheets, (pack) => styleTask(pack.name, pack.css)).join('\n')}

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
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
function play(items) {
  if (reduced.matches) return
  const nodes = items ?? Array.from(canvas.children)
  for (const node of nodes) node.classList.remove('playing')
  void canvas.offsetWidth
  for (const node of nodes) node.classList.add('playing')
}
$('#replay').onclick = () => play()
function motionPreference() {
  $('#replay').disabled = reduced.matches
  if (reduced.matches) canvas.getAnimations({ subtree: true }).forEach((a) => a.cancel())
}
reduced.addEventListener('change', motionPreference)
motionPreference()
function paint() {
  if (!$('#layers').hidden) drawLayers()
  canvas.style.cssText = theme()
  $('#path').textContent = page().path
  canvas.innerHTML = blocks()
    .map((b) => blockHTML(b, page()))
    .join('')
  const missing = site.pages.some(missingStyles)
  $('#export').disabled = missing
  $('#preview').disabled = missingStyles(page())
  $('#missing').hidden = !missing
  if ($('#live').open) showSource()
  Array.from(canvas.children).forEach((el, i) => {
    // Page anchors only belong in the preview and exported document.
    el.removeAttribute('id')
    el.dataset.kind = blocks()[i].kind
    el.classList.toggle('selected', i === selected)
    el.tabIndex = 0
    el.setAttribute('role', 'button')
    el.setAttribute('aria-label', 'Edit ' + blocks()[i].kind + ' ' + (i + 1))
    // The block owns focus and drag gestures here. Controls are live in Preview.
    for (const child of el.children) child.inert = true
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
  el.setAttribute('aria-label', label)
  if (Array.isArray(kind)) kind.forEach((item) => el.add(new Option(item, item)))
  else if (kind !== 'textarea') el.type = kind
  if (prop === 'duration' || prop === 'delay') {
    el.min = prop === 'duration' ? 150 : 0
    el.max = 2000
    el.step = 50
    const update = () => (group.firstChild.textContent = label + ' ' + el.value + 'ms')
    el.value = model[prop]
    el.addEventListener('input', update)
    update()
  }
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
    if (container === $('#timing')) {
      if (prop === 'enter') {
        motionControls(model)
        $('#timing select').focus({ preventScroll: true })
      }
      play([canvas.children[selected]])
    }
    persist()
  }
  group.append(el)
  container.append(group)
  return el
}
function motionControls(b) {
  const panel = $('#timing')
  $('#motion').hidden = !b
  panel.replaceChildren()
  if (!b) return
  $('#effect').textContent = b.enter
  control(panel, b, 'enter', 'Entrance', entrances)
  if (b.enter !== 'None') {
    control(panel, b, 'curve', 'Easing', Object.keys(curves))
    control(panel, b, 'duration', 'Time', 'range')
    control(panel, b, 'delay', 'Delay', 'range')
  }
  control(panel, b, 'hover', 'Hover · try in Preview', hovers)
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
  motionControls(b)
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
    if (collections[b.kind]) {
      collections[b.kind].fields.forEach(([label, sample], i) => {
        control(
          fields,
          b,
          contentKeys[i],
          label,
          sample.length > 30 || b.kind === 'Patch' ? 'textarea' : 'text',
        )
      })
    } else {
      if (type.length > 1)
        control(fields, b, 'title', b.kind === 'Image' ? 'Alt text' : 'Text', 'textarea')
      if (templates[b.kind].includes('~detail~'))
        control(
          fields,
          b,
          'body',
          ['Navbar', 'Footer', 'Contact'].includes(b.kind) ? 'Link label' : 'Detail',
          'textarea',
        )
    }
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
    finishReorder()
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
        finishReorder()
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
function finishReorder() {
  for (const animation of canvas.getAnimations({ subtree: true })) {
    if (animation.id === 'reorder') animation.finish()
  }
}
function insert(item, pos) {
  if (item.kind && blocks().length >= 100) return alert('Limit of 100 blocks per page')
  remember()
  const before = new Map(blocks().map((model, i) => [model, canvas.children[i].getBoundingClientRect()]))
  const block = item.kind ? make(item.kind) : blocks().splice(item.index, 1)[0]
  if (item.index < pos) pos--
  blocks().splice(pos, 0, block)
  selected = pos
  draw()
  if (!reduced.matches && !item.kind) {
    // Animate siblings from their previous positions after a drop, without moving hit targets during drag.
    const after = Array.from(canvas.children, (node) => node.getBoundingClientRect())
    blocks().forEach((model, i) => {
      const old = before.get(model)
      if (!old) return
      const x = old.x - after[i].x,
        y = old.y - after[i].y
      if (x || y)
        canvas.children[i].animate([{ translate: `${x}px ${y}px` }, { translate: '0px 0px' }], {
          id: 'reorder',
          duration: 280,
          easing: curves.Soft,
        })
    })
  }
  canvas.children[selected].scrollIntoView({ block: 'nearest' })
  if (item.kind) play([canvas.children[selected]])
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
  btn.dataset.family = collections[kind]?.family ?? (isMotion(kind) ? 'Motion' : 'Basics')
  btn.append(symbol, kind)
  btn.onclick = () => insert({ kind }, Math.min(selected + 1, blocks().length))
  draggable(btn, { kind })
  $('#palette').append(btn)
}
// Keep each preset as ordinary blocks, including the staggered Motion sequence.
const layouts = {
  Motion: [
    ['Orbit', 'Equalizer', 'Vinyl'],
    ['Radar', 'Deck', 'Beacon'],
  ],
  Portfolio: [
    ['Poster'],
    ['Artist', 'Exhibit'],
    ['Filmstrip', 'Postcard'],
    ['Record', 'Colorway'],
    ['Archive'],
  ],
  Journal: [
    ['Masthead'],
    ['Feature'],
    ['Byline'],
    ['Chapter', 'Dropcap'],
    ['Pullquote'],
    ['Footnote', 'Glossary'],
  ],
  Developer: [
    ['Browser'],
    ['Shell', 'Endpoint'],
    ['Patch', 'Tree'],
    ['Release'],
    ['Toolchain', 'Keycaps'],
  ],
  Shop: [['Product', 'Billing'], ['Sizes', 'Stars', 'Delivery'], ['Voucher'], ['Packing', 'Comparison']],
}
let family = 'All'
function filterPalette() {
  const query = $('#find').value.trim().toLowerCase()
  $('#sequence').hidden = !layouts[family] || !!query
  $('#sequence').textContent =
    family === 'Motion' ? '＋ Insert six-block sequence' : '＋ Insert ' + family + ' layout'
  let shown = 0
  for (const btn of $('#palette').children) {
    const matches = (btn.dataset.family + ' ' + btn.lastChild.textContent).toLowerCase().includes(query)
    btn.hidden = !matches || (family !== 'All' && family !== btn.dataset.family)
    if (!btn.hidden) shown++
  }
  $('#count').textContent = !shown
    ? 'No matching blocks'
    : shown + (shown === 1 ? ' block' : ' blocks') + ' · Drag or click to add'
  $('#palette').scrollLeft = 0
}
$('#find').oninput = filterPalette
for (const tab of $('#families').children)
  tab.onclick = () => {
    family = tab.textContent === family ? 'All' : tab.textContent
    for (const btn of $('#families').children)
      btn.setAttribute('aria-pressed', btn.textContent === family)
    $('#find').value = ''
    filterPalette()
  }
filterPalette()
$('#sequence').onclick = () => {
  const rows = layouts[family]
  if (!rows) return
  const sequence = rows.flatMap((row) =>
    row.map((kind) => make(kind, { width: widths[row.length - 1] })),
  )
  if (blocks().length + sequence.length > 100)
    return alert('This layout needs ' + sequence.length + ' free blocks on the page.')
  remember()
  selected = Math.min(selected + 1, blocks().length)
  sequence.forEach((b, i) => {
    b.enter = 'Rise'
    b.delay = 200 + i * 100
    if (family === 'Motion') {
      b.tone = i % 2 ? 'Tint' : 'Ink'
      b.hover = 'Lift'
    } else {
      b.gap = 16
      if (['Record', 'Shell', 'Tree', 'Pullquote', 'Voucher'].includes(b.kind)) b.tone = 'Ink'
      if (['Artist', 'Toolchain', 'Billing', 'Byline'].includes(b.kind)) b.tone = 'Tint'
    }
  })
  // Keep the sample links local and give repeated layouts independent anchors.
  const linkTargets = {
    Portfolio: ['Archive', 'Filmstrip'],
    Journal: ['Feature', 'Chapter'],
    Shop: ['Product', 'Sizes'],
  }
  if (linkTargets[family]) {
    const [source, target] = linkTargets[family]
    const slug = target.toLowerCase()
    const taken = new Set(blocks().map((block) => block.anchor))
    let id = slug
    for (let n = 2; taken.has(id); n++) id = slug + '-' + n
    sequence.find((b) => b.kind === target).anchor = id
    sequence.find((b) => b.kind === source).url = '#' + id
  }
  blocks().splice(selected, 0, ...sequence)
  draw()
  canvas.children[selected].scrollIntoView({ block: 'nearest' })
  play(Array.from(canvas.children).slice(selected, selected + sequence.length))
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
      if (next === p) {
        $('#previewPath').textContent = p.path
        doc.getElementById(id || 'top')?.scrollIntoView()
      } else if (next) showPage(next, id)
      else $('#previewPath').textContent = path.startsWith('/') ? 'Page not found' : href
    })
  }
  frame.srcdoc = renderPage(p)
}
function renderPage(p) {
  const [head, body] = headParts(p)
  return [
    head,
    '<style>',
    siteCSS(),
    ...packsFor(p).map((pack) => pack.css),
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
function showSource() {
  $('#source').textContent = $('#export').disabled ? $('#missing').textContent : generate()
}
$('#live').ontoggle = () => {
  if ($('#live').open) showSource()
}
// The Academy accepts script-mode FREAK as text/plain. A named form field
// adds an '=' separator, so the first line is a FREAK comment. The compiler is
// never contacted on preview, copy, download or project import.
function chooseTarget(wasm) {
  $('#copy').textContent = 'Copy code'
  $('#wasm').setAttribute('aria-pressed', wasm)
  $('#server').setAttribute('aria-pressed', !wasm)
  $('#nativeInfo').hidden = wasm
  $('#wasmInfo').hidden = !wasm
  $('#download').textContent = wasm ? 'Download page.fk' : 'Download main.fk'
  const code = wasm ? 'say ' + literal(renderPage(page())) : generate()
  $('#code').value = code
  $('#scriptSource').value = wasm ? '\n' + code : ''
  if (!wasm) return
  const bytes = new TextEncoder().encode('-- Shiori=\r\n' + code + '\r\n').length
  $('#build').disabled = bytes > 65536
  $('#size').textContent =
    bytes > 65536
      ? 'Over 64 KiB. Shorten this page to build online.'
      : (bytes / 1024).toFixed(1) + ' / 64 KiB'
}
$('#wasm').onclick = () => chooseTarget(true)
$('#server').onclick = () => chooseTarget(false)
$('#export').onclick = () => {
  chooseTarget(false)
  $('#output').showModal()
}
$('#download').onclick = () => save($('#wasmInfo').hidden ? 'main.fk' : 'page.fk', $('#code').value)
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
play()
