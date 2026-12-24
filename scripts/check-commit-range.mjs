import { execFileSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";

const [base, head] = process.argv.slice(2);
if (!base || !head) throw new Error("Usage: bun run scripts/check-commit-range.mjs <base> <head>");
const commits = execFileSync("git", ["rev-list", "--reverse", `${base}..${head}`], {
  encoding: "utf8",
})
  .trim()
  .split("\n")
  .filter(Boolean);
const temp = await mkdtemp(path.join(os.tmpdir(), "commit-policy-"));
try {
  for (const sha of commits) {
    const parents = execFileSync("git", ["show", "-s", "--format=%P", sha], { encoding: "utf8" })
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (parents.length > 1) continue;
    const message = execFileSync("git", ["show", "-s", "--format=%B", sha], { encoding: "utf8" });
    const file = path.join(temp, `${sha}.txt`);
    await writeFile(file, message);
    const result = spawnSync("bun", ["run", "scripts/check-commit.mjs", file], {
      stdio: "inherit",
    });
    if (result.status !== 0) process.exit(result.status ?? 1);
  }
} finally {
  await rm(temp, { recursive: true, force: true });
}
console.log(`Validated ${commits.length} commits (merge commits exempt).`);
