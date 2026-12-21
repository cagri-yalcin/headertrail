# ✉️ HeaderTrail

[![tests](https://img.shields.io/github/actions/workflow/status/cagri-yalcin/headertrail/tests.yml?branch=main&label=tests&logo=github)](https://github.com/cagri-yalcin/headertrail/actions/workflows/tests.yml)
![dependencies](https://img.shields.io/badge/dependencies-none-success)
![license](https://img.shields.io/badge/license-MIT-blue)

**Paste the headers of an e-mail and see the route it took, the point where trust
ends, and what is actually proven about the sender.** English and Turkish.

### [Open HeaderTrail →](https://cagri-yalcin.github.io/headertrail/)

It starts with an invented example, so there is something to look at straight away.
Nothing you paste leaves the tab: the page's own security policy forbids every
network request after it has loaded.

![HeaderTrail showing a spoofed bank message: a red heading "Do not trust the sender shown", five findings, the SPF, DKIM and DMARC results, and the route cut in two by a red line reading "Trust ends here"](docs/screenshot.png)

## The part that is easy to get wrong

In the raw source every `Received` line and every `spf=pass` looks equal. They are
not: **the sender writes part of the headers too.** A forged message can carry a perfect
`Authentication-Results: … dmarc=pass`, put there by the forger.

HeaderTrail first works out which lines your own mail servers wrote:

1. Each server adds its `Received` line on top, so the first one is yours.
2. It walks down while a line says it took the message from inside the same
   organisation.
3. The first line that took it from outside is the last one to believe. Everything
   below arrived with the message.

Comparing server names is not enough, because a sender can write `by mx.google.com`
below the real line. So step 2 looks at where each line *took the message from*, using
the address and looked-up name your server recorded, not the name the other side
gave itself.

An `Authentication-Results` line counts only if it carries your server's name **and**
stands above that boundary. If there are two with your server's name, only the top
one counts.

## What it tells you

- **The sender:** more than one `From`, a display name that shows a different address,
  look-alike letters, replies that go to another domain.
- **The checks:** SPF, DKIM and DMARC, and for *whose* domain they passed. Anyone can
  pass SPF for a domain they own.
- **The time:** a date ahead of its arrival, a clock that runs backwards.

It never says "safe". The best verdict is "really sent for example.com", with a
reminder that a scammer can own a domain and a real account can be stolen.

## How it is checked

| Check | Result |
|---|---|
| `npm test` | 25 tests: forged lines, forged results, Gmail, Exchange and Postfix shapes, hostile input |
| `python3 scripts/compare_with_python.py 20000` | 20,000 generated messages (folded, encoded, three charsets) read the same as with Python's `email` library |
| `python3 scripts/browser_check.py` | real Chromium at desktop and phone size: no request after loading, markup in a header stays text, no sideways scroll |

All three run on every push, and the page is published only if they pass. The
comparison with Python found a real bug before release: `=` in a display name gained
spaces around it.

## Limits

- **It does not verify anything itself.** No DNS lookups, no signature checks: that
  would mean sending your data somewhere. It reports what your server found.
- **It assumes the top `Received` line is your provider's.** Headers copied from the
  *sender's* side, or cut off at the top, give a wrong boundary.
- **When unsure, it stops early.** If your provider hands mail between servers under
  different organisation names, real internal steps can land below the line. That
  errs towards less trust.
- **Forwarded mail and mailing lists** often fail SPF or DKIM although genuine.
- **Domain grouping uses a short built-in list** (`.com.tr`, `.co.uk` and so on), not
  the full Public Suffix List.
- Server formats were built from documented shapes and invented samples, not from a
  collection of real mail.

## Run it locally

```bash
git clone https://github.com/cagri-yalcin/headertrail
cd headertrail && python3 -m http.server -d site
```

Plain HTML, CSS and JavaScript modules in `site/`; no build step.

Built with Claude (an AI assistant). Every example is invented: names end in
`.example` and addresses are from documentation ranges.

## License

MIT. The [Archivo](https://github.com/Omnibus-Type/Archivo) typeface is under the
[SIL Open Font License](site/fonts/LICENSE-Archivo.txt).
