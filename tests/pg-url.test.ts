import { expect, it } from "vitest";
import { parseUrl } from "../scripts/pg-baglan.mjs";
it("bağlantı adresindeki şifreyi ayraçlı, kodlu ve kodsuz yazımda doğru okur", () => {
  const f = (p: string) => parseUrl(`postgresql://postgres.abc:${p}@aws-0.pooler.supabase.com:5432/postgres`)?.password;
  expect(f("[a+b]")).toBe("a+b"); expect(f("a%40b")).toBe("a@b"); expect(f("a@b#c/d")).toBe("a@b#c/d"); expect(f("100%")).toBe("100%");
  expect(parseUrl("postgresql://postgres:x@db.abc.supabase.co:5432/postgres")).toEqual({ user: "postgres", password: "x", host: "db.abc.supabase.co", port: 5432, database: "postgres" }); expect(parseUrl("")).toBeNull();
});
