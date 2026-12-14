# Changelog

## 0.10.0 — kenzoku (familiars)

Plugins, without splitting akuma up.

### Added
- **Kenzoku** (plugins): a Hangar package claims a name prefix with
  `kenzoku(app, name, version, needs)` and adds rites and seals named
  `name:...` through the normal API. Apps bind it with its bind task and send
  its names to it with one switchboard arm: `when ritual_kin(o) { "name" ->
  name_answer(o) _ -> mine(o) }`. Claiming checks the name, double binds,
  prefixes the app already uses, and the oldest akuma the plugin needs.
- `ritual_kin(o)`: the prefix of the current seal or rite name (`""` for the
  app's own).
- **Charms**: `charm_set`, `charm_set_int`, `charm_get`, `charm_get_int`,
  `charm_has` carry per-request values from a seal to the rite and later
  seals. Nothing is allocated until the first `charm_set`.
- `akuma_kenzoku(app)`, `kenzoku_bound(app, name)`, `akuma_version()`.
- `--routes` / `akuma_routes` list bound kenzoku.
- `examples/omikuji` (a complete kenzoku) and `examples/omikuji-shrine` (an
  app that binds it). Tests: the kenzoku suite.

### Faster
- The offering is slimmer: rarely used state (curses, uploads, runes, raw
  replies, rift and WebSocket state) lives in a side record made on
  first use, and status, content type and phase are int codes.
- Request bodies are adopted without copying, and their text is made only
  when a rite asks for it.
- Static rites are routed in one pass, and routing skips capture work for
  apps without dynamic rites.
- Queries are decoded a run at a time and looked up without building arrays;
  plain query parts are compared raw.
- Single request headers are asked of the server directly.

### Changed
- A kenzoku rite that never replies logs which switchboard arm is missing.

### Fixed
- Request headers and cookies on live requests read as empty since 0.8.1
  (live tickets were taken for fakes). They work again.
- A `/` inside a query value no longer splits it.

## 0.9.0 — kamikakushi (replies that keep going)

Streaming responses, server-sent events and WebSockets, on FREAK 0.15.
Includes 0.8.1 (yagyo), which wasn't published on its own.

### Added
- **Rifts**: `unleash_rift(app, address, port)` (loopback) and
  `unleash_rift_exposed` open akuma's own side door on raw TCP, for replies
  the 0.15 `std::http_server` can't send (it sends each reply in one piece
  and refuses `Upgrade`). A rift runs the same app (rites, seals, curses)
  with its own small HTTP/1.0 and 1.1 reader. Also `rift_next`,
  `rift_awake`, `rift_error`, `rift_port`, `rift_patience`, `rift_sleep`,
  `rift_slay`, and `rift_accept` / `rift_offering` / `rift_keep` /
  `rift_kept` for serving each socket in its own hyakki oni.
- **pour** (chunked streams): `pour_open(o, status, mime)`, `pour`,
  `pour_bytes`, `pour_end`, `pouring`. Close-delimited for HTTP/1.0 clients,
  head only for `HEAD`.
- **whisper** (server-sent events): `whisper_open`, `whisper(o, event,
  data)`, `whisper_as` (with an id), `whisper_retry`, `whisper_ping`,
  `last_event_id`. Multi-line data becomes `data:` lines; event names and
  ids with line breaks are refused.
- **possess** (WebSockets, RFC 6455): `possess`, `possess_with` (pick a
  subprotocol), `possessed`, `possessed_protocol`, `possess_patience`,
  `heed` + `heed_kind` + `heed_bytes`, `chant`, `chant_bytes`, `chant_ping`,
  `dispel`. `heed` answers pings, joins fragments, answers the client's
  close, and closes with 1002 / 1007 / 1009 on unmasked frames, bad UTF-8
  and messages over the body limit (1 MiB by default).
- pour and whisper work on fakes and the normal lair too: the pieces are
  collected and sent at `finish`, so streaming rites test with
  `offering_fake`. `possess` off a rift is a 426.
- The built-in header seals in scope (`secure_headers`, `request_id`,
  `cors`, `timer`) add their headers when a stream opens.
- `examples/rift-shrine`: a page, a poured countdown, an SSE ticker that
  resumes from `Last-Event-ID`, and a WebSocket echo.
