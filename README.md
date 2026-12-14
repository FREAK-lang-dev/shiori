# Shiori Component Lab

A small, loopback-only experiment for the proposed FREAK UI stack. It does not change or deploy any upstream project.

| Layer | What this lab tests |
|---|---|
| Kamishibai | Server prerender and per-tab state over its built-in WebSocket client. |
| Kumiki | Two reusable rendering tasks: a button with variant/disabled props and a dialog with a title and body. |
| Irodori | Semantic CSS tokens for surface, text, accent, borders and spacing; light/dark palettes. No CSS build step. |
| Shiori | Two interactive examples, token swatches and a plain-text link serving the exact component source. |

## Run

From this directory, with FREAK 0.16.0 and Clang on PATH:

```sh
freak build --c --O0
./src/main
```

Open http://127.0.0.1:8091/. Set `SHIORI_PORT` to change the loopback port. Leave the working directory here so the stylesheet and source route can find their files.

1. Click **Add one**, switch variant, then disable and re-enable the preview button.
2. Switch theme. The preview, swatches and dialog reuse the same semantic tokens.
3. Open and close the dialog with Escape or its Close button. This uses native HTML declarative dialog commands, so use a browser that supports `commandfor` and `command="show-modal"`.
4. Open **View and copy Kumiki source** to inspect the two reusable tasks. There is no bespoke clipboard JS.
5. Open a second tab to see independent state.

There is no handwritten application JavaScript. Live controls use Kamishibai's bundled client. The dialog prototype delegates focus handling and Escape to the browser. The app is for local experimentation, not a production service.

## Reproduce the checks

While it is running, use `python3 tests/smoke.py` in an environment with the Python `websockets` package (tested with 16.0). Pass a different loopback base URL as the first argument if needed.

Verified on Linux x86-64, FREAK 0.16.0 / V3.5 C O0, Clang 19.1.7: initial HTML, exact CSS and source bytes, dialog markup, health/404, live clicks, props and theme changes, and isolation across two WebSocket sessions. This is a protocol test, not a browser keyboard, focus, screenshot, or accessibility audit.

The dependency source snapshots came from the earlier Kamishibai lab bundle: Kamishibai 0.3.0, Akuma 0.10.0 and Hyakki 0.1.0. They are vendored with their license files. `sha256sum -c vendor.sha256` checks their packaged bytes. No machine-specific Hangar lock, compiler, or built binary is bundled.

Next experiment: add one form-field component with label, help and error slots; use it in a real app before designing a utility generator or a more elaborate gallery.
