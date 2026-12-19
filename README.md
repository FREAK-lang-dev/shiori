# Shiori Component Gallery

A local FREAK workbench with 112 examples across eleven categories. Search by component name, choose a category, and use the code icon on any preview to see its FREAK call. **Kumiki source** opens the complete component module.

Open **Visual builder** to edit one of 18 components. Choose a palette and corners, then change the label, detail or percentage. The preview and FREAK snippet update over the WebSocket. Select the snippet and copy it into a Kamishibai rendering task with a Koma named k, the matching `use kumiki::{...}` imports (including frame_start), shut from Kamishibai and the Irodori stylesheet. The builder emits calls only and never executes submitted text.

Use **Customize previews** to mix four accents, three corner styles and three sizes. Reset restores the default styling without clearing form fields. These settings are local to the tab and do not rewrite the FREAK usage snippets.

The Interactive, Insights, Forms and Social sections contain 13 recipes each. These use sample data. Forms demonstrate controls without submitting data, and reactions live only in the current session. Give stateful helpers unique IDs when combining snippets.

## Start

Run from the repository root so Akuma can find the stylesheet, artwork, icons and source. With FREAK 0.16.1 and Clang 19 on PATH:

```sh
sha256sum -c vendor.sha256
freak build --c --O0
./src/main
```

The Linux x86-64 preview archive already includes the executable (glibc 2.34 or newer). From its extracted directory just run `./src/main`.

Open http://127.0.0.1:8091/ in a recent Chromium browser. Set SHIORI_PORT to choose another loopback port. This is a local preview with source viewing enabled. It has no production authentication or public deployment configuration.

## How it works

- **Kumiki** ([packages/kumiki](packages/kumiki)) renders controls, status indicators, overlays, navigation and layout helpers. The examples share tasks where a prop is enough, such as the two orientations of navigation. Use unique IDs for each instance and pass trusted URLs to link helpers.
- **Irodori** ([packages/irodori](packages/irodori)) supplies shared tokens, dark and light palettes and the look of every Kumiki component. The gallery serves it from `irodori_css()` at /irodori.css. Gallery layout (masthead, rail, tiles, studio, builder) lives in shiori.css, loaded after it. No CSS build step is needed.
- **Shiori** in src/shiori.fk combines those tasks with per-tab Kamishibai state. Search and filters hide cards in place so native field values survive. The command palette can switch theme or change the button variant. The button snippet needs a matching increment handler, shown in the counter task.
- The only browser script is Kamishibai's bundled client. Native popovers, dialog commands, radio groups and details handle the local interactions. Escape or an outside click dismisses popovers. The drawer is nonmodal. The toast stays until dismissed. Tabs use a radio group with arrow key navigation.

The vendored sources are Kamishibai 0.3.0, Akuma 0.10.0 and Hyakki 0.1.0, with their licenses and checksums. No package registry access is needed to run the binary.

## Packages

Kumiki and Irodori are Hangar libraries inside this repository. The gallery uses them through path dependencies, and each one has its own README, changelog, MIT license and test:

```sh
(cd packages/irodori && python3 tools/gen_css.py --check && freak test)
(cd packages/kumiki && freak test)
```

`packages/irodori/irodori.css` is the stylesheet source. After editing it, run `python3 packages/irodori/tools/gen_css.py` to rebake `src/irodori.fk`. Both packages are version 0.1.0 and not yet published to hangar.freaklang.dev. Kumiki points at the vendored Kamishibai, Akuma and Hyakki by path. A registry release needs those dependencies switched to their registry versions (`kamishibai = "^0.3.0"`, `akuma = "^0.10.0"`, `hyakki = "^0.1.0"`).

## Checks

With FREAK on PATH and the server running, use Python with websockets 16 and Node with Playwright available. All three tests accept a loopback base URL as the first argument.

```sh
python3 tests/smoke.py
CHROMIUM=/usr/bin/chromium node tests/gallery.cjs
CHROMIUM=/usr/bin/chromium node tests/builder.cjs
```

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
