// Parsing only: raw text in, plain objects out. No opinions here.

export const MAX_INPUT = 1_000_000;

/** Split pasted text into headers, unfolding continuation lines. The body is dropped. */
export function parseHeaders(text) {
  const lines = String(text).slice(0, MAX_INPUT).replace(/^\ufeff/, "").replace(/\r\n?/g, "\n").split("\n");
  const headers = [];
  let ignored = 0;
  let current = null;
  for (const line of lines) {
    if (line.trim() === "") {
      if (headers.length) break; // the first blank line ends the headers
      continue;
    }
    if (/^[ \t]/.test(line) && current) {
      current.parts.push(line);
      continue;
    }
    const m = /^([!-9;-~]+)[ \t]*:(.*)$/.exec(line);
    if (!m) {
      if (!/^>?From /.test(line)) ignored += 1; // an mbox separator is expected
      continue;
    }
    current = { name: m[1], parts: [m[2]], index: headers.length };
    headers.push(current);
  }
  for (const h of headers) {
    h.value = h.parts.join("").trim();
    delete h.parts;
  }
  return { headers, ignored };
}

export function getAll(headers, name) {
  const wanted = name.toLowerCase();
  return headers.filter((h) => h.name.toLowerCase() === wanted);
}

// ------------------------------------------------------- encoded words (RFC 2047)

function wordBytes(encoding, text) {
  if (encoding === "B") {
    try {
      return Array.from(atob(text.replace(/=+$/, "")), (c) => c.charCodeAt(0));
    } catch {
      return null;
    }
  }
  const out = [];
  for (let i = 0; i < text.length; i += 1) {
    const hex = text.slice(i + 1, i + 3);
    if (text[i] === "=" && /^[0-9a-f]{2}$/i.test(hex)) {
      out.push(parseInt(hex, 16));
      i += 2;
    } else {
      out.push(text[i] === "_" ? 32 : text.charCodeAt(i) & 255);
    }
  }
  return out;
}

function decodeBytes(bytes, charset) {
  try {
    return new TextDecoder(charset).decode(Uint8Array.from(bytes));
  } catch {
    return new TextDecoder("utf-8").decode(Uint8Array.from(bytes)); // unknown charset name
  }
}

export function decodeWords(value) {
  const pattern = /=\?([^?\s*=]{1,40})(?:\*[^?\s]{0,20})?\?([bq])\?([^?\s]*)\?=/gi;
  const pieces = [];
  let last = 0;
  for (const m of value.matchAll(pattern)) {
    const between = value.slice(last, m.index);
    // Space between two encoded words is folding, not text.
    if (between && !(pieces.at(-1)?.bytes && between.trim() === "")) pieces.push({ text: between });
    const bytes = wordBytes(m[2].toUpperCase(), m[3]);
    const charset = m[1].toLowerCase();
    const before = pieces.at(-1);
    if (!bytes) pieces.push({ text: m[0] });
    // One character may be split across two words of the same charset.
    else if (before?.bytes && before.charset === charset) for (const b of bytes) before.bytes.push(b);
    else pieces.push({ bytes, charset });
    last = m.index + m[0].length;
  }
  pieces.push({ text: value.slice(last) });
  return pieces.map((p) => (p.bytes ? decodeBytes(p.bytes, p.charset) : p.text)).join("");
}

// ----------------------------------------------------------------- small tokenizer

