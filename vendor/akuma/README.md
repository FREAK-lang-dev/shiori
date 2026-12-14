# akuma 悪魔

> Axum, but freaky.

A small web framework for FREAK V3.5 (0.15.x) on top of `std::http_server`.
**Rites** are routes, **seals** are middleware, **curses** are rejections, the
**shrine** is shared state, and each request is an **offering**.

```text
$ curl -X POST localhost:8080/pilots -d '{"name":"Takeru"}'
that's not even JSON-flavored.                          (415)

$ curl localhost:8080/pilots/forty
the offering is malformed. the demon is unimpressed.    (400)
```

```toml
[dependencies]
akuma = { path = "../akuma" }
```

## Hello, demon

```fk
use akuma::{Akuma, Offering, summon, rite_get, rite_post, seal, wander, unleash_env, awake, next_offering, ritual_next, ritual_name, finish, slay, path_int, scroll_word, cursed, reply_text}

task build_app() -> Akuma {
    pilot app = summon()
    seal(app, "log")                      -- optional: prints "GET /pilots/7 -> 200 (1ms)" per request
    rite_get(app, "/", "hello")
    rite_get(app, "/pilots/:id", "show_pilot")
    rite_post(app, "/pilots", "enlist")
    wander(app, "lost")
    give back app
}

-- the switchboard: every rite and custom seal name lands here
task switchboard(o: Offering) -> void {
    when ritual_name(o) {
        "hello" -> { reply_text(o, 200, "akuma is awake") }
        "show_pilot" -> { show_pilot(o) }
        "enlist" -> { enlist(o) }
        "lost" -> { reply_text(o, 404, "you wandered into the wrong world line") }
    }
}

task show_pilot(o: Offering) -> void {
    pilot id = path_int(o, "id")          -- not an int? 400 curse, already answered
    if cursed(o) { give back }
    reply_text(o, 200, "pilot #" + word_from_int(id) + " is suited up")
}

task enlist(o: Offering) -> void {
    pilot name = scroll_word(o, "name")   -- 415 / 400 / 422 curses as needed
    if cursed(o) { give back }
    reply_text(o, 201, "welcome aboard, " + name)
}

task main() {
    pilot lair = unleash_env(build_app())   -- open the port (127.0.0.1:8080 unless told otherwise)
    repeat while awake(lair) {
        pilot o = next_offering(lair)       -- wait for one request
        repeat while ritual_next(o) { switchboard(o) }   -- your seals, then the rite
        finish(o)                           -- send the reply, free the request
    }
    slay(lair)                              -- close the port
}
```

`unleash_env` follows the `freak init --template=http` contract:
`FREAK_HTTP_BIND` (default 127.0.0.1), `FREAK_HTTP_PORT` (8080),
`FREAK_HTTP_ALLOW_NON_LOOPBACK=1` to expose, and `--once` to serve one request.
`unleash(app, "127.0.0.1", 8080)` and `unleash_exposed(app, address, port)`
take the address directly.

### Words you'll meet

| akuma | HTTP / Axum | What it is |
|---|---|---|
| **summon** | `Router::new()` | make an app |
| **rite** | route + handler | a method and path pattern bound to a switchboard name |
| **wander** | `.fallback(h)` | the rite for paths no rite matches |
| **seal** | middleware / layer | runs before and after every rite (`"log"`, `"secure_headers"`, yours) |
| **offering** | request (+ its reply) | one request on its way through the ritual |
| **ritual** | the handler chain | the seal befores, the rite, the seal afters; `ritual_next` walks it |
| **curse** | rejection / error reply | a 4xx/5xx with a reason; `cursed(o)` says it happened |
| **banish** | early return from middleware | a seal answering before the rite runs |
| **shrine** | `State<T>` | shared key/value state |
| **lair** | the listening server | made by `unleash*`, closed by `slay` |
| **unleash** / **slay** | `serve` / shutdown | open / close the port |
| **omen** | template | tiny HTML templates with `[[ name ]]` |
| **sigil** / **rune** | JSON out / JSON in | building replies / reading nested request JSON |
| **divine_file** | `ServeDir` lookup | find the file a request asks for, safely |
| **rift** | a second listener | akuma's own side door for replies that keep going |
| **pour** | `Body::from_stream` | a reply sent in pieces (chunked) |
| **whisper** | `Sse` + `Event` | a server-sent event |
| **kenzoku** | a crate that plugs into the router | a plugin package: claims a name prefix, binds rites and seals |
| **charm** | request extensions | a per-request value a seal hands to the rite |
| **possess** / **heed** / **chant** / **dispel** | `WebSocketUpgrade` / `recv` / `send` / `close` | take a request over as a WebSocket, read, send, close |

### Fewer names in your `use` line

