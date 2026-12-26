# Shiori Component Gallery and Site Designer

A local FREAK workbench with 216 examples across twenty-three categories. Search by component name, choose a category, and use the code icon on any preview to see its FREAK call. **Kumiki source** opens the complete component module.

Open **Component playground** to edit one of 18 components. Choose a palette and corners, then change the label, detail or percentage. The preview and FREAK snippet update over the WebSocket. Select the snippet and copy it into a Kamishibai rendering task with a Koma named k, the matching `use kumiki::{...}` imports (including frame_start), shut from Kamishibai and the Irodori stylesheet. The builder emits calls only and never executes submitted text.

Use **Customize previews** to mix four accents, three corner styles and three sizes. Reset restores the default styling without clearing form fields. These settings are local to the tab and do not rewrite the FREAK usage snippets.

The Interactive, Insights, Forms and Social sections contain 13 recipes each. These use sample data. Forms demonstrate controls without submitting data, and reactions live only in the current session. Give stateful helpers unique IDs when combining snippets.

## Design a site

Choose **Site designer** in the gallery header or visit `/designer`. A supported gallery snippet also has a **Use in designer** link that focuses its palette block without changing the open site. Start with the two-page studio template or choose **New blank site**.

1. Drag from the 132-block palette into the canvas. On touch screens hold briefly before dragging. You can also click a block to insert it after the selection. Reorder on the canvas, in **Layers**, or with **Up** and **Down**.
2. Select a block to edit its text, alignment, surface and spacing. Half and third widths form rows that collapse into a single column on small screens. Adjust colors and typography under **Site styles**.
3. Use **+** to add pages. A **Menu** block links all pages automatically. **Navbar** and **Button** accept a manual route, anchor, HTTPS, mailto or tel link. Renaming a page keeps its original path. Check manual links after deleting a page.
4. Choose **Mobile**, **Tablet** or **Desktop**, then **Preview** to try internal links and FAQ disclosures. The preview displays external destinations without following them.
5. For a site without live interactions, inspect **Live FREAK source** below the canvas or download `main.fk` from **Export FREAK**. In an empty directory with the downloaded file, FREAK 0.16.2 and Clang installed, run

```sh
freak build main.fk --c --O0
./main
```

Open http://127.0.0.1:8128/. This standalone FREAK server uses the standard HTTP library and emits HTML and CSS. It needs no Shiori runtime, JavaScript or third-party packages. Its loopback listener is for local use. An HTTPS image remains a remote reference, so it requires network access.

**Saving and privacy.** The designer uses browser JavaScript, saves one project per browser origin and keeps up to 50 undo steps in memory. Use **Save JSON** for a portable backup before replacing a site or switching devices. Import only trusted projects, since the browser loads their HTTPS images. Editing, previewing and downloading source do not send your project to a compiler. The optional online build below sends the current page. The editor supports up to 24 pages and 160 blocks per page. Use JSON backups for large projects that exceed browser storage.

### Wire interactions with Kamishibai

1. Choose **Kamishibai → Insert Kamishibai layout** to try a seat reservation. Open **Blueprints** or select a Button or LiveField and expand **Interactions**. The first action replaces a Button's link. Removing all actions restores it.
2. Select a **Click** or **Enter** event source. Add up to 16 actions per trigger. Use the arrows to reorder actions. **Only if on** and **Only if off** stop the chain when the flag doesn't match. A failed service or database operation writes a short error to its destination and stops later steps. Earlier steps stay committed.
3. Drag a value to a matching port, focus a port and select a value, or type a new name. Names start with a lowercase letter and accept lowercase letters, digits and underscores up to 32 characters. **Apply** saves all event edits together. **Add missing displays** inserts outputs for new values without readers. Escape cancels the draft.
4. In **Interactions**, give blocks the same name and type to share a value on this page. Steppers, readouts and goals use numbers (0 to 999999). Toggles, checks and status blocks use flags. Live fields and mirrors use text. **Show block** can make any block follow a flag. Each tab starts fresh. Navigating away or reloading resets local state.
5. **Preview** simulates events with the sample replies you enter. It never calls a blueprint service or database. Inspect **Live FREAK source** and use **Export FREAK → Download project ZIP** to run real actions. Follow the Hangar build instructions below. Open the compiled app at http://127.0.0.1:8128/.

