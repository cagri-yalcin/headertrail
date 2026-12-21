import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { analyze, authentication, isPrivateIp, orgDomain, trustedHops } from "../site/analyze.js";
import { parseReceived } from "../site/parse.js";
import { SAMPLES } from "../site/samples.js";
import { LANGUAGES, MESSAGES, duration, fill } from "../site/text.js";

const codes = (r) => r.findings.map((f) => f.code);
const T = (m) => `Mon, 21 Dec 2026 10:${String(m).padStart(2, "0")}:00 +0000`;
const mail = (...lines) => lines.join("\n") + "\n";
const trust = (...values) => trustedHops(values.map(parseReceived));

test("registered domains", () => {
  for (const [host, org] of [["a.b.firm.example", "firm.example"], ["mail.firm.com.tr", "firm.com.tr"], ["x.co.uk", "x.co.uk"], ["Firm.EXAMPLE.", "firm.example"], ["a.contoso.onmicrosoft.com", "contoso.onmicrosoft.com"], ["localhost", "localhost"], ["", ""]]) assert.equal(orgDomain(host), org);
});

test("private addresses", () => {
  for (const ip of ["10.1.1.1", "127.0.0.1", "192.168.1.1", "172.16.0.1", "100.64.0.1", "::1", "fd00::1", "fe80::1", "2002:a05:6402:1::1"]) assert.ok(isPrivateIp(ip), ip);
  for (const ip of ["203.0.113.8", "172.32.0.1", "100.128.0.1", "2001:db8::1", "2002:b00::1", null]) assert.ok(!isPrivateIp(ip), String(ip));
});

test("trust ends at the first header that took the message from outside", () => {
  const r = trust(
    `by 2002:a05:6402:1::1 with SMTP id a; ${T(3)}`,
    `from mail.sender.example (mail.sender.example [198.51.100.7]) by mx.google.com with ESMTPS id b; ${T(2)}`,
    `from pc (localhost [127.0.0.1]) by mail.sender.example with ESMTP id c; ${T(1)}`,
  );
  assert.deepEqual(r, { count: 2, home: "google.com" });
});

test("a forged line with our own server's name does not extend trust", () => {
  const r = trust(
    `from evil.example (evil.example [203.0.113.5]) by mx.home.example with ESMTP; ${T(3)}`,
    `from bank.example (bank.example [192.0.2.1]) by mx.home.example with ESMTPS; ${T(2)}`,
  );
  assert.equal(r.count, 1);
});

test("the name the other side gives itself is not evidence", () => {
  const below = `from a by mx.home.example; ${T(2)}`;
  assert.equal(trust(`from mx.home.example (unknown [203.0.113.5]) by mx.home.example with ESMTP; ${T(3)}`, below).count, 1);
  assert.equal(trust(`from x (helo=in.home.example [203.0.113.5]) by mx.home.example; ${T(3)}`, below).count, 1);
  assert.equal(trust(`from [203.0.113.5] (helo=in.home.example) by mx.home.example; ${T(3)}`, below).count, 1);
});

test("internal relays are walked through", () => {
  const r = trust(
    `from filter.home.example (filter.home.example [203.0.113.9]) by store.home.example with LMTP; ${T(4)}`,
    `from localhost (localhost [127.0.0.1]) by filter.home.example with ESMTP; ${T(3)}`,
    `from out.other.example (out.other.example [198.51.100.7]) by filter.home.example; ${T(2)}`,
    `from x by out.other.example; ${T(1)}`,
  );
  assert.equal(r.count, 3);
});

test("Exchange Online: inside steps, then the protection door", () => {
  const r = trust(
    `from AM5EUR.eurprd01.prod.outlook.com (2001:db8:20b::2) by DB9PR01.eurprd01.prod.outlook.com (2001:db8::1) with Microsoft SMTP Server; ${T(3)}`,
    `from fake.prod.outlook.com (203.0.113.5) by AM5EUR.mail.protection.outlook.com (10.1.1.1) with Microsoft SMTP Server; ${T(2)}`,
    `from bank by AM5EUR.mail.protection.outlook.com; ${T(1)}`,
  );
  assert.equal(r.count, 2);
});

const AR = (s, server = "mx.home.example") => `Authentication-Results: ${server}; ${s}`;
const IN = `Received: from out.bank.example (out.bank.example [198.51.100.7]) by mx.home.example with ESMTPS; ${T(2)}`;
const FROM = "From: Bank <info@bank.example>";
const REST = `Message-ID: <1@bank.example>\nDate: ${T(1)}`;

test("DMARC pass proves the domain", () => {
  const r = analyze(mail(IN, AR("dkim=pass header.d=bank.example; spf=pass smtp.mailfrom=x@bank.example; dmarc=pass header.from=bank.example"), FROM, REST));
  assert.equal(r.verdict, "proven");
  assert.deepEqual(codes(r), []);
});

test("without a DMARC result, a pass counts only for the sender's own domain", () => {
  assert.equal(analyze(mail(IN, AR("dkim=pass header.d=mail.bank.example"), FROM, REST)).verdict, "proven");
  const r = analyze(mail(IN, AR("spf=pass smtp.mailfrom=b@sender.example; dkim=pass header.i=@sender.example"), FROM, REST));
  assert.equal(r.verdict, "unproven");
  assert.deepEqual(codes(r), ["proves-another-domain"]);
});

test("DMARC fail is a danger even when SPF passed for someone else", () => {
  const r = analyze(mail(IN, AR("spf=pass smtp.mailfrom=b@evil.example; dkim=fail header.d=bank.example; dmarc=fail"), FROM, REST));
  assert.equal(r.verdict, "suspicious");
  assert.deepEqual(codes(r), ["dmarc-fail", "proves-another-domain", "dkim-fail"]);
});

