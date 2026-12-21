// Draws the analysis. Everything from the message goes in through textContent:
// a header is written by whoever sent it.

import { analyze } from "./analyze.js";
import { SAMPLES } from "./samples.js";
import { LANGUAGES, MESSAGES, duration, fill } from "./text.js";

const $ = (id) => document.getElementById(id);
const input = $("input");
let language = pickLanguage();

function pickLanguage() {
  let saved = null;
  try { saved = localStorage.getItem("language"); } catch { /* storage may be off */ }
  if (LANGUAGES.includes(saved)) return saved;
  return navigator.language?.toLowerCase().startsWith("tr") ? "tr" : "en";
}

const say = (key, values) => fill(MESSAGES[language].ui[key], values ?? {});

function el(tag, cls, ...children) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  node.append(...children.filter((c) => c !== null && c !== undefined));
  return node;
}

const when = (ms) => (ms === null ? say("noTime") : new Date(ms).toLocaleString(language, { dateStyle: "medium", timeStyle: "medium" }));

function row(list, label, value, cls) {
  if (value) list.append(el("dt", "", label), el("dd", cls ?? "", value));
}

function verdict(r) {
  const domain = r.from.domain || r.from.address || "?";
  const [title, detail] = MESSAGES[language].verdicts[r.verdict].map((t) => fill(t, { domain }));
  return el("div", `verdict ${r.verdict}`, el("h2", "", title), el("p", "", detail));
}

function message(r) {
  const list = el("dl", "message");
  const shown = r.from.name ? `${r.from.name} <${r.from.address}>` : r.from.address;
  row(list, say("from"), shown);
  if (r.replyTo.length) row(list, say("replies"), r.replyTo.map((a) => a.address).join(", "));
  row(list, say("subject"), r.subject);
  if (r.date !== null) row(list, say("sent"), when(r.date));
  return list;
}

function checks(r) {
  const list = el("ul", "checks");
  for (const name of ["spf", "dkim", "dmarc"]) {
    const c = r.auth?.[name];
    const pass = c?.result === "pass";
    const helps = pass && (name === "dmarc" || c.aligned);
    const value = el("span", `result ${!c ? "none" : helps ? "good" : pass ? "beside" : "bad"}`, c ? c.result : say("notReported"));
    let note = null;
    if (c?.domain) note = `${say("forDomain", { domain: c.domain })}${pass ? `, ${say(c.aligned ? "matches" : "differs")}` : ""}`;
    list.append(el("li", "", el("span", "question", say(name)), value, note && el("span", "quiet", note)));
  }
  return el("section", "", el("h3", "", say("checks")), list);
}

function findings(r) {
  const section = el("section", "", el("h3", "", say("findings")));
  if (!r.findings.length) return section.append(el("p", "", say("noFindings"))), section;
  const list = el("ul", "findings");
  const order = ["danger", "warn", "info"];
  for (const f of [...r.findings].sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level))) {
    const values = { ...f.values };
    if ("ms" in values) values.ms = duration(values.ms, language);
    const [title, detail] = MESSAGES[language].findings[f.code].map((t) => fill(t, values));
    list.append(el("li", f.level, el("strong", "", title), el("span", "", detail)));
  }
  section.append(list);
  return section;
}

function stop(hop) {
  const source = hop.fromVerified ?? hop.from;
  const line = el("p", "", `${say("received")} `, el("b", "", source || say("unnamed")), hop.fromIp && !source.includes(hop.fromIp) ? ` (${hop.fromIp})` : "");
  const called = hop.fromVerified && hop.from.toLowerCase() !== hop.fromVerified && !hop.from.startsWith("[");
  let time = when(hop.time);
  if (hop.delay) time += `, ${say(hop.delay > 0 ? "after" : "before", { time: duration(Math.abs(hop.delay), language) })}`;
  return el("li", hop.trusted ? "trusted" : "claimed", el("h4", "", hop.by || "?"), line, called ? el("p", "quiet", say("saidName", { name: hop.from })) : null, el("p", "quiet", time));
}

function route(r) {
  const section = el("section", "", el("h3", "", say("route")));
  if (!r.hops.length) return section.append(el("p", "", say("noRoute"))), section;
  const list = el("ol", "route");
  r.hops.forEach((hop, i) => {
    list.append(stop(hop));
    if (i === r.trust.count - 1 && i < r.hops.length - 1) list.append(el("li", "boundary", el("strong", "", say("boundary")), el("span", "", say("boundaryNote"))));
  });
  section.append(list);
  return section;
}

function draw() {
  document.documentElement.lang = language;
  for (const node of document.querySelectorAll("[data-ui]")) node.textContent = say(node.dataset.ui);
  for (const node of document.querySelectorAll("[data-sample]")) {
    node.textContent = say(node.dataset.sample);
    node.setAttribute("aria-pressed", String(input.value === SAMPLES[node.dataset.sample]));
  }
  input.placeholder = say("placeholder");
  $("language").textContent = say("switchTo");
  $("language").lang = LANGUAGES.find((l) => l !== language);

  const r = analyze(input.value);
  const parts = [verdict(r)];
  if (r.verdict !== "empty") {
    parts.push(message(r));
    if (r.verdict !== "no-sender") parts.push(findings(r), checks(r));
    parts.push(route(r));
  }
  if (r.counts.ignoredLines) parts.push(el("p", "quiet", say("ignoredLines", { n: r.counts.ignoredLines })));
  $("report").replaceChildren(...parts);
}

let timer = 0;
input.addEventListener("input", () => {
  clearTimeout(timer);
  timer = setTimeout(draw, 150);
});
document.addEventListener("click", (event) => {
  const { sample } = event.target.dataset;
  if (sample) input.value = SAMPLES[sample];
  else if (event.target.id === "clear") input.value = "";
  else if (event.target.id === "language") {
    language = LANGUAGES.find((l) => l !== language);
    try { localStorage.setItem("language", language); } catch { /* storage may be off */ }
  } else return;
  input.scrollTo(0, 0);
  draw();
  if (event.target.id === "clear") input.focus();
});

if (!input.value) input.value = SAMPLES.spoofed;
draw();
