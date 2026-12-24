import { execFileSync, spawnSync } from "node:child_process";
import { readFile, mkdir, cp, writeFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";

const root = process.cwd();
const repo = "hughzadora/openwrt-x86-64-turboacc";
const manifestPath = path.join(root, "build/out-stable/build-manifest.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const commit = manifest.repo_sha;
if (!/^[0-9a-f]{40}$/.test(commit))
  throw new Error("build manifest repo_sha must be a full lowercase commit SHA");
execFileSync("git", ["cat-file", "-e", `${commit}^{commit}`]);
const main = execFileSync("git", ["rev-parse", "origin/main"], { encoding: "utf8" }).trim();
if (
  spawnSync("git", ["merge-base", "--is-ancestor", commit, main], { stdio: "ignore" }).status !== 0
)
  throw new Error("build commit is not an ancestor of origin/main");
const remoteTags = execFileSync(
  "git",
  ["ls-remote", "--tags", "origin", "refs/tags/v0.1.0", "refs/tags/v0.1.0^{}"],
  { encoding: "utf8" },
)
  .trim()
  .split("\n")
  .filter(Boolean);
let tag;
if (remoteTags.length) {
  const peeled = remoteTags.find((line) => line.endsWith("refs/tags/v0.1.0^{}"));
  const baseline = (peeled ?? remoteTags.find((line) => line.endsWith("refs/tags/v0.1.0"))).split(
    "\t",
  )[0];
  if (
    spawnSync("git", ["merge-base", "--is-ancestor", baseline, main], { stdio: "ignore" })
      .status !== 0
  )
    throw new Error("remote v0.1.0 baseline is not in main history");
  const distance = Number(
    execFileSync("git", ["rev-list", "--count", "--first-parent", `${baseline}..${commit}`], {
      encoding: "utf8",
    }).trim(),
  );
  tag = `v0.1.${distance}`;
} else {
  if (commit !== main) throw new Error("first v0.1.0 release must target current origin/main");
  tag = "v0.1.0";
}
const existingRemoteTag = execFileSync(
  "git",
  ["ls-remote", "--tags", "origin", `refs/tags/${tag}`, `refs/tags/${tag}^{}`],
  { encoding: "utf8" },
).trim();
if (existingRemoteTag)
  throw new Error(`remote tag ${tag} already exists; immutable releases cannot be reused`);
const existingRelease = spawnSync("gh", ["release", "view", tag, "--repo", repo], {
  stdio: "ignore",
});
if (existingRelease.status === 0) throw new Error(`GitHub release ${tag} already exists`);
const runs = JSON.parse(
  execFileSync(
    "gh",
    [
      "api",
      `repos/${repo}/actions/runs?head_sha=${commit}&event=push&branch=main&status=success&per_page=100`,
    ],
    { encoding: "utf8" },
  ),
);
if (
  !runs.workflow_runs?.some(
    (run) =>
      run.name === "CI" &&
      run.head_sha === commit &&
      run.head_branch === "main" &&
      run.head_repository?.full_name === repo,
  )
)
  throw new Error("no successful hosted CI run exists for the exact main commit");
const output = path.join(root, "build/out-stable");
const stage = path.join(root, `build/release-${tag}`);
await mkdir(stage, { recursive: true });
await cp(manifestPath, path.join(stage, "manifest-stable.json"));
for (const name of manifest.artifacts ?? []) {
  const source = path.join(output, name);
  await cp(source, path.join(stage, name));
}
const assets = [];
for (const name of (await import("node:fs/promises")).readdir(stage)) {
  const data = await readFile(path.join(stage, name));
  assets.push({ name, size: data.length, sha256: createHash("sha256").update(data).digest("hex") });
}
const provenance = {
  repository: repo,
  commit,
  tag,
  channel: "stable",
  upstream_sha: manifest.upstream_sha,
  turboacc_sha: manifest.turboacc_sha,
  maofan_sha: manifest.maofan_sha,
  assets,
};
await writeFile(path.join(stage, "provenance.json"), `${JSON.stringify(provenance, null, 2)}\n`);
const sums = execFileSync(
  "sha256sum",
  [
    "--",
    ...assets.map((asset) => path.join(stage, asset.name)),
    path.join(stage, "provenance.json"),
  ],
  { encoding: "utf8" },
);
await writeFile(path.join(stage, "SHA256SUMS.txt"), sums);
execFileSync("sha256sum", ["--check", "SHA256SUMS.txt"], { cwd: stage, stdio: "inherit" });
if (process.argv.includes("--dry-run")) {
  console.log(
    `Would publish ${tag} from ${commit} with ${assets.length + 2} assets after hosted CI verification.`,
  );
} else {
  execFileSync(
    "gh",
    [
      "release",
      "create",
      tag,
      ...assets.map((asset) => path.join(stage, asset.name)),
      path.join(stage, "provenance.json"),
      path.join(stage, "SHA256SUMS.txt"),
      "--repo",
      repo,
      "--target",
      commit,
      "--title",
      tag,
      "--notes",
      `OpenWrt 25.12 stable x86/64 generic build from ${commit}.`,
    ],
    { stdio: "inherit" },
  );
  const ref = execFileSync(
    "gh",
    ["api", `repos/${repo}/git/ref/tags/${tag}`, "--jq", ".object.sha"],
    { encoding: "utf8" },
  ).trim();
  if (ref !== commit) throw new Error(`published tag target mismatch: ${ref}`);
  const published = JSON.parse(
    execFileSync("gh", ["api", `repos/${repo}/releases/tags/${tag}`], { encoding: "utf8" }),
  );
  const expectedNames = [
    ...assets.map((asset) => asset.name),
    "provenance.json",
    "SHA256SUMS.txt",
  ].sort();
  const actualNames = published.assets.map((asset) => asset.name).sort();
  if (JSON.stringify(actualNames) !== JSON.stringify(expectedNames))
    throw new Error("published release asset set differs from staged assets");
  console.log(`Published and verified https://github.com/${repo}/releases/tag/${tag}`);
}
