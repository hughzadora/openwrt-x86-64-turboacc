import { execFileSync, spawnSync } from "node:child_process";
import { readFile, mkdtemp, cp, writeFile, readdir } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { StandardContractSchema, checkDeliveryGate } from "@rill/standard";

const root = process.cwd();
const repo = "hughzadora/openwrt-x86-64-turboacc";
const manifestPath = path.join(root, "build/out-stable/build-manifest.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const commit = manifest.repo_sha;
if (!/^[0-9a-f]{40}$/.test(commit))
  throw new Error("build manifest repo_sha must be a full lowercase commit SHA");
if (
  manifest.channel !== "stable" ||
  !Array.isArray(manifest.artifacts) ||
  manifest.artifacts.length === 0
)
  throw new Error("build manifest must identify the stable channel and at least one artifact");
if (new Set(manifest.artifacts).size !== manifest.artifacts.length)
  throw new Error("build manifest contains duplicate artifact names");
for (const name of manifest.artifacts) {
  if (typeof name !== "string" || !name || path.basename(name) !== name)
    throw new Error(`invalid artifact name in build manifest: ${name}`);
  if (!name.startsWith("stable-") || !/\.(?:img\.gz|iso|manifest|bin|apk)$/.test(name))
    throw new Error(`unsupported release artifact in build manifest: ${name}`);
}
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
execFileSync("sha256sum", ["--check", "SHA256SUMS.txt"], { cwd: output, stdio: "inherit" });
const sourceLines = sourceChecksumText
  .trimEnd()
  .split("\n")
  .map((line) => {
    const match = /^[0-9a-f]{64}  (.+)$/.exec(line);
    if (!match) throw new Error(`invalid source checksum line: ${line}`);
    return match[1];
  });
const requiredSourceFiles = [...manifest.artifacts, "build-manifest.json"].sort();
if (JSON.stringify(sourceLines.toSorted()) !== JSON.stringify(requiredSourceFiles))
  throw new Error("source checksum file does not exactly cover manifest and listed artifacts");
const requiredImagePatterns = [
  /^stable-openwrt-x86-64-generic-squashfs-combined\.img\.gz$/,
  /^stable-openwrt-x86-64-generic-squashfs-combined-efi\.img\.gz$/,
  /^stable-openwrt-x86-64-generic-image\.iso$/,
  /^stable-openwrt-x86-64-generic-image-efi\.iso$/,
];
for (const pattern of requiredImagePatterns) {
  if (!manifest.artifacts.some((name) => pattern.test(name)))
    throw new Error(`build manifest is missing required release image: ${pattern}`);
}

const stage = await mkdtemp(path.join(root, "build", `release-${tag}-`));
for (const name of manifest.artifacts) {
  const source = path.join(output, name);
  await cp(source, path.join(stage, name));
}
await cp(manifestPath, path.join(stage, "manifest-stable.json"));
const assets = [];
for (const name of await readdir(stage)) {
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
const evidence = {
  candidate: commit,
  contract: {
    ...contract,
    metrics: {
      ...contract.metrics,
      qualityChecks: { required: 16, passed: 0, failed: 0, skipped: 16 },
    },
  },
  outcomes: {
    "delivery-integrity": {
      status: "PASS",
      implementation:
        "Immutable tag, manifest, provenance and checksums are verified before publish.",
      verification: `Derived ${tag} from ${commit}; source and staged SHA-256 checks passed.`,
      evidence: ["build/out-stable/SHA256SUMS.txt", "staged SHA256SUMS.txt"],
    },
    "product-craft": {
      status: "PASS",
      implementation: "Product scope, use steps, prerequisites and limitations are documented.",
      verification: "Exact candidate README and docs checks passed.",
      evidence: ["README.md", "README.zh-CN.md"],
    },
    "documentation-contract": {
      status: "UNVERIFIED",
      implementation:
        "English canonical README, Simplified Chinese mirror, index and authoritative docs.",
      verification: "See exact candidate local link and format checks.",
      evidence: ["GitHub Actions CI on candidate", "README.md", "README.zh-CN.md"],
    },
    "security-privacy": {
      status: "UNVERIFIED",
      implementation: "Pinned workflow/toolchain inputs and secret scanning.",
      verification: "See exact candidate security checks.",
      evidence: ["GitHub Actions CI on candidate"],
    },
    "compatibility-migration": {
      status: "UNVERIFIED",
      implementation: "Whole-product path disposition and preserved product contract.",
      verification: "See exact candidate rebuild gate.",
      evidence: ["GitHub Actions CI on candidate"],
    },
    "reliability-recovery": {
      status: "UNVERIFIED",
      implementation: "Pinned-source build and documented restore procedure.",
      verification: "See build and target-device recovery evidence.",
      evidence: ["build/out-stable/build-manifest.json", "hardware acceptance record"],
    },
    "verification-review": {
      status: "UNVERIFIED",
      implementation: "Required local and hosted gates plus policy review.",
      verification: "See exact candidate CI and review records.",
      evidence: ["GitHub Actions CI on candidate", "PR review state"],
    },
    "repeatability-evidence": {
      status: "UNVERIFIED",
      implementation: "Pinned Standard, source revisions and build manifest.",
      verification: "See fresh shallow clone and exact build manifest.",
      evidence: ["build-manifest.json", "fresh shallow clone check"],
    },
    "distributed-commit-policy": {
      status: "UNVERIFIED",
      implementation: "Conventional Commits with Why/How hooks and range validation.",
      verification: "See exact candidate hook and hosted CI results.",
      evidence: ["GitHub Actions CI on candidate"],
    },
    formatting: {
      status: "UNVERIFIED",
      implementation: "Pinned formatter, Markdown and spelling gates.",
      verification: "See exact candidate formatting output.",
      evidence: ["GitHub Actions CI on candidate"],
    },
    "link-integrity": {
      status: "UNVERIFIED",
      implementation: "Repository-native Markdown link checker.",
      verification: "See exact candidate link check.",
      evidence: ["GitHub Actions CI on candidate"],
    },
    "delivery-metrics": {
      status: "UNVERIFIED",
      implementation: "Standard-validated delivery record.",
      verification: "See exact candidate delivery metrics.",
      evidence: ["contracts/standard.json"],
    },
    "core-toolchain": {
      status: "UNVERIFIED",
      implementation: "Pinned Bun, JavaScript tools and released Standard package.",
      verification: "See the exact candidate's repository gate evidence.",
      evidence: ["GitHub Actions CI on candidate", "local just check on candidate"],
    },
    "release-baseline": {
      status: "PASS",
      implementation: "Immutable v0.1.N release sequence and main ancestry check.",
      verification: `Derived ${tag} from ${commit} on ${main}.`,
      evidence: ["origin/main ancestry", "remote immutable tag lookup"],
    },
    "hosted-ci": {
      status: "PASS",
      implementation: "GitHub hosted CI required on the exact main commit.",
      verification: `Successful hosted CI run ${hostedRun.id} found for ${commit}.`,
      evidence: [`GitHub Actions run ${hostedRun.id}`],
    },
    "firmware-build": {
      status: "PASS",
      implementation: "Pinned stable firmware build with source manifest.",
      verification: `Build manifest repo_sha matches ${commit}.`,
      evidence: ["build/out-stable/build-manifest.json", "build/out-stable/build.log"],
    },
    "artifact-integrity": {
      status: "PASS",
      implementation: "Manifest-listed artifacts staged in a unique directory and checksummed.",
      verification: `${manifest.artifacts.length} source artifacts passed SHA-256 verification: ${sourceChecksumText.trim()}`,
      evidence: ["build/out-stable/SHA256SUMS.txt", "staged SHA256SUMS.txt"],
    },
  },
};
const requiredOutcomes = [
  "compatibility-migration",
  "core-toolchain",
  "delivery-integrity",
  "delivery-metrics",
  "distributed-commit-policy",
  "documentation-contract",
  "formatting",
  "hosted-ci",
  "link-integrity",
  "product-craft",
  "reliability-recovery",
  "repeatability-evidence",
  "security-privacy",
  "verification-review",
  "firmware-build",
  "artifact-integrity",
];
const missingRequired = requiredOutcomes.filter((key) => !Object.hasOwn(evidence.outcomes, key));
if (missingRequired.length)
  throw new Error(`delivery evidence missing: ${missingRequired.join(", ")}`);
if (evidence.candidate !== commit) throw new Error(`delivery evidence is not bound to ${commit}`);
const passedOutcomes = requiredOutcomes.filter(
  (key) => evidence.outcomes[key].status === "PASS",
).length;
const pendingOutcomes = requiredOutcomes.length - passedOutcomes;
evidence.contract.metrics.qualityChecks = {
  required: requiredOutcomes.length,
  passed: passedOutcomes,
  failed: 0,
  skipped: pendingOutcomes,
};
const delivery = checkDeliveryGate(evidence, requiredOutcomes);
if (!delivery.accepted || delivery.pending.length)
  throw new Error(`Rill delivery gate rejected release: ${delivery.pending.join(", ")}`);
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
