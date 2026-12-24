import { execFileSync, spawnSync } from "node:child_process";
import { readFile, mkdtemp, writeFile } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { StandardContractSchema } from "@rill/standard";
import { validateReleaseEvidence } from "./release-evidence.mjs";
import {
  parseSourceChecksums,
  validateArtifactNames,
  verifyArtifactBytes,
} from "./release-inputs.mjs";

const root = process.cwd();
const repo = "hughzadora/openwrt-x86-64-turboacc";
const manifestPath = path.join(root, "build/out-stable/build-manifest.json");
const manifestBytes = await readFile(manifestPath);
const manifest = JSON.parse(manifestBytes.toString("utf8"));
const manifestSha256 = createHash("sha256").update(manifestBytes).digest("hex");
const commit = manifest.repo_sha;
if (!/^[0-9a-f]{40}$/.test(commit))
  throw new Error("build manifest repo_sha must be a full lowercase commit SHA");
if (manifest.channel !== "stable")
  throw new Error("build manifest must identify the stable channel");
validateArtifactNames(manifest.artifacts);
execFileSync("git", ["cat-file", "-e", `${commit}^{commit}`]);
execFileSync("git", ["fetch", "--no-tags", "origin", "main"]);
const main = execFileSync("git", ["rev-parse", "FETCH_HEAD"], { encoding: "utf8" }).trim();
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
  if (
    spawnSync("git", ["merge-base", "--is-ancestor", baseline, commit], { stdio: "ignore" })
      .status !== 0
  )
    throw new Error("build commit does not descend from the remote v0.1.0 baseline");
  const firstParentHistory = execFileSync("git", ["rev-list", "--first-parent", commit], {
    encoding: "utf8",
  })
    .trim()
    .split("\n");
  if (!firstParentHistory.includes(baseline))
    throw new Error("remote v0.1.0 baseline is not on the candidate first-parent history");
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
  encoding: "utf8",
});
if (existingRelease.status === 0) throw new Error(`GitHub release ${tag} already exists`);
if (
  existingRelease.status !== 1 ||
  !/release not found/i.test(`${existingRelease.stdout}\n${existingRelease.stderr}`)
)
  throw new Error(`could not verify GitHub release absence for ${tag}`);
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
const hostedRun = runs.workflow_runs?.find(
  (run) =>
    run.name === "CI" &&
    run.head_sha === commit &&
    run.head_branch === "main" &&
    run.head_repository?.full_name === repo,
);
if (!hostedRun) throw new Error("no successful hosted CI run exists for the exact main commit");
const output = path.join(root, "build/out-stable");
const sourceChecksumText = await readFile(path.join(output, "SHA256SUMS.txt"), "utf8");
const sourceLines = parseSourceChecksums(sourceChecksumText, manifest.artifacts);
const manifestChecksum = sourceLines.find((line) => line.name === "build-manifest.json");
verifyArtifactBytes(manifestBytes, manifestChecksum.digest, "build-manifest.json");
execFileSync("sha256sum", ["--check", "SHA256SUMS.txt"], { cwd: output, stdio: "inherit" });
for (const key of ["upstream_sha", "turboacc_sha", "maofan_sha"])
  if (!/^[0-9a-f]{40}$/.test(manifest[key] ?? ""))
    throw new Error(`build manifest ${key} must be a full lowercase commit SHA`);

const stage = await mkdtemp(path.join(root, "build", `release-${tag}-`));
const stagedArtifacts = [];
for (const name of manifest.artifacts) {
  const source = path.join(output, name);
  const data = await readFile(source);
  const listed = sourceLines.find((line) => line.name === name);
  const sha256 = verifyArtifactBytes(data, listed.digest, name);
  await writeFile(path.join(stage, name), data, { flag: "wx" });
  stagedArtifacts.push({ name, size: data.length, sha256 });
}
await writeFile(path.join(stage, "manifest-stable.json"), manifestBytes, { flag: "wx" });
const assets = stagedArtifacts;
assets.push({
  name: "manifest-stable.json",
  size: manifestBytes.length,
  sha256: createHash("sha256").update(manifestBytes).digest("hex"),
});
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
  ["--", ...assets.map((asset) => asset.name), "provenance.json"],
  { cwd: stage, encoding: "utf8" },
);
await writeFile(path.join(stage, "SHA256SUMS.txt"), sums);
execFileSync("sha256sum", ["--check", "SHA256SUMS.txt"], { cwd: stage, stdio: "inherit" });
execFileSync("bun", ["run", "scripts/check-toolchain.mjs"], { cwd: root, stdio: "inherit" });
execFileSync("bun", ["run", "scripts/check-standard.mjs"], { cwd: root, stdio: "inherit" });
const contract = StandardContractSchema.parse(
  JSON.parse(await readFile(path.join(root, "contracts/standard.json"), "utf8")),
);
await validateReleaseEvidence({
  evidence: JSON.parse(await readFile(path.join(root, "build/release-evidence.json"), "utf8")),
  commit,
  manifestSha256,
  contract,
  root,
  hostedRunId: hostedRun.id,
});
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
  const publishedTags = execFileSync(
    "git",
    ["ls-remote", "--tags", "origin", `refs/tags/${tag}`, `refs/tags/${tag}^{}`],
    { encoding: "utf8" },
  );
  const tagObject = publishedTags.split("\n").find((line) => line.endsWith(`refs/tags/${tag}^{}`));
  const directTag = publishedTags.split("\n").find((line) => line.endsWith(`refs/tags/${tag}`));
  const publishedTarget = (tagObject ?? directTag)?.split("\t")[0];
  if (publishedTarget !== commit)
    throw new Error(`published tag target mismatch: ${publishedTarget ?? "missing tag"}`);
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
  const expectedDigests = new Map([
    ...assets.map((asset) => [asset.name, asset.sha256]),
    [
      "provenance.json",
      createHash("sha256")
        .update(await readFile(path.join(stage, "provenance.json")))
        .digest("hex"),
    ],
    [
      "SHA256SUMS.txt",
      createHash("sha256")
        .update(await readFile(path.join(stage, "SHA256SUMS.txt")))
        .digest("hex"),
    ],
  ]);
  for (const asset of published.assets) {
    const expected = expectedDigests.get(asset.name);
    if (!expected || asset.digest !== `sha256:${expected}`)
      throw new Error(`published release asset digest mismatch: ${asset.name}`);
  }
  console.log(`Published and verified https://github.com/${repo}/releases/tag/${tag}`);
}
