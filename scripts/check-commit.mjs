import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const messagePath = process.argv[2];
if (!messagePath) throw new Error("Usage: bun run scripts/check-commit.mjs <commit-message-file>");
const message = await readFile(messagePath, "utf8");
const sections = [...message.matchAll(/^(Why|How):\s*(.+)$/gm)];
for (const required of ["Why", "How"]) {
  if (!sections.some(([, name, value]) => name === required && value.trim()))
    throw new Error(`Commit message requires a non-empty ${required}: section`);
}
const result = spawnSync("bunx", ["commitlint", "--config", "commitlint.config.mjs"], {
  input: message,
  encoding: "utf8",
});
process.stdout.write(result.stdout ?? "");
process.stderr.write(result.stderr ?? "");
process.exit(result.status ?? 1);
