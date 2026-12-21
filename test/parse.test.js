import assert from "node:assert/strict";
import { test } from "node:test";
import { decodeWords, findIp, parseAddresses, parseAuthResults, parseDate, parseHeaders, parseReceived } from "../site/parse.js";

test("folding, blank lines, mbox line, body and junk", () => {
  const { headers, ignored } = parseHeaders("\n\nFrom x Mon\r\nA: 1\r\n\t2\r\n  3\r\nnot a header\r\nB:x\r\n\r\nC: body\r\n");
  assert.deepEqual(headers.map((h) => [h.name, h.value]), [["A", "1\t2  3"], ["B", "x"]]);
  assert.equal(ignored, 1);
});

test("encoded words", () => {
  for (const [raw, want] of [
    ["=?UTF-8?Q?Merhaba_d=C3=BCnya?=", "Merhaba dünya"], ["=?utf-8?B?xLBzdGFuYnVs?=", "İstanbul"],
    ["=?iso-8859-9?Q?=DDstanbul?=", "İstanbul"], ["a =?utf-8?q?b?= c", "a b c"],
    ["=?utf-8?q?a?= \t =?utf-8?q?b?=", "ab"], ["=?utf-8?q?=C3?= =?utf-8?q?=BC?=", "ü"],
    ["=?utf-8*en?q?x?=", "x"], ["=?nope?q?x?=", "x"], ["=?utf-8?b?!!!?=", "=?utf-8?b?!!!?="], ["plain", "plain"],
  ]) assert.equal(decodeWords(raw), want);
});

test("dates", () => {
  const ms = Date.UTC(2026, 11, 21, 7, 5, 9);
  for (const s of ["Mon, 21 Dec 2026 10:05:09 +0300 (TRT)", "21 Dec 2026 07:05:09 GMT", "Mon, 21 Dec 26 02:05:09 EST", "Mon,  21 December 2026 07:05:09.123 -0000"]) assert.equal(parseDate(s), ms, s);
  for (const s of ["", "yesterday", "31 Feb 2026 10:00:00 +0000", "1 Foo 2026 10:00:00", "1 Jan 2026 25:00:00"]) assert.equal(parseDate(s), null, s);
});

test("addresses", () => {
  assert.deepEqual(parseAddresses('"Doe, \\"J\\"" <a@X.example>, b@y.example (note), <c@z.example.>'), [
    { name: 'Doe, "J"', address: "a@X.example", domain: "x.example" },
    { name: "", address: "b@y.example", domain: "y.example" },
    { name: "", address: "c@z.example.", domain: "z.example" },
  ]);
  assert.equal(parseAddresses("=?utf-8?q?=C3=87a=C4=9Fr=C4=B1?= <a@b.example>")[0].name, "Çağrı");
  assert.equal(parseAddresses("=?utf-8?b?w4dhxJ9yxLE=?= <a@b.example>")[0].name, "Çağrı");
  assert.deepEqual(parseAddresses("<>"), [{ name: "", address: "", domain: "" }]);
  assert.deepEqual(parseAddresses(""), []);
});

test("Received, in the shapes servers write", () => {
  const p = (s) => { const r = parseReceived(s); return [r.from, r.fromVerified, r.fromIp, r.by, r.protocol]; };
  assert.deepEqual(p("from helo.example (rdns.example. [198.51.100.7]) by mx.home.example (Postfix) with ESMTPS id 1 for <a@b.example>; x"), ["helo.example", "rdns.example", "198.51.100.7", "mx.home.example", "ESMTPS"]);
  assert.deepEqual(p("from A.prod.outlook.com (2001:db8:208::12) by B.prod.outlook.com (2001:db8::1) with Microsoft SMTP Server (version=TLS1_2, cipher=X); x"), ["A.prod.outlook.com", null, "2001:db8:208::12", "b.prod.outlook.com", "Microsoft"]);
  assert.deepEqual(p("from [198.51.100.7] (helo=x.example) by mx.example with esmtp (Exim 4) id 1; x"), ["[198.51.100.7]", null, "198.51.100.7", "mx.example", "esmtp"]);
  assert.deepEqual(p("by 2002:a05:6402:1::1 with SMTP id z; x"), ["", null, null, "2002:a05:6402:1::1", "SMTP"]);
  assert.equal(parseReceived("from a by b (x; y); Mon, 21 Dec 2026 10:00:00 +0000").time, Date.UTC(2026, 11, 21, 10));
});

test("IP addresses", () => {
  assert.equal(findIp("host [IPv6:2001:db8::1]"), "2001:db8::1");
  assert.equal(findIp("12:30:45"), null);
  assert.equal(findIp("1.2.3.4.5"), null);
});

test("Authentication-Results", () => {
  const r = parseAuthResults('mx.home.example 1; spf=softfail (a; b) smtp.mailfrom="x@y.example"; dkim=pass header.i=@y.example header.s=s1; none');
  assert.equal(r.server, "mx.home.example");
  assert.deepEqual(r.results, [
    { method: "spf", result: "softfail", props: { "smtp.mailfrom": "x@y.example" } },
    { method: "dkim", result: "pass", props: { "header.i": "@y.example", "header.s": "s1" } },
  ]);
  const outlook = parseAuthResults("spf=pass (sender IP is 192.0.2.1) smtp.mailfrom=a.example; dmarc=pass action=none header.from=a.example;compauth=pass reason=100");
  assert.equal(outlook.server, "");
  assert.deepEqual(outlook.results.map((x) => [x.method, x.result]), [["spf", "pass"], ["dmarc", "pass"], ["compauth", "pass"]]);
});

test("hostile input stays fast", () => {
  for (const s of ["(", "a:", "=?", "1", '"', "=?a?q?", "x.", ":::", "\\(", "a@", "=?a?b?A?= "]) {
    const long = s.repeat(Math.ceil(300_000 / s.length));
    const start = performance.now();
    parseReceived(`from ${long}`);
    parseAuthResults(long);
    parseAddresses(long);
    decodeWords(long);
    parseDate(long);
    parseHeaders(`A: ${long}\n${` ${s}\n`.repeat(50_000)}`);
    const took = performance.now() - start;
    assert.ok(took < 2000, `${JSON.stringify(s)}: ${Math.round(took)} ms`);
  }
});