- Tests: the wire, rift and flow suites.

### Known limits
- Without hyakki (FREAK 0.15), a rift serves one connection at a time: an
  open stream or socket holds it. Use `possess_patience`, or hyakki on 0.16.
- One request per rift connection (`Connection: close`), request bodies by
  `Content-Length` only (chunked request bodies get 501), plain HTTP (put a
  TLS proxy in front).

## 0.8.1 — yagyo (many requests at once)

### Added
- Hyakki mode: `next_request`, `offering_for`, `lair_keep` and `lair_kept`
  let each request run in its own hyakki oni, so a rite that waits on
  Postgres or a socket no longer holds up the others. In this mode each
  serve oni must call `finish(o)` itself: the forgotten-offering rescue only
  covers the `next_offering` loop. Parking needs FREAK 0.16 (oni and the
  event-loop `http_server`); on 0.15.x it runs one request at a time.
  README: "Many requests at once".
- `tests/yagyo_test.fk`.

### Faster
- Static routes are matched by a string compare before the pattern walk,
  and the path is split once per request.
- The `Allow` list is only built for a 405 or a CORS preflight.
- Request headers are copied on first use, and an empty body is never read.
- `finish` releases file bytes only when the reply was a file.

## 0.8.0 — sando (serving a site from a folder)

What moving a real C# site (FreakyWeb) onto akuma asked for.

### Added
- `divine_file(o, dir, exts)`: find the file a request asks for inside
  `dir`, with `rite_static`'s safety checks, for rites that treat some
  files specially (HTML in a layout, Markdown through emaki). One catch-all
  rite replaces a rite per file, and new files are live without a restart.
  `exts` (`"html,md"`) gives clean URLs: `/about` finds `about.html` or
  `about.md`, `/blog/` finds `blog/index.<ext>`.
- `static_clean_urls(app)`: `rite_static` / `rite_spa` serve `about.html`
  for `/about` when there's no file called `about`.
- `examples/page-shrine`: a complete HTML + Markdown site with a shared
  layout, made with `divine_file`, omens and emaki.
- README: the request lifecycle (what `finish` guarantees, early returns,
  errors, stopping), `unleash` vs `unleash_exposed`, a glossary, what
  `seal(app, "log")` does, and `use akuma` + `akuma::summon()` for shorter
  imports.
- Tests: the sando suite.

### Changed
- A static directory that is `.`, `./` or holds a `hangar.toml` is a setup
  problem: it would serve your source, config and secrets.
- Static lookups check files with one `stat` instead of reading and hashing
  every candidate (with `static_cache` off). A file over 1 MiB under a
  static rite is now the documented logged 500 instead of a 404.
- `rite_spa` serves the app shell for a missing folder path ending in `/`
  too.

### Fixed
- `lair_sleep` from a rite cut off that rite's own reply (the server was
  stopped before `finish` could send it). It now lets the reply go out and
  the loop ends after it.
- An offering the loop never `finish`ed left its client hanging and leaked
  the request. `next_offering` and `slay` now finish it (and say so once).

## 0.7.0 — kagura (serving a real site)

What serving freaklang.dev and Hangar on akuma asked for.

### Added
- `static_cache(app)`: remember each static file's ETag (up to 8192 files)
  instead of reading and hashing it on every request. About 40x faster on a
  557 KB bundle.
- `static_gzip(app)`: serve a prebuilt `foo.js.gz` for `foo.js` when the
  client takes gzip. Honors q-values, keeps the original Content-Type, adds
  `Content-Encoding: gzip`, `Vary: Accept-Encoding` and a separate ETag.
- `reply_header_set` (replace) and `reply_header_remove` for response
  headers. `reply_header` still appends.
- `header_count`, `header_name_at`, `header_value_at`: every request header,
  in order (proxies, logs).
- `reply_file_of(o)`: which file a reply will send, for "after" seals.
- Tests: the kagura suite.

### Fixed
- `seal_body_limit` above 1 MiB now raises the server's own body cap (up to
  64 MiB). Before, requests over 1 MiB got a 413 from the server whatever the
  seal said.

## 0.6.0 — hako (uploads)

