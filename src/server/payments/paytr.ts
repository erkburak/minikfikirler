import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentProvider } from "./types";
import { siteUrl } from "@/lib/utils";
const hmac = (t: string, key: string) => createHmac("sha256", key).update(t).digest("base64");
/** PayTR iFrame API. Kart bilgisi yalnızca PayTR'nin sayfasında girilir. */
export const paytr: PaymentProvider = {
  id: "paytr", ad: "PayTR", ack: "OK",
  secrets: [{ key: "merchant_id", ad: "Mağaza no" }, { key: "merchant_key", ad: "Mağaza parola" }, { key: "merchant_salt", ad: "Mağaza gizli anahtar" }],
  async createCheckout(c, s) {
    const basket = Buffer.from(JSON.stringify([[c.planName, (c.amountKurus / 100).toFixed(2), 1]])).toString("base64"), test = c.test ? "1" : "0", amount = String(c.amountKurus);
    const sig = hmac(s.merchant_id + c.ip + c.orderId + c.email + amount + basket + "1" + "0" + "TL" + test + s.merchant_salt, s.merchant_key);
    const r = await fetch("https://www.paytr.com/odeme/api/get-token", { method: "POST", signal: AbortSignal.timeout(20_000), body: new URLSearchParams({ merchant_id: s.merchant_id, user_ip: c.ip, merchant_oid: c.orderId, email: c.email, payment_amount: amount, paytr_token: sig, user_basket: basket, debug_on: test, no_installment: "1", max_installment: "0", user_name: c.name, user_address: c.address, user_phone: c.phone, merchant_ok_url: `${siteUrl()}/panel/uyelik?odeme=bekleniyor`, merchant_fail_url: `${siteUrl()}/panel/uyelik?odeme=basarisiz`, timeout_limit: "30", currency: "TL", test_mode: test, lang: "tr" }) });
    const j = await r.json(); if (j.status !== "success") throw new Error("PayTR: " + String(j.reason).slice(0, 200));
    return { iframeUrl: `https://www.paytr.com/odeme/guvenli/${encodeURIComponent(j.token)}` };
  },
  verifyWebhook(f, s) {
    const oid = f.get("merchant_oid") ?? "", status = f.get("status") ?? "", total = f.get("total_amount") ?? "", a = Buffer.from(hmac(oid + s.merchant_salt + status + total, s.merchant_key)), b = Buffer.from(f.get("hash") ?? "");
    if (!oid || !s.merchant_key || !s.merchant_salt || a.length !== b.length || !timingSafeEqual(a, b)) return { valid: false };
    return { valid: true, ref: oid, paid: status === "success", amountKurus: Number(total), reason: f.get("failed_reason_msg") ?? "" };
  },
};
