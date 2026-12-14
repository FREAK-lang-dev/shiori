# hyakki 百鬼

*The night parade of a hundred demons.* Tokio, but freaky.

Every task you summon becomes an **oni**, a FREAK task with its own small stack.
The **parade** walks all of them on one thread. When an oni waits on a
socket, a nap, a kodama or a torii, it steps aside and the next one walks.
There is no `async` and no `await`: you write ordinary straight-line FREAK,
and `tcp::socket_*` and `time::sleep` park the oni instead of blocking the
thread.

Needs FREAK 0.16.0 "Afterburner" or newer (it ships the `oni` std hook). Pure FREAK on top of
that hook, LLVM and C backends, Linux, macOS and Windows.

```fk
use hyakki::{parade, reunite, nap}

task fetch(n: int) -> int {
    nap(10 * n)              -- this oni naps, the others keep walking
    give back n * n
}

task main() {
    pilot a = oni::summon("fetch", 3)
    pilot b = oni::summon("fetch", 1)
    say reunite(a) + reunite(b)      -- 10, after ~30 ms, not 40
    parade()
}
```

```toml
[dependencies]
hyakki = "^0.1.0"
```

## Summoning

`oni::summon("task", arg)` is a std builtin, so you call it yourself. The name
must be a string literal naming one of *your* top-level tasks that takes one
`int` and gives back `void` or `int`. It gives you a handle.

Pass anything bigger than an `int` through a module-level list (index in,
value out) or a kodama.

## Tokio phrasebook

| Tokio | hyakki | |
|---|---|---|
| `#[tokio::main]` / `block_on` | `parade()` | Run until every oni is home. Gives back how many are stuck forever (0 = clean). |
| `tokio::spawn(f)` | `oni::summon("f", x)` | Summon an oni. It starts on the next parade step. |
| `handle.await` | `reunite(h)` | Wait for it, release it, take its `int`. Works in an oni or on the main stack. |
| drop the `JoinHandle` | `detach(h)` | Nobody will reunite: it is released when it finishes. |
| `handle.abort()` | `exorcise(h)` | It wakes from whatever it waits on. Check `exorcised()` and leave. |
| `tokio::time::sleep` | `nap(ms)` | Park this oni for ms. |
| `yield_now()` | `bow()` | Step aside so the others can walk. |
| `tokio::time::timeout` | `curfew(ms)` / `missed_curfew()` | Every wait ends by the curfew. `curfew_lift()` removes it. |
| `mpsc::channel(n)` | `kodama(n)` | A channel (木霊, the echo spirit). `0` = no limit. |
| `tx.send(v)` | `k.call(v)` / `k.call_word(w)` | Waits while full. `false` once hushed. |
| `rx.recv()` | `k.hear()` / `k.hear_word()` + `k.echoed()` | Waits while empty. `echoed()` is false once it is hushed and drained. |
| drop the sender | `k.hush()` | Close it. |
| `select!` | `crossroads(ks, timeout_ms)` | Index of the first kodama with something to hear, or `-1` on timeout. |
| `Semaphore::new(n)` | `torii(n)` | A gate (鳥居). `t.enter()`, `t.leave()`, `t.slip_in()`, `t.passes()`. |
| `task::id()` | `whoami()` | The current oni, or 0 on the main stack. |

Lower level: `parade_step()` runs one step (handy inside your own loop), and
`wandering()` says how many oni have not finished.

## An echo server

```fk
use hyakki::{parade, detach}

task serve(client: int) -> void {
    pilot buf = ByteBuffer::new()
    repeat until false {
        pilot n = tcp::socket_receive(client, buf, 65536)
        if n == 0 { break }
        tcp::socket_send_all(client, buf, 0, n)
        buf.clear()
    }
    buf.release()
    tcp::socket_close(client)
}

task gate(port: int) -> void {
    pilot server = tcp::socket_listen("0.0.0.0", port, 1024)
    repeat until false {
        detach(oni::summon("serve", tcp::socket_accept(server)))
    }
}

task main() {
    oni::summon("gate", 7777)
    parade()
}
```

## A worker pool

```fk
use hyakki::{Kodama, kodama, parade, detach}

pilot jobs = kodama(64)
pilot answers = kodama(0)

task worker(id: int) -> void {
    repeat until false {
        pilot n = jobs.hear()
        if not jobs.echoed() { break }
        answers.call(n * n)
    }
}

task main() {
    repeat 4 times { detach(oni::summon("worker", 0)) }
    pilot mut i = 1
    repeat 100 times {
        jobs.call(i)                 -- main waits whenever jobs is full
        i += 1
    }
    jobs.hush()
    pilot mut total = 0
    repeat 100 times { total += answers.hear() }
    say total                        -- 338350
    parade()
}
```

## Waiting from the main stack

Every wait works on the main stack too. There, instead of parking, hyakki
keeps the parade moving until what you are waiting for happens. If nothing
could ever make it happen, it panics with a deadlock message instead of
hanging.

## Sharp edges

- **One thread.** An oni that never waits starves the rest. Sprinkle `bow()`
  into long loops.
- **Stacks are fixed size** (256 KiB by default). For deep recursion call
  `oni::stack_kib(n)` before summoning.
- **Still blocking:** `fs::*`, `process::*`, the `http` client and
  `http_server`. Only sockets and sleeps park.
- `k.echoed()` reads the result of the last `hear` on any kodama, so check it
  right after the `hear`.

## Names

| | |
|---|---|
| 百鬼夜行 hyakki yagyō | the night parade of a hundred demons: the scheduler |
| 鬼 oni | each green task |
| reunite | join |
| 祓う exorcise | cancel |
| 門限 curfew | timeout |
| 木霊 kodama | the echo spirit of the trees: a channel |
| 辻 crossroads | where spirits meet: select |
| 鳥居 torii | the shrine gate: a semaphore |

MIT licensed.
