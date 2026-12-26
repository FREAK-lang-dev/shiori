# Irodori

Irodori (彩り, "colouring") is the stylesheet behind [Kumiki](../kumiki) and the [Shiori gallery](https://shiori.freaklang.dev). It holds the colour tokens, a dark and a light palette, a small base reset and the look of every Kumiki component. There is no CSS build step.

## Use it

```toml
[dependencies]
irodori = "^0.1.0"
```

Serve the stylesheet from your app and link it before your own CSS:

```fk
use akuma::{rite_get, reply_text, reply_header_set}
use irodori::{irodori_css}

-- in your app setup
rite_get(app, "/irodori.css", "irodori")

-- in your dispatcher
"irodori" -> {
    reply_text(req, 200, irodori_css())
    reply_header_set(req, "Content-Type", "text/css; charset=utf-8")
}
```

With Kamishibai, add `<link rel='stylesheet' href='/irodori.css'>` through `kamishibai_head`.

For Kumiki's `section_*` components, import `irodori_collections_css` and serve its return value at `/collections.css` using the same CSS content type. Add `<link rel="stylesheet" href="/collections.css">` after the base stylesheet. Pages without those components can omit this file.

For the `freak_*` components, serve `irodori_freak_css()` at `/freak.css` and link it after the base stylesheet. These blocks can run independently of `collections.css`. Set `--accent` to `#e040fb` to use the freaklang.dev accent.

When you use Sitebar or Sitemap, serve this package's `FKlg2.png` asset at `/FKlg2.png` with the `image/png` content type. For the matching tab icon, add `<link rel="icon" type="image/png" href="/FKlg2.png">` to the page head. The image is the unmodified [freaklang.dev PNG](https://github.com/FREAK-lang-dev/freaklang.dev/blob/df5cee61c8cc91f0293baded369dfa1413e4809b/apps/main-site/public/FKlg2.png).

## Themes and tokens

Dark is the default and lives on `:root` (and on `.irodori`). Put `data-theme="light"` on any element to switch that subtree to the light palette. Add the `irodori` class to your root element if you also want its background, text colour and font.

Override any token on any element to recolour everything inside it:

| Token | Meaning |
|---|---|
| `--bg`, `--surface`, `--raised` | page, card and hover backgrounds |
| `--border` | lines and outlines |
| `--text`, `--muted` | main and secondary text |
| `--accent`, `--wash` | the highlight colour and its soft background |
| `--success`, `--positive` | success text and its background |
| `--gap` | padding inside alerts, cards and code blocks |
| `--corner` | corner radius used by the newer components (and by `frame_start` frames) |

## Editing

After editing `irodori.css`, `collections.css`, `freak.css` or `studio.css`, run `python3 tools/gen_css.py` to rebake `src/irodori.fk`. CI runs `python3 tools/gen_css.py --check` and the package test, which compares each baked stylesheet with its source byte for byte.


## Events, workflow and audio

For the 24 `studio_*` blocks, serve `irodori_studio_css()` at `/studio.css` after the base stylesheet. Their disclosures, checkboxes and text areas use native browser controls. Supply trusted URLs for links and an HTTPS audio source for `studio_player`.
