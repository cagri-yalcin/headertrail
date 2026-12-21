"""Compare site/parse.js with Python's standard e-mail library on generated headers.

    python3 scripts/compare_with_python.py [count]

Python writes messages with folded, encoded headers in several charsets; both
sides read them back and must agree on values, addresses and dates.
"""

from __future__ import annotations

import json
import random
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from email import message_from_string
from email.header import Header, decode_header, make_header
from email.utils import format_datetime, formataddr, getaddresses, parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WORDS = "hesap güncelleme İstanbul Çağrı naïve Привет 日本語 invoice re: 50% a=b _x_ ?? şifre öğle € long-word-without-any-break".split()
NAMES = ["Çağrı Yalçın", "Doe, Jane", 'The "Boss"', "Plain Name", "Ğ", "山田 太郎", "a.b (sales)", "O'Neil", "=weird=", "back\\slash"]
CHARSETS = ["utf-8", "iso-8859-9", "windows-1254", "utf-8"]

READER = """
import { parseHeaders, getAll, decodeWords, parseAddresses, parseDate } from "./site/parse.js";
let input = ""; for await (const c of process.stdin) input += c;
console.log(JSON.stringify(JSON.parse(input).map((raw) => {
  const { headers } = parseHeaders(raw);
  const v = (n) => getAll(headers, n)[0]?.value ?? "";
  return { subject: decodeWords(v("Subject")), to: parseAddresses(v("To")).map((a) => [a.name, a.address]), date: parseDate(v("Date")) };
})));
"""


def encode(text: str, charset: str) -> str:
    try:
        text.encode(charset)
    except UnicodeEncodeError:
        charset = "utf-8"
    return Header(text, charset, maxlinelen=rng.choice([40, 76]), header_name="Subject").encode()


def generate() -> str:
    subject = " ".join(rng.choices(WORDS, k=rng.randint(1, 14)))
    people = [
        (rng.choice(NAMES), f"user{i}@{rng.choice(['a', 'mail.b'])}.example")
        for i in range(rng.randint(1, 4))
    ]
    zone = timezone(timedelta(minutes=rng.choice([-720, -300, 0, 180, 330, 765])))
    when = datetime(2026, 1, 1, tzinfo=zone) + timedelta(seconds=rng.randint(-(10**9), 10**8))
    newline = rng.choice(["\n", "\r\n"])
    to = ",\n ".join(formataddr(p, charset="utf-8") for p in people)
    text = f"Subject: {encode(subject, rng.choice(CHARSETS))}\nTo: {to}\nDate: {format_datetime(when)}\n\nbody: x\n"
    return text.replace("\n", newline)


def expected(raw: str) -> dict[str, object]:
    message = message_from_string(raw)
    one_line = {k: v.replace("\r\n", "").replace("\n", "") for k, v in message.items()}
    return {
        "subject": str(make_header(decode_header(one_line["Subject"]))),
        "to": [[str(make_header(decode_header(n))), a] for n, a in getaddresses([one_line["To"]])],
        "date": int(parsedate_to_datetime(one_line["Date"]).timestamp() * 1000),
    }


count = int(sys.argv[1]) if len(sys.argv) > 1 else 5000
rng = random.Random(20261222)
messages = [generate() for _ in range(count)]
run = subprocess.run(
    ["node", "--input-type=module", "-e", READER],
    input=json.dumps(messages), capture_output=True, text=True, check=True, cwd=ROOT, encoding="utf-8",
)
wrong = [(m, e, g) for m, e, g in zip(messages, map(expected, messages), json.loads(run.stdout), strict=True) if e != g]
for m, e, g in wrong[:5]:
    print(m, "\n  python:", e, "\n  ours:  ", g, "\n")
print(f"{count - len(wrong)} of {count} generated messages read the same as Python's email library")
sys.exit(bool(wrong))
