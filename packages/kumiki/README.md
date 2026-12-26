# Kumiki

Kumiki (組木, joinery) is a set of ready-made [Kamishibai](https://github.com/FREAK-lang-dev/kamishibai) components: buttons, fields, switches, dialogs, popovers, toasts, drawers, tabs, navigation, pagination, gauges, timelines and more. Each one is a plain FREAK task that draws into a `Koma`. Every component is on show, with its FREAK call, in the [Shiori gallery](https://shiori.freaklang.dev).

Kumiki draws markup with `km-*` classes. Its look comes from the [Irodori](../irodori) stylesheet, so add both. The `motion_*` blocks (orbit, radar, shine, heart, flip and the rest) use `mx-*` classes from Shiori's [motion.css](../../motion.css), which isn't in Irodori yet: copy it next to irodori.css if you use them.

## Use it

```toml
[dependencies]
kamishibai = "^0.3.0"
kumiki = "^0.1.0"
irodori = "^0.1.0"
```

```fk
use kamishibai::{Koma, cued, hold_int, stir_int}
use kumiki::{button, badge, progress}

task counter(k: Koma) -> void {
    pilot mut count = hold_int(k, "count", 0)
    if cued(k, "increment") { count = stir_int(k, "count", count + 1) }
    button(k, "Add one", "increment", false, false)
    badge(k, word_from_int(count) + " clicks", "pink")
    progress(k, "Charge", count * 10)
}
```

Serve `irodori_css()` at `/irodori.css` and link it in `kamishibai_head` (see the Irodori README).

## Page collections

The 32 `section_*` tasks draw Portfolio, Journal, Developer and Shop blocks. Link Irodori's `collections.css` after `irodori.css`. For example, a studio page can combine a poster, a price switch and a size picker.

```fk
use kamishibai::{Koma}
use kumiki::{section_poster, section_billing, section_sizes}

task studio(k: Koma) -> void {
    section_poster(k, "Print festival", "Paper & light", "Kyoto")
    section_billing(k, "Studio", "Pay annually", "$12 / month", "$120 / year")
    section_sizes(k, "Size", "S", "M", "L")
}
```

Pass trusted URLs to section links. Keep `section_sizes`, `section_stars` and `section_packing` outside other forms. Each creates a form to keep its radio group independent. Choices stay in the browser.

## freaklang.dev components

The 32 `freak_*` tasks include the landing page, Academy, Releases and Community blocks. Serve Irodori's `freak.css` after the base stylesheet.

```fk
use kamishibai::{Koma}
use kumiki::{freak_sitebar, freak_starfield, freak_actions}

task home(k: Koma) -> void {
    freak_sitebar(k, "FREAK", ["Home", "Academy"], ["/", "/academy"])
    freak_starfield(k, "Alpha", "Code for pilots.", "Built at freak speed.", "A systems language.")
    freak_actions(k, "Get started", "Releases", "/academy", "/releases")
}
```

Pass trusted URLs to the link helpers. Sitebar and Sitemap pair page labels with URLs in order. Serve Irodori's `FKlg2.png` at `/FKlg2.png` for their brand image. Keep Installer and Quiz outside other forms so their native radio groups stay independent. The second quiz choice is the correct one. Playground displays supplied code and output as text.

## Notes

- Interactions use native browser features (popover, dialog commands, radio groups, details), so the only script on the page is Kamishibai's client.
- Stateful and overlay helpers (dialog, pop_button, toast, drawer, tabs, pagination, commands, radios, stepper, notice, reaction, carousel, live_meter, suggest, reveal) take an `id`. Give every instance its own id.
- Pass only trusted URLs to the link helpers (`link_to`, `crumb`, `navigation`, `dropdown`, `poster`).
- `button` needs a matching cue handler in your koma, like `increment` above.


## Events, workflow and audio

For the 24 `studio_*` blocks, serve `irodori_studio_css()` at `/studio.css` after the base stylesheet. Their disclosures, checkboxes and text areas use native browser controls. Supply trusted URLs for links and an HTTPS audio source for `studio_player`.
