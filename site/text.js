// Every sentence the page says, in one place. Values go in {braces}.

export const MESSAGES = {
  ui: {
    title: "Where did this e-mail really come from?",
    intro: "Paste the headers. You will see the route the message took, the point where trust ends, and what is proven about the sender.",
    privacy: "Everything happens in this tab. The page is not allowed to send anything.",
    label: "E-mail headers",
    placeholder: "Received: from …\nAuthentication-Results: …\nFrom: …",
    examples: "Try an example:",
    spoofed: "Spoofed bank", forged: "Forged proof", newsletter: "Real newsletter",
    clear: "Clear",
    howTitle: "Where do I find the headers?",
    howGmail: "Gmail: open the message, three-dot menu, Show original.",
    howOutlook: "Outlook on the web: three-dot menu, View, View message source.",
    howApple: "Apple Mail: View, Message, All Headers.",
    from: "Sender shown to you", subject: "Subject", replies: "Replies go to", sent: "Date it claims",
    checks: "What your server checked",
    spf: "SPF: may this server send for the domain?",
    dkim: "DKIM: is the signature intact?",
    dmarc: "DMARC: does either one match the sender shown?",
    notReported: "not reported", forDomain: "for {domain}", matches: "matches the sender", differs: "not the sender shown",
    findings: "Worth knowing", noFindings: "Nothing unusual in these headers.",
    route: "The route, newest first",
    boundary: "Trust ends here",
    boundaryNote: "Lines below arrived with the message. The sender can write anything in them.",
    received: "received from", unnamed: "an unnamed source", saidName: "It called itself {name}.",
    after: "{time} later", before: "{time} earlier", noTime: "no readable time",
    noRoute: "There are no Received lines, so there is no route to show.",
    ignoredLines: "{n} line(s) were not headers and were skipped.",
    source: "Source code and limits",
  },
  verdicts: {
    empty: ["No headers here", "Paste the full source of a message. A header looks like “From: someone@example.com”."],
    "no-sender": ["There is no From line", "These headers are incomplete. Copy the whole source, starting from the first line."],
    suspicious: ["Do not trust the sender shown", "These headers contradict the sender. Do not click, pay or reply; reach the person or company another way."],
    proven: ["Really sent for {domain}", "Your server confirmed the domain. That does not make the message safe: a scammer can own a domain, and a real account can be stolen."],
    unproven: ["Nothing proves this came from {domain}", "Your server checked, and no check confirms the sender shown. It may still be genuine, but the headers cannot tell you."],
    "no-checks": ["Nobody you can trust checked this", "There is no result written by your own mail server, so the sender shown is only a claim."],
  },
  findings: {
    "many-senders": ["More than one sender", "The message names several senders ({list}). Mail programs may show you a different one than the one that was checked."],
    "name-shows-other-address": ["The name hides the real address", "The name reads “{shown}”, but the message is from {real}. Many mail programs show only the name."],
    "international-domain": ["The domain uses special letters", "{domain} contains letters beyond plain a–z. They can be made to look like a well-known name. Compare it letter by letter."],
    "mixed-alphabets": ["The name mixes alphabets", "“{name}” uses letters from {alphabets}. Look-alike letters are a way around filters."],
    "dmarc-fail": ["The domain's own check failed", "Neither SPF nor DKIM connects this message to {domain}. Forwarding can cause this, and so does forgery."],
    "proves-another-domain": ["The proof is for someone else", "What passed belongs to {proven}, not {domain}. Anyone can pass checks for their own domain."],
    "spf-fail": ["The server is not on the sender's list", "SPF for {domain} says {result}. Forwarded mail often does this too."],
    "dkim-fail": ["The signature is broken", "The DKIM signature for {domain} does not fit the message. It was changed on the way, or it is fake."],
    "ignored-results": ["Some check results were ignored", "Results signed “{servers}” were not written by your server, or stand where the sender could have written them. They prove nothing."],
    "reply-goes-elsewhere": ["Your reply would go elsewhere", "Replies go to {reply}, not to {domain}. Normal for some services, common in payment fraud."],
    "bounces-elsewhere": ["Delivery reports go to another domain", "Undeliverable mail returns to {domain}. Usual for newsletters and ticket systems."],
    "date-in-future": ["The date is ahead of its arrival", "The message says it was written {ms} after your server received it."],
    "old-date": ["It arrived long after its date", "Your server received it {ms} after the date it carries. It may have waited in a queue, or the date is not true."],
    "clock-backwards": ["Time runs backwards at {host}", "That step is stamped {ms} before the one that came earlier. A wrong clock does this, and so does an invented line."],
    "no-message-id": ["No Message-ID", "Nearly every real mail program adds one. Simple scripts often do not."],
  },
};

export function fill(template, values) {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ""));
}

/** 90_000 -> "2 minutes" */
export function duration(ms) {
  const units = [["day", 86_400_000], ["hour", 3_600_000], ["minute", 60_000], ["second", 1000]];
  const [unit, size] = units.find(([, s]) => ms >= s) ?? units[3];
  return new Intl.NumberFormat("en", { style: "unit", unit, unitDisplay: "long", maximumFractionDigits: 0 }).format(Math.round(ms / size));
}
