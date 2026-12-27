import "server-only";
import nodemailer from "nodemailer";
import { getSecret, getSettings } from "./system";
import { fmtDate, fmtTL, siteUrl } from "@/lib/utils";

type Vars = { ad?: string; tarih?: string; tutar?: number; neden?: string };
const T: Record<string, (v: Vars) => { s: string; h: string; p: string[]; b: [string, string] }> = {
  hosgeldin: () => ({ s: "minikfikirler'e hoş geldiniz", h: "Hoş geldiniz!", p: ["Artık planlarınızı, materyallerinizi ve sınıf oyunlarınızı tek yerden hazırlayabilirsiniz.", "Başlamak için ilk günlük planınızı oluşturun veya hazır etkinliklere göz atın."], b: ["Çalışma alanıma git", "/panel"] }),
  "premium-basladi": (v) => ({ s: "Premium üyeliğiniz başladı", h: "Premium üyeliğiniz başladı", p: [`Tüm içerik ve araçlar ${fmtDate(v.tarih!)} tarihine kadar kullanımınıza açık.`, "Üyelik kendiliğinden yenilenmez; süre dolmadan size haber veririz."], b: ["İçerikleri keşfet", "/etkinlikler"] }),
  "odeme-basarili": (v) => ({ s: "Ödemeniz alındı", h: "Ödemeniz alındı", p: [`${fmtTL(v.tutar!)} tutarındaki ödemeniz başarıyla işlendi. Teşekkür ederiz.`, "Ödeme geçmişinizi üyelik sayfanızda görebilirsiniz."], b: ["Üyeliğimi gör", "/panel/uyelik"] }),
  "odeme-basarisiz": (v) => ({ s: "Ödemeniz tamamlanamadı", h: "Ödemeniz tamamlanamadı", p: ["Kartınızdan ücret alınmadı" + (v.neden ? `. Bankanın bildirdiği neden: ${v.neden}` : ".") , "Kart bilgilerinizi kontrol ederek tekrar deneyebilirsiniz."], b: ["Tekrar dene", "/panel/uyelik"] }),
  "uyelik-bitiyor": (v) => ({ s: "Premium üyeliğiniz yakında sona eriyor", h: "Üyeliğiniz yakında sona eriyor", p: [`Premium üyeliğiniz ${fmtDate(v.tarih!)} tarihinde sona erecek. Şimdi yenilerseniz kalan günleriniz korunur.`], b: ["Üyeliğimi yenile", "/panel/uyelik"] }),
  "uyelik-bitti": () => ({ s: "Premium üyeliğiniz sona erdi", h: "Premium üyeliğiniz sona erdi", p: ["Hazırladığınız plan ve tasarımlar silinmedi, erişiminiz sürüyor.", "Premium içeriklere dönmek için üyeliğinizi dilediğiniz zaman yenileyebilirsiniz."], b: ["Üyeliğe dön", "/panel/uyelik"] }),
};
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export function renderMail(name: keyof typeof T | string, v: Vars) {
  const m = T[name](v), url = siteUrl() + m.b[1];
  const html = `<!doctype html><html lang="tr"><body style="margin:0;background:#fffbf3;font-family:Nunito,'Segoe UI',Arial,sans-serif;color:#2f2e41"><table role="presentation" width="100%"><tr><td align="center" style="padding:32px 16px"><table role="presentation" width="560" style="max-width:100%;background:#fff;border:1px solid #ebe2d3;border-radius:16px"><tr><td style="padding:28px 32px 8px;font-size:18px;font-weight:800;color:#c4502b">minikfikirler</td></tr><tr><td style="padding:8px 32px 32px"><h1 style="font-size:24px;margin:8px 0 14px">${esc(m.h)}</h1>${v.ad ? `<p>Merhaba ${esc(v.ad)},</p>` : ""}${m.p.map((x) => `<p style="line-height:1.6">${esc(x)}</p>`).join("")}<a href="${url}" style="display:inline-block;margin-top:12px;background:#c4502b;color:#fff;text-decoration:none;font-weight:800;padding:13px 22px;border-radius:12px">${esc(m.b[0])}</a></td></tr></table><p style="font-size:12px;color:#65627a">minikfikirler.com — bağımsız eğitim materyali hizmeti</p></td></tr></table></body></html>`;
  return { subject: m.s, html, text: [v.ad ? `Merhaba ${v.ad},` : "", ...m.p, `${m.b[0]}: ${url}`].filter(Boolean).join("\n\n") };
}
/** SMTP ayarlı değilse göndermez ve bunu günlüğe yazar; çağıran akışı durdurmaz. */
export async function sendMail(to: string, name: string, v: Vars): Promise<{ sent: boolean; error?: string }> {
  try {
    const { eposta: e } = await getSettings(), pass = await getSecret("smtp:sifre");
    if (!e.sunucu || !e.gonderen || !pass) { console.warn(`[e-posta] "${name}" gönderilmedi: SMTP ayarlı değil`); return { sent: false, error: "SMTP ayarları eksik." }; }
    const t = nodemailer.createTransport({ host: e.sunucu, port: e.port, secure: e.port === 465, requireTLS: e.port !== 465, auth: { user: e.kullanici, pass }, connectionTimeout: 8000, socketTimeout: 12000 });
    await t.sendMail({ from: e.gonderen, to, ...renderMail(name, v) });
    return { sent: true };
  } catch (err) { console.error("[e-posta]", name, (err as Error).message); return { sent: false, error: (err as Error).message }; }
}
