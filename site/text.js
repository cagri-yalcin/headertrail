// Every sentence the page says, in both languages. Values go in {braces}.

export const LANGUAGES = ["en", "tr"];

export const MESSAGES = {
  en: {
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
      source: "Source code and limits", switchTo: "Türkçe",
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
  },
  tr: {
    ui: {
      title: "Bu e-posta gerçekten nereden geldi?",
      intro: "Başlıkları yapıştır. Mesajın geçtiği yolu, güvenin bittiği noktayı ve gönderen hakkında neyin kanıtlandığını gör.",
      privacy: "Her şey bu sekmede olur. Sayfanın dışarıya veri göndermesi engellidir.",
      label: "E-posta başlıkları",
      placeholder: "Received: from …\nAuthentication-Results: …\nFrom: …",
      examples: "Örnek dene:",
      spoofed: "Sahte banka", forged: "Uydurma kanıt", newsletter: "Gerçek bülten",
      clear: "Temizle",
      howTitle: "Başlıkları nerede bulurum?",
      howGmail: "Gmail: mesajı aç, üç nokta menüsü, Orijinali göster.",
      howOutlook: "Web'de Outlook: üç nokta menüsü, Görüntüle, İleti kaynağını görüntüle.",
      howApple: "Apple Mail: Görüntü, İleti, Tüm Başlıklar.",
      from: "Sana gösterilen gönderen", subject: "Konu", replies: "Yanıtların gideceği adres", sent: "İddia ettiği tarih",
      checks: "Sunucunun denetledikleri",
      spf: "SPF: bu sunucu o alan adına gönderebilir mi?",
      dkim: "DKIM: imza sağlam mı?",
      dmarc: "DMARC: ikisinden biri gösterilen gönderenle uyuşuyor mu?",
      notReported: "bildirilmemiş", forDomain: "{domain} için", matches: "gönderenle uyuşuyor", differs: "gösterilen gönderen değil",
      findings: "Bilmen gerekenler", noFindings: "Bu başlıklarda olağan dışı bir şey yok.",
      route: "İzlediği yol, en yeniden eskiye",
      boundary: "Güven burada bitiyor",
      boundaryNote: "Alttaki satırlar mesajla birlikte geldi. Gönderen oraya istediğini yazabilir.",
      received: "teslim aldığı yer", unnamed: "adı yazılmamış bir kaynak", saidName: "Kendini {name} diye tanıtmış.",
      after: "{time} sonra", before: "{time} önce", noTime: "okunabilir saat yok",
      noRoute: "Received satırı yok, bu yüzden gösterilecek bir yol da yok.",
      ignoredLines: "{n} satır başlık değildi, atlandı.",
      source: "Kaynak kod ve sınırlar", switchTo: "English",
    },
    verdicts: {
      empty: ["Burada başlık yok", "Mesajın tam kaynağını yapıştır. Başlık “From: birisi@example.com” gibi görünür."],
      "no-sender": ["From satırı yok", "Bu başlıklar eksik. Kaynağın tamamını ilk satırdan başlayarak kopyala."],
      suspicious: ["Gösterilen gönderene güvenme", "Bu başlıklar gönderenle çelişiyor. Tıklama, ödeme yapma, yanıtlama; kişiye ya da kuruma başka yoldan ulaş."],
      proven: ["Gerçekten {domain} adına gönderilmiş", "Sunucun alan adını doğruladı. Bu, mesajı güvenli yapmaz: dolandırıcının da alan adı olabilir, gerçek bir hesap da çalınabilir."],
      unproven: ["{domain} adresinden geldiğini kanıtlayan bir şey yok", "Sunucun denetlemiş, ama hiçbir denetim gösterilen göndereni doğrulamıyor. Yine de gerçek olabilir; başlıklar bunu söyleyemez."],
      "no-checks": ["Güvenebileceğin kimse bunu denetlememiş", "Kendi posta sunucunun yazdığı bir sonuç yok. Gösterilen gönderen yalnızca bir iddia."],
    },
    findings: {
      "many-senders": ["Birden fazla gönderen var", "Mesajda birkaç gönderen yazıyor ({list}). Posta programın, denetlenenden farklı birini gösterebilir."],
      "name-shows-other-address": ["İsim gerçek adresi gizliyor", "İsimde “{shown}” yazıyor ama mesaj {real} adresinden. Birçok posta programı yalnızca ismi gösterir."],
      "international-domain": ["Alan adında özel harfler var", "{domain} içinde düz a–z dışında harfler var. Bunlar bilinen bir isme benzetilebilir. Harf harf karşılaştır."],
      "mixed-alphabets": ["İsimde alfabeler karışık", "“{name}” içinde {alphabets} harfleri var. Benzer harfler, filtreleri atlatmanın bir yolu."],
      "dmarc-fail": ["Alan adının kendi denetimi başarısız", "Ne SPF ne DKIM bu mesajı {domain} ile ilişkilendiriyor. Yönlendirme de buna yol açabilir, sahtecilik de."],
      "proves-another-domain": ["Kanıt başkasına ait", "Geçen denetim {proven} için, {domain} için değil. Herkes kendi alan adının denetimini geçebilir."],
      "spf-fail": ["Sunucu, gönderenin listesinde yok", "{domain} için SPF sonucu: {result}. Yönlendirilen postalarda da sık görülür."],
      "dkim-fail": ["İmza bozuk", "{domain} için DKIM imzası mesaja uymuyor. Ya yolda değişti ya da sahte."],
      "ignored-results": ["Bazı denetim sonuçları yok sayıldı", "“{servers}” imzalı sonuçları senin sunucun yazmamış ya da gönderenin yazabileceği bir yerde duruyorlar. Hiçbir şey kanıtlamazlar."],
      "reply-goes-elsewhere": ["Yanıtın başka yere gider", "Yanıtlar {domain} yerine {reply} adresine gider. Bazı hizmetlerde normaldir, ödeme dolandırıcılığında yaygındır."],
      "bounces-elsewhere": ["Teslim raporları başka alan adına gidiyor", "Teslim edilemeyen posta {domain} adresine döner. Bültenlerde ve destek sistemlerinde olağandır."],
      "date-in-future": ["Tarihi varışından ileride", "Mesaj, sunucunun onu almasından {ms} sonra yazıldığını söylüyor."],
      "old-date": ["Tarihinden çok sonra gelmiş", "Sunucun mesajı, üzerindeki tarihten {ms} sonra almış. Kuyrukta beklemiş olabilir ya da tarih doğru değil."],
      "clock-backwards": ["{host} adımında zaman geri gidiyor", "Bu adımın saati, kendisinden önceki adımdan {ms} daha erken. Yanlış saat de buna yol açar, uydurma satır da."],
      "no-message-id": ["Message-ID yok", "Gerçek posta programlarının neredeyse hepsi ekler. Basit betikler çoğu zaman eklemez."],
    },
  },
};

export function fill(template, values) {
  return template.replace(/\{(\w+)\}/g, (_, key) => String(values[key] ?? ""));
}

/** 90_000 -> "2 minutes" in the given language. */
export function duration(ms, language) {
  const units = [["day", 86_400_000], ["hour", 3_600_000], ["minute", 60_000], ["second", 1000]];
  const [unit, size] = units.find(([, s]) => ms >= s) ?? units[3];
  return new Intl.NumberFormat(language, { style: "unit", unit, unitDisplay: "long", maximumFractionDigits: 0 }).format(Math.round(ms / size));
}
