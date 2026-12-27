export type Checkout = { orderId: string; amountKurus: number; planName: string; email: string; name: string; phone: string; address: string; ip: string; test: boolean };
export type WebhookResult = { valid: false } | { valid: true; ref: string; paid: boolean; amountKurus: number; reason: string };
/** Yeni sağlayıcı: bu arayüzü uygula ve payments/index.ts içindeki listeye ekle. */
export interface PaymentProvider {
  id: string; ad: string;
  /** Yönetim panelinde istenecek gizli alanlar. Şifreli saklanır. */
  secrets: { key: string; ad: string }[];
  createCheckout(c: Checkout, s: Record<string, string>): Promise<{ iframeUrl: string }>;
  /** İmza doğrulanmadan hiçbir alan güvenilir sayılmaz. */
  verifyWebhook(form: URLSearchParams, s: Record<string, string>): WebhookResult;
  ack: string;
}