### Added
- multipart/form-data uploads: `upload_has`, `upload_count`, `upload_bytes`,
  `upload_must`, `upload_bytes_at`, `upload_filename(_at)`,
  `upload_safe_filename`, `upload_type(_at)`, `upload_size`. The parser
  (`src/hako.fk`) handles quoted boundaries, preambles, transport padding,
  several files per field and empty file inputs, and says exactly what's
  wrong with a broken body (400 `bad_multipart`).
- `form_word` / `form_int` / `form_must` / ... read multipart text fields too.
- Binary request bodies: `body_bytes`, `body_bytes_of_type(o, "image/")`.
- Binary replies: `reply_bytes(o, status, mime, bytes)`.
- Tests: `offering_fake_bytes`, `reply_bytes_of`.

### Changed
- Live and fake offerings keep the raw body bytes (they used to keep only
  the text). Non-UTF-8 bodies still read as a 400 from `body_text`.

## 0.5.1 — oharai (error handling)

Every failure now says what went wrong, to the right audience.

### Added
- Curse reasons, details and fields: `curse_status`, `curse_reason`,
  `curse_detail`, `curse_field`. Every built-in failure fills them in
  (`id in the path should be a whole number`, `members[0].power should be a
  number, not a string`, ...). See the reason table in the README.
- RFC 9457 problem+json curse bodies for clients that send or ask for JSON;
  `curse_style(app, "auto" | "json" | "text")` and `curse_hide_details(app)`.
- `curse_because(o, status, detail)` and `fail(o, detail)` (500 for the
  client, the detail in the log with method, path, rite and request id).
- Validation that reports every bad field at once: JSON, rune and form
  extractors keep collecting 422s, plus `complain`, `reject_complaints`,
  `complaint_count`, `complaint_field`, `complaint_message`.
- `on_curse(app, name)`: one rite (phase "curse") that can render any curse.
- Required extractors: `query_must`, `query_must_int`, `form_must`,
  `form_must_int`, `header_must`, `cookie_must`.
- `try_unleash`, `try_unleash_exposed` and `lair_error`: start a lair without
  exiting the process. `--check` for `unleash_env` services.
- `akuma_ready`, `akuma_curse_count`, `omen_missing`.
- Metrics: `akuma_curses_total{reason=...}`, `akuma_send_failures_total`,
  `akuma_dropped_requests_total`.
- Default curse texts for 406, 408, 409, 410, 501, 502, 503 and 504.

### Fixed
- `seal(app, "rate_limit")` / `"body_limit"` without their `seal_*` call
  cursed every request (429 / 413). They're now setup problems, as are empty
  or reserved seal, wander and on_curse names, an unclosed `domain`, a missing
  static directory, `curse_text` for a non-error status and a bad `curse_style`.
- A reply status outside 200–599 was silently sent as 200; it's now a logged 500.
- A reply over 1 MiB, or a file reply that vanished before sending, made the
  server drop the connection with no answer (or send an empty 200). Both are
  now proper 500s, and a failed send is logged and counted.
- Files over 1 MiB were a misleading 404; they're a logged 500 now.
- `reply_header` accepted values with control characters and server-owned
  names like `Trailer`, which the server then dropped silently. They're
  refused (false) and logged.
- `omen_file` with a missing template rendered an empty page; `reply_omen`
  turns it into a logged 500.
- `scroll_object` didn't check that the field is an object.
- Calling `finish` twice is harmless.
- Broken requests the server already answered are counted and logged (with
  a `log` seal) instead of vanishing.

### Changed
- 4xx text bodies get a second line with the detail when there is one, and
  JSON clients get problem+json. `curse_style(app, "text")` plus
  `curse_hide_details(app)` gives the 0.5.0 bodies back.

## 0.5.0 — squeeze V3.5

Forms, cookies, content negotiation, runes, shrine lists, static files and
SPAs with ETag/304, omens, `secure_headers`, `seal_rate_limit`,
`seal_basic_auth`, `seal_only`, `rite_health`, `rite_metrics`, `--routes`,
`log_json`.

## 0.1.0

Rites, domains, seals (log, request_id, timer, cors, body_limit), curses,
the shrine, sigils, fake offerings, `unleash_env`.
