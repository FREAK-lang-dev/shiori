# Changelog

## Unreleased

Added `irodori_studio_css()` and `studio.css` for responsive Events, Workflow and Audio components.

Added `irodori_freak_css()` and `freak.css` for the responsive freaklang.dev components and their reduced-motion styles.

Added `irodori_collections_css()` to serve responsive styles for Kumiki’s 32 page sections separately from the base stylesheet.

## 0.1.0

First release, split out of the Shiori component gallery.

- `irodori.css`: base reset, colour tokens (`--bg`, `--surface`, `--raised`, `--border`, `--text`, `--muted`, `--accent`, `--wash`, `--success`, `--positive`, `--gap`), the dark palette on `:root`/`.irodori` and the light palette under any `[data-theme=light]` ancestor.
- Styles for every Kumiki 0.1.0 component (`km-*` classes), including the `km-frame` palettes (Rose, Mint, Iris, Gold) and corner styles used by `frame_start`.
- `irodori_css()` gives back the stylesheet as a word, baked from `irodori.css` by `tools/gen_css.py`, so an app can serve it without shipping the file. `irodori_version()` gives back the package version.