The ZIP includes `src/main.fk`, `shiori.json`, `BLUEPRINTS.md` and a Hangar manifest with matching Kamishibai, Akuma and Hyakki versions. Database actions also add Zou and `schema.sql`. Remove conflicting manual pins in **Packages**. The generated FREAK server uses Kamishibai's browser client over a same-origin WebSocket. Live pages require that server. Static pages can still use the WASM tab. The server sets each page's title and main content language. Its shared head only includes a description when every page uses the same one.

#### Connections

A connection name selects a server environment variable. Configure it only after inspecting the exported FREAK and all imported actions. Keep URLs, passwords and tokens out of the design. Examples for the two connection types follow.

- **HTTP GET / POST** with `echo` reads `SHIORI_SERVICE_ECHO`. Set it to an approved HTTPS endpoint or a loopback URL such as `http://127.0.0.1:9000/echo`. POST sends a text value as UTF-8 `text/plain`. Both expect a 2xx text reply up to 4096 bytes. Install a recent `curl` on PATH. Requests have a timeout and do not follow redirects.
- **Postgres append / latest** with `notes` reads `SHIORI_DATABASE_NOTES`. Apply `schema.sql` manually to a dedicated PostgreSQL database. Give Zou a least-privilege connection string and configure timeouts. Appends use a bound value. Latest reads the last entry in the shared `public.shiori_notes` table. All visitors to that database share those notes. Use only public data.

The exported app is a local starter. External calls run synchronously. Add authentication, authorization, rate limits and deployment-specific host checks before public use. A hidden button provides no access control. Use verified TLS for remote databases and a trusted server gateway for service credentials.

### Navigate and check a project

Use **Search** or **Ctrl/⌘ K** to insert a block or a full layout, open a page or run an action. On a phone the bottom bar jumps between the library, canvas, inspector, project and search. Keyboard users can skip to the canvas or inspector. Use the arrow keys on a canvas block to select its neighbor, **Alt + ↑/↓** to move it, **Enter** to edit it and **Delete** to remove it. **Ctrl/⌘ Z** undoes a change outside text fields.

Use **Settings** to duplicate a page or set its browser title, description and language for previews and both exports. **Copy to page** appends the selected block to another page. The five color presets apply to the entire site.

**Check site** reviews main headings, alternative text, anchors, local destinations, link formats and the contrast of ink against paper and accent. Select a finding to jump to the page or theme control. The check works offline and cannot verify external destinations or all accessibility requirements.

### Hangar projects

**Packages → Load registry** requests up to 100 public package records from Hangar without cookies, a referrer or site data. Filter by name or description. **Add card** adds editable text about a package. **Pin** records an exact stable version for a project, including when entered manually offline. You can inspect the resulting manifest before exporting.

**Enable smart 404s** pins `kotoba` 0.1.0 and adds a call to `kotoba_did_you_mean` in the ZIP server. A misspelling like `/abot` still returns HTTP 404 and can suggest `/about`. Other pins make packages available for your own FREAK code. Shiori never runs third-party package code in the browser.

Use **Export FREAK → Download project ZIP**. Review the manifest and package sources before installing any dependencies, especially after importing someone else's project. Inside the extracted folder, run

```sh
hangar install
hangar audit
freak build --c --O0
./src/main
```

Keep the resulting `hangar.lock` with your project. Reopen `shiori.json` in the designer to edit the site. Edits to `src/main.fk` do not round-trip. Static sites still have package-free standalone and WASM exports. Live sites require the accompanying Hangar dependencies.

### Share collections

In **Sections**, select the first and last blocks and save a named group. **Download pack** exports the browser library. **Import pack** adds a trusted collection to it. Inserting a section makes independent copies, updates colliding anchor IDs and local fragment links, and takes one undo step. The library stays separate from the active site and holds up to 50 sections and 4 MB.

