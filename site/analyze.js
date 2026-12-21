// What the headers prove. Findings are codes plus values; text.js words them.

import { decodeWords, getAll, parseAddresses, parseAuthResults, parseDate, parseHeaders, parseReceived } from "./parse.js";

const MINUTE = 60_000;

// Second-level registries. Not the full Public Suffix List (300 KB); an unlisted
// one makes two sites under it look related, so add it here when you meet it.
const SECOND_LEVEL = {
  tr: "com net org gov edu bel pol k12 av dr web gen biz info tv name mil bbs tel",
  uk: "co org gov ac net me ltd plc sch nhs police", br: "com net org gov edu", au: "com net org gov edu id",
  jp: "co ne or go ac ad ed gr lg", in: "co net org gov ac firm gen ind nic", nz: "co net org govt ac",
  za: "co org gov ac web net", mx: "com org gob edu net", cn: "com net org gov edu ac", kr: "co or go ac ne re",
  id: "co or go ac web", il: "co org gov ac net", th: "co or go ac in", sg: "com net org gov edu",
  hk: "com net org gov edu", tw: "com net org gov edu", my: "com net org gov edu", ar: "com net org gob edu",
  co: "com net org gov edu", ua: "com net org gov edu", eg: "com net org gov edu", sa: "com net org gov edu",
  pk: "com net org gov edu", ng: "com net org gov edu", az: "com net org gov edu", gr: "com net org gov edu",
  pl: "com net org gov edu", es: "com nom org gob edu",
};
// Hosting names where each customer gets a subdomain.
const SHARED = ["onmicrosoft.com", "github.io", "herokuapp.com", "blogspot.com", "web.app", "firebaseapp.com", "azurewebsites.net", "pages.dev", "workers.dev", "netlify.app", "vercel.app"];

export function orgDomain(host) {
  const labels = String(host ?? "").toLowerCase().split(".").filter(Boolean);
  const [second, top] = labels.slice(-2);
  const deep = SECOND_LEVEL[top]?.split(" ").includes(second) || SHARED.includes(`${second}.${top}`);
  return labels.slice(deep ? -3 : -2).join(".");
}

const isName = (h) => /\.[a-z][a-z0-9-]*$/i.test(h ?? "");

export function isPrivateIp(ip) {
  if (!ip) return false;
  // 2002:a05: is 10.5.x.x written as IPv6; Google uses it between its own servers.
  if (ip.includes(":")) return /^(::1$|fe[89ab][0-9a-f]:|f[cd][0-9a-f]{2}:|::ffff:(10|127|192\.168)\.|2002:a05:)/.test(ip);
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31)
    || (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127);
}

/**
 * How many Received headers, from the top, were written by the reader's own side.
 *
 * Each server puts its header on top, so the first one is the reader's. We walk
 * down only while a header says it took the message from inside the same
 * organisation. The first one that took it from outside is the last we can
 * believe; everything below it arrived with the message. Matching "by" names
 * alone would not do: a sender can write "by mx.google.com" below the real one.
 */
export function trustedHops(hops) {
  let home = "";
  for (let i = 0; i < hops.length; i += 1) {
    if (isName(hops[i].by)) {
      const org = orgDomain(hops[i].by);
      if (home && org !== home) return { count: i, home };
      home ||= org;
    }
    if (!cameFromInside(hops[i], home)) return { count: i + 1, home };
  }
  return { count: hops.length, home };
}

function cameFromInside(hop, home) {
  if (!hop.from && !hop.fromIp) return true; // an internal step that names no source
  if (hop.fromIp && isPrivateIp(hop.fromIp)) return true;
  if (hop.fromVerified) return orgDomain(hop.fromVerified) === home;
  // Exchange Online passes messages between its own servers over public IPv6 and
  // logs no lookup. Its outside door is always *.protection.outlook.com.
  if (home === "outlook.com" && orgDomain(hop.from) === home) return !/\.protection\.outlook\.com$/.test(hop.by);
  // With a public address and no lookup, the name is only the other side's word.
  return !hop.fromIp && (orgDomain(hop.from) === home || hop.from.toLowerCase() === "localhost");
}

function pickAuthResults(headers, received, trust) {
  const end = received[trust.count]?.index ?? Infinity; // the first header we cannot trust
  const ours = [];
  const others = [];
  for (const h of getAll(headers, "Authentication-Results")) {
    const parsed = parseAuthResults(h.value);
    // Exchange Online leaves its own name out.
    const named = parsed.server ? isName(parsed.server) && orgDomain(parsed.server) === trust.home : trust.home === "outlook.com";
    (named && h.index < end ? ours : others).push(parsed);
  }
  // A server that follows RFC 8601 removes headers that already carry its name,
  // so a second one is most likely the sender's: only the top one counts.
  return { chosen: ours[0] ?? null, ignored: [...others, ...ours.slice(1)] };
}

const domainOf = (v) => String(v ?? "").replace(/^.*@/, "").toLowerCase().replace(/\.$/, "");

