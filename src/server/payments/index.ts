import "server-only";
import { getSecret } from "../system";
import { paytr } from "./paytr";
import type { PaymentProvider } from "./types";
export const PAYMENT_PROVIDERS: PaymentProvider[] = [paytr];
export async function providerWithSecrets(id: string) { const p = PAYMENT_PROVIDERS.find((x) => x.id === id); if (!p) return null; const s: Record<string, string> = {}; for (const f of p.secrets) { const v = await getSecret(`odeme:${id}:${f.key}`); if (!v) return null; s[f.key] = v; } return { p, s }; }
