/** Laboratuvar etkinliğinin yönetim panelinden gelen verisi: her yaş için ayrı oyun ve isteğe bağlı ayrı sayfa. */
import { z } from "zod";
import { sceneSchema } from "@/scene/schema";
import { buildSheet, type SheetSpec } from "@/scene/sheets";
import { CUSTOM_KINDS, type CustomKind } from "./custom";
import { customSchema } from "./custom-sema";
const sheetOk = (x: unknown) => { try { const s = buildSheet(x as SheetSpec, "Deneme"); return s.pages.length > 0 && sceneSchema.safeParse(s).success; } catch { return false; } };
const yas = z.enum(["36-48", "48-60", "60-72"]), sayfa = z.custom<SheetSpec>((x) => typeof x === "object" && x !== null && JSON.stringify(x).length < 200000 && sheetOk(x), "Yazdırılabilir sayfa okunamadı.");
export const labDataSchema = z.object({ tur: z.enum(Object.keys(CUSTOM_KINDS) as [CustomKind]).optional(), yaslar: z.partialRecord(yas, customSchema).default({}), sayfalar: z.partialRecord(yas, sayfa).default({}) });
export type LabData = z.infer<typeof labDataSchema>;