export function authentication(results, fromDomain) {
  const fromOrg = orgDomain(fromDomain);
  const of = (method) => results.filter((r) => r.method === method);
  const check = (r, ...props) => {
    const domain = domainOf(props.map((p) => r.props[p]).find(Boolean));
    return { result: r.result, domain, aligned: r.result === "pass" && Boolean(domain && fromOrg) && orgDomain(domain) === fromOrg };
  };
  const best = (list) => list.find((c) => c.aligned) ?? list.find((c) => c.result === "pass") ?? list[0] ?? null;
  const spf = best(of("spf").map((r) => check(r, "smtp.mailfrom", "smtp.helo")));
  const dkim = best(of("dkim").map((r) => check(r, "header.d", "header.i")));
  const dmarc = of("dmarc")[0] ? { result: of("dmarc")[0].result } : null;
  return { spf, dkim, dmarc, proven: dmarc ? dmarc.result === "pass" : Boolean(spf?.aligned || dkim?.aligned) };
}

const ALPHABETS = [["Latin", /\p{Script=Latin}/u], ["Cyrillic", /\p{Script=Cyrillic}/u], ["Greek", /\p{Script=Greek}/u]];

export function analyze(text) {
  const { headers, ignored } = parseHeaders(text);
  const first = (name) => getAll(headers, name)[0]?.value ?? "";

  const hops = getAll(headers, "Received").map((h) => ({ ...parseReceived(h.value), index: h.index }));
  const trust = trustedHops(hops);
  hops.forEach((hop, i) => {
    hop.trusted = i < trust.count;
    // Never across the boundary: the earlier time there is only a claim.
    const earlier = i + 1 === trust.count ? null : (hops[i + 1]?.time ?? null);
    hop.delay = hop.time !== null && earlier !== null ? hop.time - earlier : null;
  });

  const fromHeaders = getAll(headers, "From");
  const senders = fromHeaders.flatMap((h) => parseAddresses(h.value));
  const from = senders[0] ?? { name: "", address: "", domain: "" };
  const fromOrg = orgDomain(from.domain);
  const elsewhere = (a) => Boolean(a?.domain && fromOrg && orgDomain(a.domain) !== fromOrg);
  const replyTo = parseAddresses(first("Reply-To"));
  const returnPath = parseAddresses(first("Return-Path"))[0] ?? null;
  const { chosen, ignored: ignoredAuth } = pickAuthResults(headers, hops, trust);
  const auth = chosen && authentication(chosen.results, from.domain);
  const date = parseDate(first("Date"));

  const findings = [];
  const add = (level, code, values = {}) => findings.push({ level, code, values });

  if (senders.length > 1) add("danger", "many-senders", { list: senders.map((s) => s.address).join(", ") });
  const shown = /[\w.+-]{1,64}@([\w-]{1,63}(?:\.[\w-]{1,63})+)/.exec(from.name.slice(0, 1000));
  if (shown && elsewhere({ domain: shown[1] })) add("danger", "name-shows-other-address", { shown: shown[0], real: from.address });
  if (/(^|\.)xn--|[^\x00-\x7f]/.test(from.domain)) add("warn", "international-domain", { domain: from.domain });
  const alphabets = ALPHABETS.filter(([, re]) => re.test(from.name)).map(([n]) => n);
  if (alphabets.length > 1) add("warn", "mixed-alphabets", { name: from.name, alphabets: alphabets.join(" + ") });

  if (auth) {
    if (auth.dmarc?.result === "fail") add("danger", "dmarc-fail", { domain: from.domain });
    const other = [auth.spf, auth.dkim].find((c) => c?.result === "pass" && c.domain && !c.aligned);
    if (!auth.proven && other) add("warn", "proves-another-domain", { proven: other.domain, domain: from.domain });
    const level = auth.proven ? "info" : "warn";
    if (/fail$/.test(auth.spf?.result ?? "")) add(level, "spf-fail", { domain: auth.spf.domain || from.domain, result: auth.spf.result });
    if (auth.dkim?.result === "fail") add(level, "dkim-fail", { domain: auth.dkim.domain || from.domain });
  }
  if (ignoredAuth.length) add("info", "ignored-results", { servers: [...new Set(ignoredAuth.map((a) => a.server || "?"))].join(", ") });

  const answersTo = replyTo.find(elsewhere);
  if (answersTo) add("warn", "reply-goes-elsewhere", { reply: answersTo.address, domain: from.domain });
  if (elsewhere(returnPath)) add("info", "bounces-elsewhere", { domain: returnPath.domain });

  const arrival = hops.filter((h) => h.trusted && h.time !== null).at(-1)?.time ?? null;
  if (date !== null && arrival !== null) {
    if (date - arrival > 10 * MINUTE) add("warn", "date-in-future", { ms: date - arrival });
    else if (arrival - date > 24 * 60 * MINUTE) add("info", "old-date", { ms: arrival - date });
  }
  for (const hop of hops) if (hop.delay !== null && hop.delay < -5 * MINUTE) add("info", "clock-backwards", { host: hop.by, ms: -hop.delay });
  if (fromHeaders.length && !getAll(headers, "Message-ID").length) add("info", "no-message-id");

  let verdict = "unproven";
  if (!headers.length) verdict = "empty";
  else if (!fromHeaders.length) verdict = "no-sender";
  else if (findings.some((f) => f.level === "danger")) verdict = "suspicious";
  else if (!auth) verdict = "no-checks";
  else if (auth.proven) verdict = "proven";

  return {
    verdict, findings, auth, from, replyTo, returnPath, date, hops, trust,
    subject: decodeWords(first("Subject")),
    counts: { headers: headers.length, ignoredLines: ignored },
  };
}