/** Words, "quoted strings", (comments, nested) and separators. */
export function tokenize(value) {
  const tokens = [];
  let i = 0;
  while (i < value.length) {
    const c = value[i];
    if (/\s/.test(c)) {
      i += 1;
    } else if (c === "(") {
      const start = i;
      let depth = 0;
      for (; i < value.length; i += 1) {
        if (value[i] === "\\") i += 1;
        else if (value[i] === "(") depth += 1;
        else if (value[i] === ")" && --depth === 0) break;
      }
      tokens.push({ type: "comment", text: value.slice(start + 1, i) });
      i += 1;
    } else if (c === '"') {
      const chars = [];
      for (i += 1; i < value.length && value[i] !== '"'; i += 1) {
        if (value[i] === "\\") i += 1;
        chars.push(value[i] ?? "");
      }
      i += 1;
      tokens.push({ type: "quoted", text: chars.join("") });
    } else if (";,<>=".includes(c)) {
      tokens.push({ type: c, text: c });
      i += 1;
    } else {
      const start = i;
      while (i < value.length && !/[\s;,<>=("]/.test(value[i])) i += 1;
      tokens.push({ type: "word", text: value.slice(start, i) });
    }
  }
  return tokens;
}

// ------------------------------------------------------------------------- dates

const MONTHS = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
const ZONES = { edt: -240, est: -300, cdt: -300, cst: -360, mdt: -360, mst: -420, pdt: -420, pst: -480 };
const DATE = /(?:^|\s)(\d{1,2})[\s-]([a-z]{3})[a-z]{0,6}[\s-](\d{4}|\d{2})\s(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d{1,9})?(?:\s([+-]\d{4}|[a-z]{1,4}))?(?:\s|$)/i;

/** RFC 5322 date to epoch milliseconds, or null. Date.parse differs between browsers. */
export function parseDate(text) {
  const words = tokenize(text.slice(0, 500)).filter((t) => t.type === "word");
  const m = DATE.exec(words.map((t) => t.text).join(" "));
  if (!m) return null;
  const month = MONTHS.indexOf(m[2].toLowerCase());
  let year = Number(m[3]);
  if (m[3].length === 2) year += year < 69 ? 2000 : 1900;
  const [day, hour, minute, second] = [m[1], m[4], m[5], m[6] ?? 0].map(Number);
  if (month < 0 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 60) return null;
  const midnight = Date.UTC(year, month, day);
  if (new Date(midnight).getUTCDate() !== day) return null; // 31 February
  let offset = 0;
  if (/^[+-]/.test(m[7] ?? "")) {
    const n = Number(m[7].slice(1));
    offset = (Math.floor(n / 100) * 60 + (n % 100)) * (m[7][0] === "-" ? -1 : 1);
  } else if (m[7]) {
    offset = ZONES[m[7].toLowerCase()] ?? 0;
  }
  return midnight + ((hour * 60 + minute - offset) * 60 + second) * 1000;
}

// --------------------------------------------------------------------- addresses

/** "Name" <user@host>, ... -> [{name, address, domain}] */
export function parseAddresses(value) {
  const out = [];
  let words = [];
  let address = null;
  let inside = false;
  const flush = () => {
    let name = decodeWords(words.map((w) => w.text).join(" ").trim());
    if (address === null && name.includes("@") && words.every((w) => w.type === "word")) {
      address = words.map((w) => w.text).join("");
      name = "";
    }
    if (address !== null || name) {
      const at = (address ?? "").lastIndexOf("@");
      out.push({
        name,
        address: address ?? "",
        domain: at < 0 ? "" : address.slice(at + 1).toLowerCase().replace(/\.$/, ""),
      });
    }
    words = [];
    address = null;
  };
  // "=" separates nothing in an address, so hide it from the tokenizer.
  for (const t of tokenize(value.replaceAll("=", "\u0001"))) {
    const text = t.text.replaceAll("\u0001", "=");
    if (t.type === "<") {
      inside = true;
      address = "";
    } else if (t.type === ">") inside = false;
    else if (inside) address += text;
    else if (t.type === "," || t.type === ";") flush();
    else if (t.type !== "comment") words.push({ type: t.type === "quoted" ? "quoted" : "word", text });
  }
  flush();
  return out;
}

// ---------------------------------------------------------------------- Received

const OCTET = "(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)";
const IPV4 = new RegExp(`(?<![\\d.])(?:${OCTET}\\.){3}${OCTET}(?![\\d.])`);

export function findIp(text) {
  for (const word of text.split(/[\s[\]()=;,]+/)) {
    const w = word.replace(/^IPv6:/i, "").toLowerCase();
    // At least two colons and a group of three digits, or "::": not a clock time.
    if (/^[0-9a-f:.]{3,45}$/.test(w) && (w.includes("::") || w.split(":").length === 8)) return w;
    const v4 = w.length <= 60 ? IPV4.exec(w) : null;
    if (v4) return v4[0];
  }
  return null;
}

const isHost = (w) => w.length <= 253 && /^[a-z0-9_-]+(?:\.[a-z0-9_-]+)*\.[a-z][a-z0-9-]*\.?$/i.test(w);
const cleanHost = (h) => h.toLowerCase().replace(/\.$/, "");
const CLAUSES = ["from", "by", "via", "with", "id", "for"];

export function parseReceived(value) {
  const tokens = tokenize(value);
  const end = tokens.map((t) => t.type).lastIndexOf(";");
  const words = {};
  const comments = {};
  let key = null;
  for (const t of end < 0 ? tokens : tokens.slice(0, end)) {
    const lower = t.text.toLowerCase();
    if (t.type === "word" && CLAUSES.includes(lower) && !(lower in words)) {
      key = lower;
      words[key] = [];
      comments[key] = [];
    } else if (key && t.type === "comment") comments[key].push(t.text);
    else if (key && (t.type === "word" || t.type === "quoted")) words[key].push(t.text);
  }
  const beside = (comments.from ?? []).join(" ");
  // The name inside the parentheses comes from the server's own DNS lookup. The
  // word after "from" is only what the other side said its name was, and so is
  // anything written as helo=.
  const looked = /helo[= ]/i.test(beside) ? null : beside.split(/[\s[\]()=]+/).find((w) => isHost(w));
  const from = words.from?.[0] ?? "";
  return {
    from,
    fromVerified: looked ? cleanHost(looked) : null,
    fromIp: findIp(beside) ?? findIp(from),
    by: cleanHost(words.by?.[0] ?? ""),
    protocol: words.with?.[0] ?? "",
    time: end < 0 ? null : parseDate(value.slice(value.lastIndexOf(";") + 1)),
    raw: value,
  };
}

// -------------------------------------------------------- Authentication-Results

/** RFC 8601 header -> { server, results: [{method, result, props}] } */
export function parseAuthResults(value) {
  const parts = [[]];
  for (const t of tokenize(value)) {
    if (t.type === ";") parts.push([]);
    else if (t.type !== "comment") parts.at(-1).push(t);
  }
  let server = "";
  const results = [];
  parts.forEach((tokens, n) => {
    const pairs = [];
    for (let i = 0; i < tokens.length; i += 1) {
      if (tokens[i + 1]?.type === "=") {
        pairs.push([tokens[i].text.toLowerCase(), tokens[i + 2]?.text ?? ""]);
        i += 2;
      } else if (n === 0 && !server && !pairs.length && tokens[i].type !== "=") {
        server = cleanHost(tokens[i].text);
      }
    }
    if (!pairs.length) return;
    const [[method, result], ...props] = pairs;
    results.push({ method: method.split("/")[0], result: result.toLowerCase(), props: Object.fromEntries(props) });
  });
  return { server, results };
}
