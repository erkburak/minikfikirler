// Oyunların söylediği cümleleri src/games/sozler.json dosyasına yazar.
import { spawnSync } from "node:child_process";
process.exit(spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", "tests/sozler.test.ts"], { stdio: "inherit", env: { ...process.env, SOZ_YAZ: "1" } }).status ?? 1);