A pack is JSON with `format` set to `shiori.sections.v1` and a `sections` array. Each entry has a `name` and a nonempty `blocks` array using the same block records as a project. Imported blocks are rebuilt with the built-in schemas. A pack cannot install dependencies or register custom code. Review imported blueprints before enabling any server connections.

Try the eight-block **Events**, **Workflow** and **Audio** layouts. Interactive passes, schedules, runbooks, disclosures and text areas use local HTML controls. Their state lasts for the displayed page. The audio player accepts an HTTPS URL, requests no preload and plays on demand. Replace the sample MDN recording and transcript with your own before publishing.

### Build with freaklang.dev components

Choose **New FREAK site** to load four linked pages with the site's dark palette and magenta accent. Confirming replaces the open project. Use **Save JSON** first for a backup or **Undo** to restore the previous project in the same session.

To keep your own theme and pages, choose a collection beside the palette search. Drag in a single block or use **Insert layout** to add the collection's eight blocks together. On mobile, swipe the category row to reach more collections.

| Collection | Blocks |
|---|---|
| FREAK | Sitebar, Starfield, Actions, Installer, Pulse, Trait, Ticker, Pipeline |
| Academy | Syllabus, Lesson, Playground, Exercise, Quiz, Signature, Manual, Nextpage |
| Releases | Edition, Download, Changelog, Milestone, Preflight, Matrix, Benchmark, Upgrade |
| Community | Bulletin, Post, Discussion, Unit, Backers, Celebration, Contribute, Sitemap |

