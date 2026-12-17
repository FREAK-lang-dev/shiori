# Shiori Component Gallery

A local FREAK workbench with 31 examples across inputs, data display, feedback, overlays, layout and navigation. Search by component name, choose a category, and use the code icon on any preview to see its FREAK call. **Kumiki source** opens the complete component module.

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

- **Kumiki** in src/kumiki.fk renders controls, status indicators, overlays, navigation and layout helpers. The examples share tasks where a prop is enough, such as the two orientations of navigation. Use unique IDs for each instance and pass trusted URLs to link helpers.
- **Irodori** in irodori.css supplies shared tokens, dark and light palettes, and responsive layout. No CSS build step is needed.
- **Shiori** in src/shiori.fk combines those tasks with per-tab Kamishibai state. Search and filters hide cards in place so native field values survive. The command palette can switch theme or change the button variant. The button snippet needs a matching increment handler, shown in the counter task.
- The only browser script is Kamishibai's bundled client. Native popovers, dialog commands, radio groups and details handle the local interactions. Escape or an outside click dismisses popovers. The drawer is nonmodal. The toast stays until dismissed. Tabs use a radio group with arrow key navigation.

The vendored sources are Kamishibai 0.3.0, Akuma 0.10.0 and Hyakki 0.1.0, with their licenses and checksums. No package registry access is needed to run the binary.

## Checks

With the server running, use Python with websockets 16 and Node with Playwright available. Both tests accept a loopback base URL as the first argument.

```sh
python3 tests/smoke.py
CHROMIUM=/usr/bin/chromium node tests/gallery.cjs
```

Leave CHROMIUM unset to use Playwright's own Chromium. The protocol test covers initial HTML, exact CSS and source bytes, health, 404, WebSocket events and tab isolation. The browser test covers filters, retained field values, snippets, native overlays, pagination, keyboard interaction, commands and viewport widths. These checks do not constitute a full accessibility or cross-browser audit.