test("results the sender wrote are ignored, wherever they stand", () => {
  const good = "dmarc=pass; spf=pass smtp.mailfrom=bank.example";
  const foreign = analyze(mail(IN, AR(good, "mx.evil.example"), FROM, REST));
  assert.equal(foreign.verdict, "no-checks");
  assert.deepEqual(codes(foreign), ["ignored-results"]);
  // Our own server's name, but below a Received line that came with the message.
  assert.equal(analyze(mail(IN, `Received: from a by b.evil.example; ${T(1)}`, AR(good), FROM, REST)).verdict, "no-checks");
  // Twice with our name: only the top one counts.
  const twice = analyze(mail(IN, AR("dmarc=fail"), AR(good), FROM, REST));
  assert.equal(twice.verdict, "suspicious");
  assert.ok(codes(twice).includes("ignored-results"));
  // No server name at all, on a server that is not Exchange Online.
  assert.equal(analyze(mail(IN, "Authentication-Results: spf=pass smtp.mailfrom=bank.example", FROM, REST)).verdict, "no-checks");
});

test("sender tricks", () => {
  const one = (line, ...more) => codes(analyze(mail(IN, AR("dmarc=pass"), line, REST, ...more)));
  assert.deepEqual(one('From: "service@paypal.example" <x@evil.example>'), ["name-shows-other-address"]);
  assert.deepEqual(one('From: "info@mail.bank.example" <x@bank.example>'), []);
  assert.deepEqual(one("From: a@bank.example, b@evil.example"), ["many-senders"]);
  assert.deepEqual(one("From: a@bank.example\nFrom: b@evil.example"), ["many-senders"]);
  assert.deepEqual(one("From: a@xn--bnk-5cd.example"), ["international-domain"]);
  assert.deepEqual(one("From: \u0420aypal <a@bank.example>"), ["mixed-alphabets"]);
  assert.deepEqual(one("From: \u0130brahim \u00c7a\u011fr\u0131 <a@bank.example>"), []);
  assert.deepEqual(one(FROM, "Reply-To: x@evil.example", "Return-Path: <b@sender.example>"), ["reply-goes-elsewhere", "bounces-elsewhere"]);
  assert.deepEqual(one(FROM, "Reply-To: x@help.bank.example", "Return-Path: <>"), []);
});

test("time findings", () => {
  const at = (date, earlier) => codes(analyze(mail(IN, AR("dmarc=pass"), `Received: from a by out.bank.example; ${earlier}`, FROM, "Message-ID: <1@a>", `Date: ${date}`)));
  assert.deepEqual(at(T(1), T(1)), []);
  assert.deepEqual(at(T(30), T(1)), ["date-in-future"]);
  assert.deepEqual(at("Fri, 18 Dec 2026 10:00:00 +0000", T(1)), ["old-date"]);
  // Across the boundary the earlier time is the sender's word: no conclusion from it.
  assert.deepEqual(at(T(1), T(20)), []);
  const inside = analyze(mail(`Received: from localhost by mx.home.example; ${T(1)}`, `Received: from localhost by mx.home.example; ${T(20)}`, FROM, "Message-ID: <1@a>"));
  assert.deepEqual(codes(inside), ["clock-backwards"]);
  assert.equal(inside.hops[0].delay, -19 * 60_000);
});

test("incomplete input", () => {
  assert.equal(analyze("").verdict, "empty");
  assert.equal(analyze("hello there").verdict, "empty");
  assert.equal(analyze("Subject: x\n").verdict, "no-sender");
  const r = analyze(mail(FROM));
  assert.equal(r.verdict, "no-checks");
  assert.deepEqual(codes(r), ["no-message-id"]);
  assert.equal(authentication([], "").proven, false);
});

test("the samples show what they promise", () => {
  const got = Object.fromEntries(Object.entries(SAMPLES).map(([k, v]) => [k, analyze(v)]));
  assert.deepEqual(Object.values(got).map((r) => r.verdict), ["suspicious", "no-checks", "proven"]);
  assert.deepEqual(Object.values(got).map((r) => r.trust.count), [2, 1, 2]);
  assert.equal(got.spoofed.subject, "Hesabınız askıya alındı");
});

test("samples use reserved names and addresses only", () => {
  for (const text of Object.values(SAMPLES)) {
    for (const [, d] of text.matchAll(/@([\w-]+(?:\.[\w-]+)+)/g)) assert.match(d, /\.example$/);
    for (const [ip] of text.matchAll(/\b\d+\.\d+\.\d+\.\d+\b/g)) assert.match(ip, /^(192\.0\.2|198\.51\.100|203\.0\.113|10|127)\./);
  }
});

test("every finding has words in every language, with the same blanks", async () => {
  const source = await readFile(new URL("../site/analyze.js", import.meta.url), "utf8");
  const used = [...source.matchAll(/add\([^,]+, "([\w-]+)"/g)].map((m) => m[1]);
  assert.deepEqual([...used].sort(), Object.keys(MESSAGES.en.findings).sort());
  const blanks = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const language of LANGUAGES.slice(1)) {
    for (const group of ["findings", "verdicts", "ui"]) {
      const [a, b] = [MESSAGES.en[group], MESSAGES[language][group]];
      assert.deepEqual(Object.keys(b).sort(), Object.keys(a).sort());
      for (const k of Object.keys(a)) assert.deepEqual([b[k]].flat().map(blanks), [a[k]].flat().map(blanks), k);
    }
  }
  assert.equal(fill("{a} {b}", { a: 1 }), "1 ");
  assert.equal(duration(7_200_000, "en"), "2 hours");
  assert.equal(duration(90_000, "tr"), "2 dakika");
});