Sitebar and Sitemap use [the original freaklang.dev logo](https://github.com/FREAK-lang-dev/freaklang.dev/blob/df5cee61c8cc91f0293baded369dfa1413e4809b/apps/main-site/public/FKlg2.png). The editor and gallery serve the original PNG locally. On pages with either block, Preview and both exports embed a 64 × 64 PNG for the brand and favicon. This keeps standalone pages offline and leaves room under Maverick’s source limit. Shiori keeps its own flower icon.

Sitebar and Sitemap follow the project page list. Actions has two editable destinations. In **Preview**, switch Installer to Windows, follow **Get started** to the Academy and try the quiz. Exported pages use native controls and CSS, including a static layout for visitors who prefer reduced motion.

The blocks adapt [freaklang.dev's public templates and tokens](https://github.com/FREAK-lang-dev/freaklang.dev/tree/df5cee61c8cc91f0293baded369dfa1413e4809b/apps/main-site/src). Version labels, registry entries and build statuses are editable examples. Benchmark illustrates the [0.16.1 compiler-to-C comparison](https://freaklang.dev/blog/0.16.1). Playground shows the sample output you supply. The starter does not execute editor input, fetch live data, sign visitors in or submit comments.

### Page collections

Choose **Portfolio**, **Journal**, **Developer** or **Shop** beside the palette search. Drag individual blocks onto the canvas or click **Insert Portfolio layout** (or the corresponding button for another collection) to add eight blocks after the selection. Edit each block independently. One undo removes the whole layout.

| Collection | Blocks |
|---|---|
| Portfolio | Poster, Artist, Exhibit, Filmstrip, Postcard, Record, Colorway, Archive |
| Journal | Masthead, Feature, Byline, Chapter, Dropcap, Pullquote, Footnote, Glossary |
| Developer | Browser, Shell, Endpoint, Patch, Tree, Release, Toolchain, Keycaps |
| Shop | Product, Billing, Sizes, Stars, Delivery, Voucher, Packing, Comparison |

Try the links in **Preview**. Archive jumps to Filmstrip, Feature to Chapter and Product to Sizes. Inserting a layout again gives its links separate targets. The illustrations use CSS and follow your accent color. Shop lets visitors compare billing periods, choose a size, rate an item and select packaging locally. These controls do not submit orders, collect payments or store ratings on a server.

### Motion

Select **Motion** beside the palette search. **Insert six-block sequence** adds a staggered, responsive grid after the selected block. Each tile is independently editable and one undo removes the whole set.

- **Orbit, Radar, Equalizer, Vinyl, Deck and Beacon** pair illustrated motion with an editable caption. These are decorative examples with sample text.
- **Shine, Launch, Underline and Ticket** are links with hover and keyboard focus effects.
- **Heart, Bookmark and Eclipse** are native checkboxes. They keep local state on the page. Connect them to your application to persist a favorite or change a theme.
- **Flip, Envelope and Expand** are keyboard-accessible disclosures.

Select any block and open **Motion** in its properties. Choose an entrance and easing, then adjust time and delay in milliseconds. Use **Replay** on the canvas to check the sequence. Use **Preview** to try hovers, links and controls. The inspector timing applies to the block entrance. Illustrations have their own short animations. The editor and both exports honor reduced motion. Older JSON projects start with block effects off.

When copying Motion snippets into another Kamishibai project, include motion.css alongside irodori.css. The designer embeds the component styles in pages that use them.

### Export a static page with Maverick

**Export FREAK → Current page · WASM** generates a FREAK script that prints the current page's HTML and CSS. Download **page.fk** to keep the source locally. Only **Build on freaklang.dev** submits it to the Academy compiler. The compiler receives the current page, its content, URLs and any menu links. It temporarily caches builds. Keep private designs local.

The browser submits a plain text form to `https://freaklang.dev/api/academy/compile`. The form's field name and separator form a FREAK comment. The 64 KiB limit includes this header and the final line break. Chromium downloads the resulting WASI Preview 1 module as `compile.wasm` or displays compiler errors in a separate tab. Use a WASI runtime such as Wasmtime to render it.

```sh
wasmtime compile.wasm > index.html
```

Serve the HTML at the page's configured path. For a multi-page static site, repeat for each route. The default **Website · Server** export serves every route from one native FREAK program.

## Start

Run from the repository root so Akuma can find the stylesheet, artwork, icons and source. With FREAK 0.16.2 and Clang 19 on PATH:

```sh
sha256sum -c vendor.sha256
freak build --c --O0
./src/main
```

The Linux x86-64 preview archive already includes the executable (glibc 2.34 or newer). From its extracted directory just run `./src/main`.

Open http://127.0.0.1:8091/ in a recent Chromium browser. Set SHIORI_PORT to choose another loopback port. This is a local preview with source viewing enabled. It has no production authentication or public deployment configuration.

## How it works

- **Kumiki** ([packages/kumiki](packages/kumiki)) renders controls, status indicators, overlays, navigation and layout helpers. The examples share tasks where a prop is enough, such as the two orientations of navigation. Use unique IDs for each instance and pass trusted URLs to link helpers.
- **Irodori** ([packages/irodori](packages/irodori)) supplies shared tokens, dark and light palettes and the look of every Kumiki component. The gallery serves `irodori_css()` at `/irodori.css`, `irodori_collections_css()` at `/collections.css`, `irodori_freak_css()` at `/freak.css` and `irodori_studio_css()` at `/studio.css`. The designer embeds each optional stylesheet only on pages that use its components. Gallery layout (masthead, rail, tiles, studio, builder) lives in shiori.css, loaded after it. No CSS build step is needed.
- **Shiori** in src/shiori.fk combines those tasks with per-tab Kamishibai state. Search and filters hide cards in place so native field values survive. The command palette can switch theme or change the button variant. The button snippet needs a matching increment handler, shown in the counter task.
- The gallery uses Kamishibai's bundled client. The separate designer loads designer.js and studio.js. Native popovers, dialog commands, radio groups and details handle the local interactions. Escape or an outside click dismisses popovers. The drawer is nonmodal. The toast stays until dismissed. Tabs use a radio group with arrow key navigation.

The vendored sources are Kamishibai 0.3.0, Akuma 0.10.0 and Hyakki 0.1.0, with their licenses and checksums. No package registry access is needed to run the binary.

## Packages

Kumiki and Irodori are Hangar libraries inside this repository. The gallery uses them through path dependencies, and each one has its own README, changelog, MIT license and test:

```sh
(cd packages/irodori && python3 tools/gen_css.py --check && freak test)
(cd packages/kumiki && freak test)
```

The stylesheet sources in `packages/irodori/` are `irodori.css`, `collections.css`, `freak.css` and `studio.css`. After editing any of them, run `python3 packages/irodori/tools/gen_css.py` to rebake `src/irodori.fk`. Both packages are version 0.1.0 and not yet published to hangar.freaklang.dev. Kumiki points at the vendored Kamishibai, Akuma and Hyakki by path. A registry release needs those dependencies switched to their registry versions (`kamishibai = "^0.3.0"`, `akuma = "^0.10.0"`, `hyakki = "^0.1.0"`).

## Checks

With FREAK on PATH and the server running, use Python with websockets 16 and Node with Playwright available. All five tests accept a loopback base URL as the first argument.

```sh
python3 tests/smoke.py
CHROMIUM=/usr/bin/chromium node tests/gallery.cjs
CHROMIUM=/usr/bin/chromium node tests/builder.cjs
CHROMIUM=/usr/bin/chromium node tests/designer.cjs
CHROMIUM=/usr/bin/chromium node tests/motion.cjs
```

The designer test needs port 8128 free for the downloaded server. It covers drag and drop, touch emulation, editing, import, persistence and a three-page build. It checks the generated server against the preview with and without motion components. It runs `tests/collections.cjs`, `tests/freak.cjs` and `tests/studio.cjs` to compare all 88 collection blocks with their gallery markup and check layout insertion, local controls, linked pages and static exports. The studio suite also checks keyboard controls, page settings, section imports, mocked Hangar responses and ZIP checksums. The designer also runs `tests/blueprint.cjs` to wire events and compile a live project against the vendored libraries, then exercise the server and a local HTTP service with curl. The motion suite intercepts the build form locally to check its payload and byte limit without contacting the public service.

Leave CHROMIUM unset to use Playwright's own Chromium. The protocol test covers initial HTML, exact CSS and source bytes, health, 404, WebSocket events and tab isolation. The browser test covers filters, retained field values, snippets, native overlays, pagination, keyboard interaction, commands and viewport widths. These checks do not constitute a full accessibility or cross-browser audit.

## Host at shiori.freaklang.dev

Run these commands on the Docker host that runs the freaklang.dev Cloudflare Tunnel. The host needs to be able to clone this repository. This is a separate Compose project. Leave the main website and Hangar running.

```sh
docker compose up -d --build --wait gallery
curl -fsS http://127.0.0.1:8091/healthz
```

Expect `ok`. Compose publishes only on host loopback. To change the host port, set SHIORI_HOST_PORT in a local .env and use the same port for the tunnel. Inside Docker, SHIORI_CONTAINER=1 enables the container interface. Leave that variable unset outside Docker.

In Cloudflare Zero Trust, open the existing tunnel and add or update the published application route for **shiori.freaklang.dev**. Use HTTP to **127.0.0.1:8091**, with no path restriction. Place it before any wildcard or maintenance fallback. For a locally managed tunnel the ingress entry is:

```yaml
- hostname: shiori.freaklang.dev
  service: http://127.0.0.1:8091
```

Keep the public Host and Origin intact for same-origin WebSocket checks. Allow WebSockets on /_ks/ito. Strip Cookie and Authorization for this exact hostname at the edge, and keep it outside any HTML rewriting or script optimization rules. Bypass caching for this hostname to keep the live client, unversioned assets and examples in sync. The gallery intentionally publishes packages/kumiki/src/kumiki.fk at /source/kumiki.fk and shows usage snippets. It does not need registry credentials, database access or persistent volumes.

Verify from outside the host after routing:

```sh
curl -fsS https://shiori.freaklang.dev/healthz
python3 tests/smoke.py https://shiori.freaklang.dev
```

Open the gallery and check that Add one works. A page that renders but never updates may indicate a blocked WebSocket upgrade or a rewritten Host header. Inspect the gallery with `docker compose logs --tail=50 gallery`.

For first-deployment rollback, restore the previous tunnel route, then run `docker compose down` from this repository. For updates, record the working revision before pulling and redeploy that revision with the same Compose command if needed.
