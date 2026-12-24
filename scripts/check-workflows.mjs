import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
const files = [".github/workflows/ci.yml", ".github/workflows/pull-request.yml"];
for (const file of files) {
  const text = await readFile(file, "utf8");
  const refs = [...text.matchAll(/^\s*-\s*uses:\s*([^\s#]+)(?:\s+#\s*(v\S+))?/gm)];
  if (!refs.length) throw new Error(`${file}: no action references found`);
  for (const [, ref, version] of refs) {
    if (!/^[^@]+@[0-9a-f]{40}$/.test(ref))
      throw new Error(`${file}: action is not pinned to a full SHA: ${ref}`);
    if (!version) throw new Error(`${file}: pinned action needs a version comment: ${ref}`);
    const actionSha = ref.split("@")[1];
    const tagRef = `refs/tags/${version}`;
    const output = execFileSync(
      "git",
      [
        "ls-remote",
        "--exit-code",
        "https://github.com/" + ref.split("@")[0] + ".git",
        tagRef,
        `${tagRef}^{}`,
      ],
      { encoding: "utf8" },
    );
    const rows = output
      .trim()
      .split("\n")
      .map((line) => line.split("\t"));
    const peeled = rows.find(([, name]) => name === `${tagRef}^{}`)?.[0];
    const tag = rows.find(([, name]) => name === tagRef)?.[0];
    if ((peeled ?? tag) !== actionSha)
      throw new Error(`${file}: action SHA does not match ${version}: ${ref}`);
  }
}
console.log(`Verified full SHA pins and version tags for ${files.length} workflows.`);