`use akuma::{...}` lists every task you call. If that list gets long, import
the package itself and call tasks through it. Type names still go in braces
(0.15 can't write `akuma::Offering` in a type position), and you can mix both:

```fk
use akuma
use akuma::{Akuma, Offering}

task build_app() -> Akuma {
    pilot app = akuma::summon()
    akuma::rite_get(app, "/", "hello")
    give back app
}
```

`use akuma::*` is a V4 feature.

### Why the switchboard?

V3.5 has no closures or task values, so a rite can't hold your handler the way
`axum::routing::get(handler)` does. Instead each rite has a *name*, and
`ritual_next` hands names back to your loop one at a time: each seal's
`before` (outermost first), the rite, then each seal's `after` in reverse.
Built-in seals and curses run inside akuma and never reach your switchboard.
When V4 can lower closures, `rite` will take the task directly and the
switchboard goes away.

If a name isn't in your `when`, nothing answers, so akuma replies 500 and
prints `rite 'x' never answered. Is it in your switchboard?`.

## The request lifecycle

**What `finish(o)` does.** It's the one call that answers and frees an
offering: it runs anything left in the ritual, sends the reply (or the curse,
or a 500 when nothing answered) and releases the request. Call it once per
`next_offering`, after the `ritual_next` loop, whatever happened.

- **Early returns are fine.** Return from a rite whenever you like
  (`if cursed(o) { give back }`); the reply so far is what `finish` sends.
- **A rite that never replies** gets a 500 (`rite 'x' never answered`), never
  a hung client.
- **Forgot `finish`?** Since 0.8 the lair finishes the previous offering
  itself on the next `next_offering` (and in `slay`) and says so once. Don't
  rely on it: the client waits until the next request arrives.
- **Calling it twice** does nothing the second time.
- **Errors.** FREAK 0.15 has no exceptions: report failures with `curse`,
  `curse_because` or `fail` and return. A crash (like an out-of-range index)
  stops the whole process, so put a supervisor (systemd, Docker
  `restart: unless-stopped`) in front of anything that matters.
- **Stopping.** `lair_sleep(lair)` from a rite lets the current reply go out,
  then `awake` turns false and your loop reaches `slay`.
- **Fake offerings** (tests) stay readable after `finish`; free them with
  `offering_release`.

**`unleash` vs `unleash_exposed`.** `unleash(app, "127.0.0.1", 8080)` only
binds loopback addresses (`127.x`, `::1`, `localhost`): only programs on the
same machine can connect. `unleash_exposed(app, "0.0.0.0", 8080)` may bind
any address, and `0.0.0.0` means *every* network interface: anyone who can
reach the machine can talk to the server. The V3.5 server is plain HTTP, one
request at a time, no TLS, so for anything public keep akuma on loopback and
put a reverse proxy (Caddy, nginx) in front, or bind `0.0.0.0` only inside a
container whose port the proxy reaches. `unleash_env` does the same with
`FREAK_HTTP_BIND` + `FREAK_HTTP_ALLOW_NON_LOOPBACK=1`. `try_unleash` and
`try_unleash_exposed` never exit; check `lair_error(lair)`.

## Many requests at once (hyakki mode)

With the [hyakki](https://hangar.freaklang.dev/units/hyakki) async runtime,
each request can run in its own oni. A rite that waits on Postgres (zou) or a
socket then parks, and the next request runs on the same thread:

```freak
task serve(request: int) -> void {
    pilot o = offering_for(lair_kept(0), request)
    repeat while ritual_next(o) { switchboard(o) }
    finish(o)
}

task gate(n: int) -> void {
    pilot lair = lair_kept(0)
    repeat while awake(lair) { detach(oni::summon("serve", next_request(lair))) }
}

task main() {
    lair_keep(unleash_env(build_app()))
    oni::summon("gate", 0)
    parade()
}
```

- `lair_keep(lair)` stores the lair and gives back its index, because an oni
  only gets an `int`. `lair_kept(i)` gets it back.
- `next_request(lair)` waits for the next request and gives back its ticket.
  Inside an oni it parks instead of blocking the thread. It gives back 0 once
  the lair is asleep or closed.
- `offering_for(lair, ticket)` turns a ticket into an offering. Broken
  requests (already answered by the server) and ticket 0 come back with an
  empty ritual, so just `finish` them.
- **Each serve oni must call `finish(o)` itself.** The forgotten-offering
  rescue only covers the `next_offering` loop: with many offerings in flight,
  the lair can't tell a forgotten one from one another oni is still writing.
- Replies can go out in any order.
- Parking needs a FREAK build with oni and the event-loop `http_server`
  (0.16). On 0.15.x the same code runs one request at a time.

This is how the showdown app (akuma + hyakki + zou) serves 32k Postgres-backed
requests a second on one core.

## Streams, events and WebSockets: the rift (0.9)

FREAK 0.15's `std::http_server` sends every reply in one piece and turns
away `Upgrade` requests. So a reply that keeps going (a log tail, a progress
feed, a chat socket) goes through a **rift**: akuma's own side door, on its
own port, with its own small HTTP/1.1 reader. It runs the same app: same
rites, same seals, same curses.

```fk
use akuma::{Offering, summon, rite_get, unleash_rift, rift_next, rift_awake, rift_error, ritual_next, ritual_name, finish}
use akuma::{pour_open, pour, whisper_open, whisper, possess, possessed, heed, heed_kind, chant}

task switchboard(o: Offering) -> void {
    when ritual_name(o) {
        "countdown" -> {
            if pour_open(o, 200, "text/plain; charset=utf-8") {
                for each i in 0..10 {
                    if not pour(o, word_from_int(10 - i) + "\n") { give back }
                    time::sleep(200)
                }
            }
        }
        "ticker" -> {
            if whisper_open(o) {
                repeat 5 times {
                    if not whisper(o, "tick", word_from_int(time::now_ms())) { give back }
                    time::sleep(1000)
                }
            }
        }
        "echo" -> {
            if possess(o) {
                repeat while possessed(o) {
                    pilot text = heed(o)
                    if heed_kind(o) == "text" { pilot sent = chant(o, "echo: " + text) }
                }
            }
        }
    }
}

task main() {
    pilot app = summon()
    rite_get(app, "/countdown", "countdown")
    rite_get(app, "/ticker", "ticker")
    rite_get(app, "/echo", "echo")
    pilot rift = unleash_rift(app, "127.0.0.1", 8081)
    if rift_error(rift) != "" { say rift_error(rift) }
    repeat while rift_awake(rift) {
        pilot o = rift_next(rift)
        repeat while ritual_next(o) { switchboard(o) }
        finish(o)
    }
}
```

| You want | Call | On the wire |
|---|---|---|
| a reply sent in pieces | `pour_open(o, status, mime)`, then `pour(o, text)` / `pour_bytes(o, buf)`, optional `pour_end(o)` | `Transfer-Encoding: chunked` (close-delimited for HTTP/1.0) |
| server-sent events | `whisper_open(o)`, `whisper(o, event, data)`, `whisper_as(o, event, data, id)`, `whisper_retry(o, ms)`, `whisper_ping(o)`, `last_event_id(o)` | `text/event-stream`, `Cache-Control: no-cache`, `X-Accel-Buffering: no` |
| a WebSocket | `possess(o)` / `possess_with(o, "proto-a, proto-b")`, then `heed(o)` + `heed_kind(o)` (`"text"`, `"binary"`, `"closed"`) + `heed_bytes(o)`, `chant(o, text)`, `chant_bytes(o, buf)`, `chant_ping(o, text)`, `dispel(o, code, reason)`, `possessed(o)`, `possess_patience(o, ms)` | RFC 6455, version 13 |

Every writer gives back `false` once the client is gone: stop there.
`finish` ends whatever is still open (the last chunk, or a 1000 close frame).

**On fakes and the normal lair**, `pour` and `whisper` still work: they
collect the pieces and send them in one reply at `finish`. So you can test a
streaming rite with `offering_fake` and read the result with
`reply_body_of`. `possess` needs a real rift and answers 426 anywhere else.

**What `heed` does for you**: answers pings, skips pongs, joins fragmented
messages, answers the client's close, refuses unmasked frames (1002), text
that isn't UTF-8 (1007) and messages over the body limit (1009, default
1 MiB, or `seal_body_limit`).

**Seals**: before seals run as usual (auth, rate limits, CORS preflight
all work). The built-in header seals in scope (`secure_headers`,
`request_id`, `cors`, `timer`) add their headers when the stream opens,
because the head goes out first. Your own after seals still run at finish,
but any headers they add arrive too late.

**One at a time on 0.15.** Without hyakki, a rift holds one connection
until it ends: a WebSocket or an event stream blocks the next client. Use
it for one-viewer tools (a dev dashboard, a build log) or put
`possess_patience(o, ms)` on sockets. With hyakki (FREAK 0.16), accept in
one oni and serve each socket in its own:

```fk
use hyakki::{parade, detach}

task gate(keeper: int) -> void {
    pilot rift = rift_kept(keeper)
    repeat while rift_awake(rift) {
        pilot sock = rift_accept(rift)
        if sock != 0 { detach(oni::summon("serve", sock)) }
    }
}

-- each oni finishes its own offering
task serve(sock: int) -> void {
    pilot o = rift_offering(rift_kept(0), sock)
    repeat while ritual_next(o) { switchboard(o) }
    finish(o)
}

task main() {
    -- ... summon, rites ...
    pilot keeper = rift_keep(unleash_rift(app, "127.0.0.1", 8081))
    oni::summon("gate", keeper)
    parade()
}
```

In an oni, wait with hyakki's `nap(ms)`, not `time::sleep`, which stops
every oni at once. Checked on a FREAK 0.16 preview: 52 WebSockets open at
once on one rift, each echoing.

**Rift limits**: HTTP/1.0 and 1.1, one request per connection
(`Connection: close`), heads up to 16 KiB and 100 headers, bodies by
`Content-Length` only (chunked request bodies get 501), body limit
`seal_body_limit` or 1 MiB, 10 s to send the request (`rift_patience`).
Plain HTTP on loopback by default; `unleash_rift_exposed` binds other
addresses. Put a TLS proxy in front (nginx: `proxy_buffering off;` and the
`Upgrade` headers for WebSockets).

## Axum → akuma

| Axum | akuma |
|---|---|
| `Router::new()` | `summon()` |
| `.route("/x/:id", get(h))` | `rite_get(app, "/x/:id", "h")` (also `rite_post/put/patch/delete/any`, `rite(app, method, ...)`) |
| `.nest("/api", ...)` | `domain(app, "/api")` ... `domain_end(app)` (they nest) |
| `.fallback(h)` | `wander(app, "h")` |
| `.layer(...)` | `seal(app, "name")` (first sealed = outermost) |
| `Path<T>` | `path_word(o, "id")`, `path_int(o, "id")` |
| `Query<T>` | `query_word(o, "q", fallback)`, `query_int(o, "page", 1)`, `query_has` |
| `Json<T>` | `scroll_word/int/bool(o, key)`, `scroll_has`, `scroll(o)` for the raw json_document |
| `HeaderMap` | `header(o, "user-agent")`, `header_has`, all of them: `header_count` + `header_name_at` / `header_value_at` |
| `State<T>` | the shrine: `shrine_get/set/_int/add/has(altar(o), key)` |
| `String` body | `body_text(o)`, `body_length(o)` |
| `IntoResponse` | `reply_text`, `reply_html`, `reply_json`, `reply_document`, `reply_status`, `reply_header`, `reply_header_set` / `reply_header_remove`, `redirect` (303) |
| `Rejection` | curses: `curse(o, status)`, `curse_because(o, 409, "why")`, `cursed(o)` |
| `Result<_, AppError>` | `fail(o, "what broke")`: 500 for the client, the details in the log |
| `HandleErrorLayer` / custom rejections | `on_curse(app, "oops")`: one rite renders every curse |
| `validator` crates | `complain(o, "name", "is too long")` + `reject_complaints(o)` |
| `Form<T>` | `form_word(o, "name", fallback)`, `form_int`, `form_has`, `form_all` |
| `Query<Vec<_>>` | `query_all(o, "tag")` |
| `Multipart` | `upload_bytes(o, "pic")`, `upload_must`, `upload_filename`, `upload_type`, `upload_size`, `upload_count` |
| `Bytes` body / response | `body_bytes(o)`, `body_bytes_of_type(o, "image/")`, `reply_bytes(o, 200, "image/png", bytes)` |
| `CookieJar` | `cookie(o, "session")`, `cookie_has`, `reply_cookie`, `clear_cookie` |
| `serde_json::Value` | runes: `rune_root`, `rune_get`, `rune_at`, `rune_count`, `rune_word/int/bool`, `scroll_object`, `scroll_list` |
| `tower_http::services::ServeDir` | `rite_static(app, "/assets", "public")`, `rite_spa`, `static_clean_urls`, `static_cache`, `static_gzip` (≈ `precompressed_gzip`), `divine_file` for your own file rites |
| templates (askama etc.) | omens: `omen(...)`, `omen_set`, `reply_omen` |
| `tower_http` layers | `seal(app, "secure_headers")`, `seal_rate_limit`, `seal_basic_auth`, `seal_only` |
| `axum::serve` | `unleash` / `unleash_exposed` / `unleash_env`, `awake`, `next_offering`, `finish`, `slay` |
| `Body::from_stream` | on a rift: `pour_open(o, 200, mime)`, `pour(o, text)`, `pour_bytes` |
| `Sse` / `Event` / `KeepAlive` | on a rift: `whisper_open(o)`, `whisper(o, event, data)`, `whisper_as` (id), `whisper_ping` |
| `WebSocketUpgrade` + `WebSocket` | on a rift: `possess(o)` / `possess_with(o, protocols)`, `heed` + `heed_kind`, `chant`, `chant_bytes`, `dispel` |

## Rites

Patterns are `/static`, `/pilots/:id` and `/files/*rest` (catch-all, last
segment only, matches at least one character). Not `{id}`: braces in a FREAK
word are string interpolation.

Matching doesn't depend on declaration order: per segment, static beats
`:param` beats `*rest`. An exact method beats `ANY`. `HEAD` rides `GET` (the
server drops the body). A path that matches with the wrong method gets a 405
with a correct `Allow` header. Trailing slashes matter (`/a/` isn't `/a`).

Captures and query values are percent-decoded (`+` is a space in queries).
Invalid encodings, invalid UTF-8 and control bytes are a 400 curse. The first
`?q=` wins when a key repeats.

Mistakes are collected instead of crashing mid-setup: conflicting rites,
unknown methods, bad patterns, double seals, a stray `domain_end`.
`akuma_problems(app)` lists them; `unleash*` prints them and exits 1.

## Seals

```fk
seal(app, "log")               -- "GET /pilots/7 -> 200 (1ms)". No query, headers or bodies.
seal(app, "request_id")        -- X-Request-Id on every reply; request_id_of(o)
seal(app, "timer")             -- X-Akuma-Ms
seal_cors(app, "http://localhost:3000")   -- exact origins only; always outermost
seal_body_limit(app, 4096)     -- 413 before your rite reads anything
seal(app, "bouncer")           -- yours
```

A custom seal comes back to your switchboard twice: `ritual_phase(o)` is
`"before"` on the way in and `"after"` on the way out. Answering during
`before` (`banish(o, 401, "...")` or any `reply_*`) stops the way in: inner
seals and the rite are skipped, but the seals that already ran still unwind,
so they can add headers to the banishment.

```fk
task bouncer(o: Offering) -> void {
    if ritual_phase(o) == "before" and header(o, "x-password") != "el psy kongroo" {
        banish(o, 401, "the seal holds. you shall not pass.")
    }
}
```

The CORS seal answers allowed preflights with 204 (methods from the matched
path, requested headers echoed, max-age 600) and refuses others with a 403. On
normal requests it adds `Access-Control-Allow-Origin` and `Vary: Origin` for
allowed origins only. There is no wildcard mode.

## Curses

| Status | Default text |
|---|---|
| 400 | the offering is malformed. the demon is unimpressed. |
| 401 | the seal holds. you shall not pass. |
| 403 | you know the words, but the demon doesn't like you. |
| 404 | nothing lives here. not even a demon. |
| 405 | wrong ritual for this altar. |
| 413 | that offering is way too heavy. the demon has a bad back. |
| 415 | that's not even JSON-flavored. |
| 422 | it's not like I wanted your JSON anyway... |
| 429 | slow down. even demons need a breather. |
| 500 | the summoning circle cracked. someone smudged the chalk. |

406, 408, 409, 410 and 501–504 have texts too; any other 4xx is "the demon
frowns." and any other 5xx "something broke on the other side of the veil."
`curse_text(app, 404, "this world line doesn't exist")` overrides one;
`curse_politely(app)` switches the rest to boring HTTP phrases.

Once an offering is cursed, the curse *is* the answer: later `reply_*` calls
are ignored, so a rite that forgets `if cursed(o) { give back }` can't paper
over a failed extractor. Only the first curse counts (except that later 422s
about other fields are collected, see below).

JSON follows Axum's `Json`: the content type must be `application/json` or
`application/*+json` (else 415), the body must parse (else 400), and the field
must exist with the right kind (else 422). Forms follow the same pattern with
`application/x-www-form-urlencoded`. `scroll_int` accepts integers only.
Strings containing NUL are refused with 422.

## When things go wrong

Every curse carries a **reason** (a stable code), a **detail** (a sentence)
and sometimes a **field**. akuma fills them in for every built-in failure:

```text
GET /pilots/abc
400 Bad Request
the offering is malformed. the demon is unimpressed.
id in the path should be a whole number
```

Clients that send JSON, or ask for it (`Accept: application/json`), get an
RFC 9457 problem document instead:

```json
{"type":"about:blank","title":"it's not like I wanted your JSON anyway...",
 "status":422,"reason":"wrong_kind","detail":"name should be a string, not a number",
 "errors":[{"field":"name","message":"should be a string, not a number"},
           {"field":"power","message":"is required"}],
 "request_id":"akuma-1795189803091-2"}
```

`curse_style(app, "text" | "json" | "auto")` picks the format (auto is the
default). `curse_hide_details(app)` keeps the reason but drops details and
field errors from 4xx bodies. **5xx details are never sent**: the client gets
the generic 500, and the log gets one line:

```text
akuma: 500 failed on POST /pilots (rite 'enlist') [akuma-1795189803091-7]: the database ate pilot 7
```

### Failing from your own code

```fk
curse_because(o, 409, "pilot 7 is already deployed")   -- 4xx with a sentence for the client
fail(o, "shrine lost pilot " + word_from_int(id))        -- 500, the sentence goes to the log
```

### Validation: every bad field at once

JSON, form and rune extractors keep going after a 422, so one response lists
every bad field (`pilots[2].name should be a string, not a number`). Add
your own checks the same way:

```fk
pilot name = scroll_word(o, "name")
pilot power = scroll_int(o, "power")
if not cursed(o) and name.length() > 40 { complain(o, "name", "needs 1 to 40 characters") }
if not cursed(o) and power < 0 { complain(o, "power", "can't be negative") }
if reject_complaints(o) { give back }      -- 422 listing all of them
```

### Required values

`query_must(o, "q")`, `query_must_int`, `header_must(o, "X-Api-Key")` and
`cookie_must(o, "session")` curse 400 when the value is missing;
`form_must(o, "name")` and `form_must_int` curse 422 and collect like the
JSON extractors.

### One rite for every curse

```fk
on_curse(app, "oops")
-- in the switchboard:
"oops" -> {
    if curse_status(o) == 404 { reply_omen(o, 404, omen_file("pages/404.html")) }
    -- no reply = the default curse body
}
```

The on_curse rite runs once per cursed offering (with `ritual_phase` "curse"),
after headers like `Allow`, `Retry-After` and `WWW-Authenticate` are set. It
can read `curse_status`, `curse_reason`, `curse_detail`, `curse_field`,
`complaint_count`, `complaint_field(o, i)` and `complaint_message(o, i)`.
`banish` is not a curse and doesn't go through it.

### Reasons

| Reason | Status | When |
|---|---|---|
| `not_found`, `method_not_allowed` | 404, 405 | routing (405 also sets `Allow`) |
| `bad_path_encoding`, `bad_path_int` | 400 | `path_word`, `path_int` |
| `bad_query_encoding`, `bad_query_int`, `missing_query` | 400 | query extractors |
| `missing_header`, `missing_cookie` | 400 | `header_must`, `cookie_must` |
| `binary_body`, `bad_json`, `bad_form_encoding` | 400 | body isn't text / JSON / a form |
| `wrong_content_type` | 415 | `scroll*`, runes, forms |
| `not_object`, `missing_field`, `wrong_kind`, `not_integer`, `nul_in_string`, `out_of_range` | 422 | JSON, runes, forms |
| `complaints` | 422 | `reject_complaints` |
| `unauthorized`, `cors_forbidden`, `body_too_large`, `rate_limited` | 401, 403, 413, 429 | built-in seals |
| `file_missing` | 404 | `reply_file`, static files |
| `failed`, `no_answer`, `missing_capture`, `bad_status`, `bad_document`, `template_missing`, `file_unreadable`, `reply_too_large`, `unknown_builtin` | 500 | your code or akuma couldn't produce a reply (logged) |
| `bad_request`, `forbidden`, `conflict`, ..., `cursed` | any | a plain `curse` / `curse_because` |

`akuma_curse_count(app, "bad_json")` and `rite_metrics`
(`akuma_curses_total{reason="..."}`) count them.

### Replies akuma won't let through

- A status outside 200–599 (from `reply_*`, or a curse that isn't 4xx/5xx): 500 `bad_status`.
- A body over 1 MiB, or a file that's missing, a directory, too big or
  unreadable when it's time to send: 500 (or 404 for a missing file), never a
  silently dropped connection.
- A header with a bad name, control characters in its value, or a
  server-owned name (`Content-Length`, `Connection`, `Trailer`, ...):
  `reply_header` gives back false and logs the header's name.
- If sending still fails (the client hung up), akuma logs it, counts it in
  `akuma_send_failures_total`, and tries a plain 500 if nothing went out yet.

### Setup mistakes

`akuma_problems(app)` (and `unleash`, which refuses to start) catches: route
conflicts, bad patterns and methods, reserved or empty rite/seal/wander/on_curse
names, `seal(app, "rate_limit")` and friends that need their `seal_*` call,
`seal_only` before `seal`, an unclosed `domain`, a static directory that
doesn't exist, `curse_text` for a non-error status, and a bad `curse_style`.
`akuma_ready(app)` prints them and gives back false; faking a request
against a broken app prints them once as a warning.

`unleash*` exits with a message when the app is broken (1), the port won't
open (1) or the settings are bad (2). `try_unleash(app, address, port)` never
exits: check `lair_error(lair)` (`""` = open). `./service --check` (with
`unleash_env`) verifies the setup without opening a port, for CI. Broken
requests the server already answered are counted in
`akuma_dropped_requests_total` (and logged when a `log` seal is on).

## Sigils (JSON replies)

```fk
pilot doc = sigil()
pilot root = sigil_root(doc)
sigil_word(doc, root, "name", "Meiya")
sigil_int(doc, root, "power", 9000)
pilot squad = sigil_array(doc, root, "squad")
sigil_push_word(doc, squad, "Takeru")
pilot unit = sigil_object(doc, root, "unit")
sigil_word(doc, unit, "model", "Takemikazuchi")
reply_document(o, 200, doc)      -- serializes and releases it
```

Also `sigil_bool`, `sigil_null`, `sigil_push_int`, `sigil_push_object`,
`sigil_text(doc)`.

## Forms, cookies and content negotiation

```fk
pilot name = form_word(o, "name", "anon")     -- application/x-www-form-urlencoded, else 415
pilot age = form_int(o, "age", 0)             -- not an int -> 422
pilot picks = form_all(o, "pick")             -- List<word>, repeated fields in order
pilot tags = query_all(o, "tag")              -- ?tag=a&tag=b
pilot session = cookie(o, "session")          -- "" when absent
pilot set = reply_cookie(o, "session", "abc123", "")   -- default: Path=/; HttpOnly; SameSite=Lax
pilot gone = clear_cookie(o, "session")
if accepts(o, "application/json") { ... }     -- honours */*, type/*, q=0
```

`reply_cookie` gives back false (and sets nothing) for names that aren't
tokens and values with spaces, quotes, `;`, `,` or `\`. Pass your own
attributes string to add `Secure`, `Max-Age` and so on.

## Runes (nested JSON)

```fk
pilot leader = scroll_object(o, "leader")
pilot name = rune_word(o, rune_get(o, leader, "name"))
pilot members = scroll_list(o, "members")
for each i in 0..rune_count(o, members) {
    total = total + rune_int(o, rune_get(o, rune_at(o, members, i), "power"))
}
if cursed(o) { give back }     -- any wrong turn above already answered 422
```

`rune_kind` gives back `"null" | "bool" | "number" | "string" | "list" |
"object" | "missing"` and `rune_has` checks a key without cursing. Curses name
the path (`members[0].power should be a number, not a string`), later rune
calls keep reporting their own fields, and calls on a failed rune give back
defaults, so one `cursed(o)` check at the end is enough.

## Uploads and binary bodies

```fk
-- <form method=post enctype=multipart/form-data> with name and a file input "pic"
pilot who = form_word(o, "who", "anon")      -- form_* read multipart text fields too
pilot pic = upload_must(o, "pic")            -- ByteBuffer, yours to release; missing -> 422
if cursed(o) {
    pic.release()
    give back
}
pilot name = upload_safe_filename(o, "pic")  -- "../../.secret:a.png" -> "secreta.png"
pilot claimed = upload_type(o, "pic")        -- what the client says; sniff before trusting it
pilot size = upload_size(o, "pic")
reply_bytes(o, 200, claimed, pic)            -- or hand it to kagami, see below
pic.release()
```

- `upload_has`, `upload_count(o, "shots")` and `upload_bytes_at(o, "shots", i)`
  (with `upload_filename_at` / `upload_type_at`) handle `<input multiple>`.
  An empty file input (`filename=""`) counts as no upload.
- `upload_bytes` gives back an empty buffer when there's no such file;
  `upload_must` also curses 422, collected with the other field errors.
- Raw bodies: `body_bytes(o)` for anything, `body_bytes_of_type(o, "image/")`
  to insist on a Content-Type (else 415; an empty body is a 400).
- `reply_bytes(o, status, mime, bytes)` sends binary replies (akuma copies
  the bytes). In tests: `offering_fake_bytes(app, method, target, bytes)` and
  `reply_bytes_of(o)`.
- Errors: a non-multipart Content-Type is a 415; a missing boundary, missing
  closing boundary, nameless part or headers that never end is a 400
  `bad_multipart` saying which. Over 256 parts is a 400 too.
- Size: the V3.5 server reads at most 1 MiB of body by default.
  `seal_body_limit` sets your limit (413 with the actual size in the detail);
  since 0.7 a limit above 1 MiB also raises the server's own cap, up to its
  64 MiB maximum.

With kagami:

```fk
pilot pic = upload_must(o, "pic")
if cursed(o) { ... }
pilot img = gaze_bytes(pic)
pic.release()
if not kagami_ok(img) {
    curse_because(o, 422, "pic isn't an image kagami can read")
    give back
}
pilot th = thumbnail(img, 256)
pilot png = etch_bytes(th, "png")
reply_bytes(o, 200, "image/png", png)
png.release()
kagami_release(th)
kagami_release(img)
```

## Static files, SPAs and omens

```fk
rite_static(app, "/assets", "public")   -- GET/HEAD /assets, /assets/, /assets/*file
rite_spa(app, "/app", "dist")           -- unknown paths without a file extension get dist/index.html
reply_file(o, "reports/today.csv")      -- one file, by a path YOU chose
```

Files up to 1 MiB (the server's response cap) go out with a MIME type from
the extension, an `ETag` (first 128 bits of the SHA-256) and
`Cache-Control: no-cache`, and `If-None-Match` gets a 304. Directories
serve their `index.html`. Path segments are decoded one at a time, and `..`,
`.`, empty segments, dotfiles, backslashes, `:` and encoded slashes all give
a 404, so `.env` and `.git` never leak. Symlinks inside the directory are
followed, so don't put links to secrets in there. Your own rites under the
same prefix still win, since static rites are catch-alls.

**Clean URLs.** `static_clean_urls(app)` lets `/about` serve `about.html`
when there's no file called `about` (and `/docs` still serves
`docs/index.html`).

**Never serve the folder the server runs in.** `rite_static(app, "/", ".")`
(or any folder holding a `hangar.toml`) is a setup problem since 0.8: it would
hand out your source, `hangar.toml`, templates and anything else lying
around. Keep public files in their own folder, like `public/` or `site/`.

### Your own file rites: `divine_file`

When some files need your code (HTML wrapped in a layout, Markdown turned
into HTML) and the rest should go out as they are, don't register a rite per
file. One catch-all rite and `divine_file` do it, with the same safety checks
as `rite_static`, and new files show up on the next request, no restart:

```fk
rite_get(app, "/", "page")
rite_get(app, "/*page", "page")
-- in the switchboard:
"page" -> {
    pilot file = divine_file(o, "site", "html,md")   -- /about -> site/about.html or site/about.md
    if file == "" {
        curse(o, 404)
        give back
    }
    if file.ends_with(".md") { in_layout(o, unroll(fs::read(file))) }   -- your layout task + emaki
    else { reply_file(o, file) }
}
```

`divine_file(o, dir, exts)` gives back the path of the file the request asks
for inside `dir`, or `""`. The request path is the rite's last capture (your
`*page`), or the whole path for rites without captures (`"/"`, `wander`). It
tries the exact file, then `name.<ext>` for each of `exts` when the last
segment has no dot, then `name/index.html` and `name/index.<ext>`. `..`,
dotfiles, empty segments, backslashes, `:` and bad encodings never match.
`"."` or `""` as `dir` is a logged 500. `examples/page-shrine` is a complete
site in this style (HTML and Markdown pages in one layout, made with emaki).

If you list files with michi (`michi_here().all_files(true)`), don't turn
that list into rites: the server's folder holds your source and config, and
michi lists dotfiles too. Serve a dedicated folder instead.

Two switches for a built site whose files don't change while it runs:

```fk
static_cache(app)   -- remember each file's ETag instead of reading + hashing it per request
static_gzip(app)    -- send foo.js.gz for foo.js when the client takes gzip
```

`static_cache` covers `rite_static`, `rite_spa`, `divine_file` and `reply_file`; it
remembers up to 8192 files (missing ones too) for the life of the process,
so restart after a deploy. On a 557 KB bundle it took akuma from about 100
to about 4,000 requests a second.

`static_gzip` looks for a `.gz` sibling you made at build time
(`gzip -9 -k -n`). When it's there and `Accept-Encoding` allows gzip
(q-values honored, so `gzip;q=0` means no), the reply carries the
sibling's bytes with `Content-Encoding: gzip`, the original's Content-Type
and its own ETag. Files with a sibling always get `Vary: Accept-Encoding`.
akuma never compresses on the fly.

To set headers by file type, use a seal's `after` phase:
`reply_file_of(o)` says which file is going out (the `.gz` one when that's
what's sent) and `reply_header_set` replaces the `Cache-Control` akuma set:

```fk
"cache" -> {
    if ritual_phase(o) == "after" and reply_file_of(o).contains("/assets/") {
        reply_header_set(o, "Cache-Control", "public, max-age=31536000, immutable")
    }
}
```

Omens are tiny HTML templates. `[[ name ]]` is replaced HTML-escaped,
`[[! name ]]` raw (trusted HTML only) and unknown names become "". Square
brackets, because braces in a FREAK word are interpolation.

```fk
pilot page = omen_file("templates/pilot.html")    -- or omen("<h1>[[ title ]]</h1>")
omen_set(page, "title", name)
omen_set_int(page, "power", power)
reply_omen(o, 200, page)                          -- renders, releases, text/html
```

## More seals

```fk
seal(app, "secure_headers")        -- nosniff, X-Frame-Options DENY, no-referrer, COOP same-origin
seal(app, "log_json")              -- {"method":..,"path":..,"status":..,"ms":..,"request_id":..}
seal_rate_limit(app, 60, 60000, "x-real-ip")   -- 60 per minute per header value -> 429 + Retry-After
seal_basic_auth(app, "yuuko", "00unit", "Yokohama Base")
seal_only(app, "basic_auth", "/admin")         -- /admin and /admin/..., not /administrator
```

The V3.5 server can't see client IP addresses, so per-client rate limits need
a header that your reverse proxy sets and strips from clients (like
`X-Real-IP`). With `""` every request shares one bucket. The limiter keeps at
most 4096 keys, then drops expired windows and pours the rest into one
shared bucket. Basic auth compares in constant time; put it behind TLS.
`auth_user(o)` gives the signed-in user name.

## Health, metrics and the route table

```fk
rite_health(app, "/healthz")    -- {"status":"awake","uptime_ms":...,"requests":...}
rite_metrics(app, "/metrics")   -- Prometheus text: requests and responses by class, uptime
```

`./service --routes` (with `unleash_env`) prints every rite, the fallback
and the seals, then exits; `akuma_routes(app)` gives the same text.
Rites are bucketed by their first static segment, so big route tables stay
quick.

## The shrine, now with lists

```fk
shrine_list_push(app, "queue", "Takeru")    -- gives back the new length
shrine_list_get(app, "queue", 0)            -- "" when out of range
shrine_list_set / shrine_list_remove / shrine_list_len / shrine_list_clear
```

## Kenzoku (plugins)

akuma stays one package with its batteries inside. What it doesn't ship
(UI circuits, sessions, OAuth, an admin panel) comes as a **kenzoku**, a
demon's familiar: an ordinary Hangar package that claims a name prefix and
adds rites and seals through the same calls your app uses.

An app binds a kenzoku and gives it one arm in the switchboard:

```fk
use akuma::{Akuma, Offering, summon, seal, rite_get, ritual_kin, ritual_name}
use omikuji::{omikuji_bind, omikuji_answer, omikuji_luck}

task build_app() -> Akuma {
    pilot app = summon()
    seal(app, "log")                 -- order still matters: log wraps omikuji's seal
    omikuji_bind(app, "/fortune")
    rite_get(app, "/", "home")
    give back app
}

task switchboard(o: Offering) -> void {
    when ritual_kin(o) {
        "omikuji" -> omikuji_answer(o)
        _ -> my_rites(o)
    }
}
```

`ritual_kin(o)` is the part of the current name before `:` (`""` for your
own names). The arm is there because V3.5 has no task values; on V4 akuma
will take the kenzoku as a value and the arm goes away. Forget the arm and the
first request to one of its rites is a 500 whose log line names the missing
arm.

### Writing one

A kenzoku exports `<name>_bind(app, ...)` and `<name>_answer(o)`, and names
everything it registers `<name>:...`:

```fk
task omikuji_bind(app: Akuma, mount: word) -> void {
    kenzoku(app, "omikuji", "0.1.0", "0.10")   -- name, its version, oldest akuma it needs
    seal(app, "omikuji:charm")
    rite_get(app, mount, "omikuji:draw")
}

task omikuji_answer(o: Offering) -> void {
    when ritual_name(o) {
        "omikuji:charm" -> omikuji_charm(o)
        "omikuji:draw" -> omikuji_draw(o)
        _ -> { }
    }
}
```

- `kenzoku(app, name, version, needs)` claims the `name:` prefix. Setup
  problems: a name that isn't lowercase letters, digits, `-` or `_`, the name
  `akuma`, binding twice, an app that already uses `name:` for its own rites
  or seals, a missing version, or an akuma older than `needs`.
- **Config** goes in your bind task's arguments. **State** goes in the shrine
  under your prefix (`shrine_set(app, "omikuji:draws", "0")`).
- **Charms** carry values from a seal to the rite and later seals within one
  request: `charm_set(o, "omikuji:luck", "daikichi")`, `charm_get`,
  `charm_get_int`, `charm_set_int`, `charm_has`. Prefix your keys; the app's
  own keys have none. They cost nothing until the first `charm_set`.
- **Extractors** are plain tasks over `Offering`. On bad input, `complain`
  (or curse with a reason from the reasons table), give back a zero value and
  keep going, so one 422 lists every bad field.
- `kenzoku_bound(app, "other")` lets kenzoku work with each other;
  `akuma_kenzoku(app)` lists what's bound, and `--routes` shows a
  `kenzoku name version` line for each.
- Files a kenzoku serves (templates, scripts) live in its code as words for
  now: 0.15 can't find a package's own files at run time.

`examples/omikuji` is a complete kenzoku (a fortune rite, a seal that hands
every rite its luck, an extractor) and `examples/omikuji-shrine` an app that
binds it.

## Testing without a socket

```fk
pilot o = offering_fake(app, "POST", "/pilots?dry=1", "{\"name\":\"Takeru\"}")
fake_header(o, "Content-Type", "application/json")
repeat while ritual_next(o) { switchboard(o) }
finish(o)
test_assert_int("created", 201, reply_status_of(o))
test_assert_word("body", "welcome aboard, Takeru", reply_body_of(o))
offering_release(o)
```

Keep `build_app` and `switchboard` out of `main.fk` (see
`examples/shrine-service`) and your tests drive the real app.

## Limits (the V3.5 server floor)

- One request at a time, one request per connection, no keep-alive, no TLS.
  Put a reverse proxy in front for anything public (see the V3.5 HTTP docs).
- A non-UTF-8 body is a 400 from `body_text`/`scroll*`; read it with
  `body_bytes` or the upload extractors instead. The server caps bodies at
  1 MiB unless `seal_body_limit` raises it (64 MiB at most).
- Shrine values are words in a linear table. Great for counters and config,
  not a database.
- No streaming, WebSockets or server-sent events on the lair: use a rift
  (see "Streams, events and WebSockets"). No compression (no deflate
  builtin): `static_gzip` serves files you compressed ahead of time.
  Multipart bodies are parsed in memory.
- Files and one-piece responses top out at 1 MiB (pour bigger ones on a
  rift).

## Develop

```sh
freak test                       # 16 suites: router, extractors, seals, kekkai, torii, shikigami, hyakki, oharai, hako, yagyo, kagura, sando, wire, rift, flow, kenzoku
cd examples/shrine-service && freak test && FREAK_HTTP_PORT=8080 freak run
cd examples/page-shrine && freak test && FREAK_HTTP_PORT=8080 freak run
cd examples/rift-shrine && freak test && freak run   # http://127.0.0.1:8081
cd examples/omikuji && freak test
cd examples/omikuji-shrine && freak test && FREAK_HTTP_PORT=8080 freak run
```

MIT licensed.
