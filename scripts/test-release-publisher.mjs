import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  chmod,
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const sourceRoot = process.cwd();
const baseTemp = await mkdtemp(path.join(os.tmpdir(), "release-publisher-test-"));
const workspace = path.join(baseTemp, "workspace");
const remote = path.join(baseTemp, "remote.git");
const ghPath = path.join(baseTemp, "bin/gh");
const contractSource = path.join(sourceRoot, "contracts/standard.json");
const checksums = (files) =>
  files
    .toSorted((left, right) => left.name.localeCompare(right.name))
    .map(({ name, data }) => `${createHash("sha256").update(data).digest("hex")}  ${name}`)
    .join("\n") + "\n";
const run = (command, args, cwd, env = {}) => {
  const result = spawnSync(command, args, {
    cwd,
    env: { ...process.env, ...env },
    encoding: "utf8",
  });
  return result;
};

try {
  await mkdir(path.join(workspace, "scripts"), { recursive: true });
  await mkdir(path.join(workspace, "contracts"), { recursive: true });
  await symlink(path.join(sourceRoot, "node_modules"), path.join(workspace, "node_modules"));
  await mkdir(path.dirname(ghPath), { recursive: true });
  await copyFile(contractSource, path.join(workspace, "contracts/standard.json"));
  await copyFile(path.join(sourceRoot, "package.json"), path.join(workspace, "package.json"));
  for (const name of [
    "check-toolchain.mjs",
    "check-standard.mjs",
    "publish-release.mjs",
    "release-evidence.mjs",
    "release-inputs.mjs",
  ])
    await copyFile(path.join(sourceRoot, "scripts", name), path.join(workspace, "scripts", name));
  await writeFile(
    ghPath,
    `#!/bin/sh
case "$1 $2" in
  "release view")
    if [ "$GH_TEST_MODE" = "error" ]; then echo 'simulated API unavailable' >&2; exit 2; fi
    echo 'release not found' >&2
    exit 1
    ;;
  "api repos/hughzadora/openwrt-x86-64-turboacc/actions/runs?head_sha="*)
    printf '%s\\n' '{"workflow_runs":[{"id":123,"name":"CI","head_sha":"'"$GH_TEST_COMMIT"'","head_branch":"main","head_repository":{"full_name":"hughzadora/openwrt-x86-64-turboacc"}}]}'
    ;;
  "release create") echo 'publish command must not run in dry-run' >&2; exit 97 ;;
  *) echo "unexpected gh call: $*" >&2; exit 98 ;;
esac
`,
  );
  await chmod(ghPath, 0o755);
  assert.equal(run("git", ["init", "--bare", remote], baseTemp).status, 0);
  assert.equal(run("git", ["init", "-b", "main", workspace], baseTemp).status, 0);
  for (const [key, value] of Object.entries({
    email: "release-test@invalid.example",
  }))
    assert.equal(run("git", ["config", `user.${key}`, value], workspace).status, 0);
  assert.equal(run("git", ["remote", "add", "origin", remote], workspace).status, 0);

  const artifacts = [
    "stable-openwrt-x86-64-generic-squashfs-combined.img.gz",
    "stable-openwrt-x86-64-generic-squashfs-combined-efi.img.gz",
    "stable-openwrt-x86-64-generic-image.iso",
    "stable-openwrt-x86-64-generic-image-efi.iso",
  ];
  const artifactData = artifacts.map((name) => ({ name, data: Buffer.from(`fixture ${name}\n`) }));
  const manifest = {
    channel: "stable",
    upstream_sha: "1".repeat(40),
    turboacc_sha: "2".repeat(40),
    maofan_sha: "3".repeat(40),
    repo_sha: "",
    artifacts,
  };
  await writeFile(
    path.join(workspace, "README.md"),
    "# Fixture\n\n## About\n\nrelease test evidence\n\n## Acknowledgments\n",
  );
  await writeFile(path.join(workspace, "README.zh-CN.md"), "# 测试\n\n## 关于\n\n## 致谢\n");
  await writeFile(path.join(workspace, "INDEX.md"), "index\n");
  await writeFile(path.join(workspace, "scripts/check-rebuild.mjs"), "export {};\n");
  await writeFile(path.join(workspace, "scripts/test-release-evidence.mjs"), "export {};\n");
  await writeFile(path.join(workspace, "scripts/test-release-publisher.mjs"), "export {};\n");
  await writeFile(path.join(workspace, "docs.md"), "docs\n");
  await writeFile(path.join(workspace, "build/out-stable/.keep"), "fixture\n").catch(async () => {
    await mkdir(path.join(workspace, "build/out-stable"), { recursive: true });
    await writeFile(path.join(workspace, "build/out-stable/.keep"), "fixture\n");
  });
  for (const { name, data } of artifactData)
    await writeFile(path.join(workspace, "build/out-stable", name), data);
  manifest.repo_sha = "f".repeat(40);
  const evidence = {
    manifestSha256: "",
    report: {
      candidate: manifest.repo_sha,
      contract: JSON.parse(await readFile(contractSource, "utf8")),
      outcomes: {},
    },
  };
  const required = [
    "accessibility-usability",
    "artifact-integrity",
    "compatibility-migration",
    "core-toolchain",
    "delivery-integrity",
    "delivery-metrics",
    "distributed-commit-policy",
    "documentation-contract",
    "firmware-build",
    "formatting",
    "hosted-ci",
    "link-integrity",
    "product-craft",
    "reliability-recovery",
    "release-baseline",
    "repeatability-evidence",
    "security-privacy",
    "verification-review",
    "whole-product-rebuild",
  ];
  evidence.report.contract.metrics = {
    ...evidence.report.contract.metrics,
    completedAt: "2026-12-24T01:00:00Z",
    elapsedMinutes: 60,
    qualityChecks: { required: required.length, passed: required.length, failed: 0, skipped: 0 },
  };
  for (const key of required) {
    const reference =
      key === "firmware-build"
        ? "build/out-stable/build-manifest.json"
        : key === "artifact-integrity"
          ? "build/out-stable/SHA256SUMS.txt"
          : key === "whole-product-rebuild"
            ? "scripts/check-rebuild.mjs"
            : key === "hosted-ci"
              ? "https://github.com/hughzadora/openwrt-x86-64-turboacc/actions/runs/123"
              : "README.md";
    evidence.report.outcomes[key] = {
      status: "PASS",
      implementation: `Implemented ${key}`,
      verification: `Verified ${key} for ${manifest.repo_sha}`,
      evidence: [reference],
    };
  }

  const writeBuildInputs = async () => {
    const manifestBytes = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`);
    evidence.manifestSha256 = createHash("sha256").update(manifestBytes).digest("hex");
    await writeFile(
      path.join(workspace, "README.md"),
      `# Fixture\n\n## About\n\nCandidate ${manifest.repo_sha}\n\n## Acknowledgments\n`,
    );
    await writeFile(
      path.join(workspace, "scripts/check-rebuild.mjs"),
      `export {}; // ${manifest.repo_sha}\n`,
    );
    for (const { name, data } of artifactData)
      await writeFile(path.join(workspace, "build/out-stable", name), data);
    await writeFile(path.join(workspace, "build/out-stable/build-manifest.json"), manifestBytes);
    await writeFile(
      path.join(workspace, "build/out-stable/SHA256SUMS.txt"),
      checksums([...artifactData, { name: "build-manifest.json", data: manifestBytes }]),
    );
    await writeFile(
      path.join(workspace, "build/release-evidence.json"),
      `${JSON.stringify(evidence, null, 2)}\n`,
    );
  };
  await mkdir(path.join(workspace, "build/out-stable"), { recursive: true });
  await mkdir(path.join(workspace, "build"), { recursive: true });
  await writeBuildInputs();
  await writeFile(path.join(workspace, ".gitignore"), "build/\n");
  assert.equal(run("git", ["add", "."], workspace).status, 0);
  const fixtureCommit = run("git", ["commit", "-m", "fixture"], workspace, {
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_AUTHOR_NAME: "release-test",
    GIT_AUTHOR_EMAIL: "release-test@invalid.example",
    GIT_COMMITTER_NAME: "release-test",
    GIT_COMMITTER_EMAIL: "release-test@invalid.example",
  });
  assert.equal(fixtureCommit.status, 0, fixtureCommit.stderr || fixtureCommit.stdout);
  const candidate = run("git", ["rev-parse", "HEAD"], workspace).stdout.trim();
  manifest.repo_sha = candidate;
  evidence.report.candidate = candidate;
  await writeBuildInputs();
  assert.equal(run("git", ["push", "-u", "origin", "main"], workspace).status, 0);
  evidence.manifestSha256 = createHash("sha256")
    .update(await readFile(path.join(workspace, "build/out-stable/build-manifest.json")))
    .digest("hex");
  await writeFile(
    path.join(workspace, "build/release-evidence.json"),
    `${JSON.stringify(evidence, null, 2)}\n`,
  );

  const pathEnv = `${path.dirname(ghPath)}:${process.env.PATH}`;
  const baseEnv = { PATH: pathEnv, GH_TEST_COMMIT: candidate };
  const success = run("bun", ["scripts/publish-release.mjs", "--dry-run"], workspace, baseEnv);
  assert.equal(success.status, 0, success.stderr || success.stdout);
  assert.match(success.stdout, /Would publish v0\.1\.0/);
  assert.doesNotMatch(success.stdout + success.stderr, /release create/);

  const stale = JSON.parse(
    await readFile(path.join(workspace, "build/out-stable/build-manifest.json"), "utf8"),
  );
  stale.repo_sha = "e".repeat(40);
  manifest.repo_sha = stale.repo_sha;
  evidence.report.candidate = stale.repo_sha;
  await writeFile(
    path.join(workspace, "build/out-stable/build-manifest.json"),
    `${JSON.stringify(stale, null, 2)}\n`,
  );
  await writeBuildInputs();
  const staleResult = run("bun", ["scripts/publish-release.mjs", "--dry-run"], workspace, baseEnv);
  assert.notEqual(staleResult.status, 0);
  assert.match(staleResult.stderr, /Not a valid object name/);

  manifest.repo_sha = candidate;
  evidence.report.candidate = candidate;
  await writeBuildInputs();
  await writeFile(path.join(workspace, "build/out-stable", artifacts[0]), "corrupted\n");
  const corrupt = run("bun", ["scripts/publish-release.mjs", "--dry-run"], workspace, baseEnv);
  assert.notEqual(corrupt.status, 0);
  assert.match(corrupt.stderr, /computed checksum did NOT match/);

  manifest.repo_sha = candidate;
  evidence.report.candidate = candidate;
  await writeBuildInputs();
  await rm(path.join(workspace, "build/release-evidence.json"));
  const missingEvidence = run(
    "bun",
    ["scripts/publish-release.mjs", "--dry-run"],
    workspace,
    baseEnv,
  );
  assert.notEqual(missingEvidence.status, 0);
  assert.match(missingEvidence.stderr, /build\/release-evidence\.json/);

  manifest.repo_sha = candidate;
  evidence.report.candidate = candidate;
  await writeBuildInputs();
  const apiError = run("bun", ["scripts/publish-release.mjs", "--dry-run"], workspace, {
    ...baseEnv,
    GH_TEST_MODE: "error",
  });
  assert.notEqual(apiError.status, 0);
  assert.match(apiError.stderr, /could not verify GitHub release absence/);
} finally {
  await rm(baseTemp, { recursive: true, force: true });
}

console.log("Release publisher dry-run integration scenarios passed; no publish API was invoked.");
