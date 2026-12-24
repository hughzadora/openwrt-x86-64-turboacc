import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { checkRebuildGate } from "@rill/standard";

const baseline = "13259b0ee9ae2457a3bfb5a3a23c774ba3554024";
const permittedRetentions = [];
const tree = (commit) => {
  const output = execFileSync("git", ["ls-tree", "-r", "-z", "--full-tree", commit], {
    encoding: "buffer",
  });
  const files = {};
  for (const item of output.toString().split("\0")) {
    if (!item) continue;
    const [metadata, path] = item.split("\t");
    files[path] = metadata.split(" ")[2];
  }
  return { commit, files };
};
const baselineTree = tree(baseline);
permittedRetentions.push(
  ...Object.keys(baselineTree.files).filter(
    (path) =>
      path === "LICENSE" ||
      path.startsWith("patches/maofan/") ||
      path.startsWith("patches/turboacc/"),
  ),
);
const dirty =
  execFileSync("git", ["status", "--porcelain"], { encoding: "utf8" }).trim().length > 0;
let candidate = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
if (dirty) {
  const temp = await mkdtemp(path.join(os.tmpdir(), "rebuild-index-"));
  const index = path.join(temp, "index");
  try {
    const env = {
      ...process.env,
      GIT_INDEX_FILE: index,
      GIT_AUTHOR_NAME: "rebuild-check",
      GIT_AUTHOR_EMAIL: "rebuild-check@invalid.example",
      GIT_COMMITTER_NAME: "rebuild-check",
      GIT_COMMITTER_EMAIL: "rebuild-check@invalid.example",
    };
    execFileSync("git", ["read-tree", "HEAD"], { env });
    execFileSync("git", ["add", "-A"], { env });
    const snapshotTree = execFileSync("git", ["write-tree"], { env, encoding: "utf8" }).trim();
    candidate = execFileSync(
      "git",
      ["commit-tree", snapshotTree, "-p", "HEAD", "-m", "rebuild candidate snapshot"],
      { env, encoding: "utf8" },
    ).trim();
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}
const candidateTree = tree(candidate);
const dispositions = {};
for (const path of Object.keys(baselineTree.files)) {
  if (path === "LICENSE") {
    dispositions[path] = {
      action: "retain",
      rationale:
        "Preserve the repository's GPL-2.0-only legal notice; this exact retention is explicitly approved in Issue #1.",
    };
  } else if (["patches/VERIFIED_COMMIT", "patches/defaults/99-router-services"].includes(path)) {
    dispositions[path] = {
      action: "replace",
      rationale: "Rewrite the locked runtime configuration under the approved target contract.",
      targets: [path],
    };
  } else if (path.startsWith("patches/maofan/") || path.startsWith("patches/turboacc/")) {
    dispositions[path] = {
      action: "retain",
      rationale:
        "Preserve reviewed vendored upstream firmware input and its required license notices.",
    };
  } else if (
    path.startsWith(".githooks/") ||
    [
      "scripts/check-format",
      "scripts/check-links",
      "scripts/commit-msg-check",
      "scripts/commit-policy-check",
      "scripts/commit-policy-ci",
      "scripts/pull-request-check",
      "scripts/repository-check",
      "scripts/publish-release",
    ].includes(path)
  ) {
    dispositions[path] = {
      action: "replace",
      rationale:
        "Migrate callers to the new pinned Bun/Standard native checks and remove the retired entry point.",
      targets: path.startsWith(".githooks/")
        ? ["lefthook.yml"]
        : path === "scripts/check-links"
          ? ["scripts/check-links.mjs"]
          : ["scripts/check-standard.mjs", "scripts/check-rebuild.mjs", "scripts/check-links.mjs"],
    };
  } else if (
    [
      ".gitattributes",
      ".gitignore",
      "AGENTS.md",
      "CONTRIBUTING.md",
      "INDEX.md",
      "README.md",
      "SECURITY.md",
      ".github/workflows/ci.yml",
      ".github/workflows/pull-request.yml",
    ].includes(path) ||
    path.startsWith("docs/") ||
    path.startsWith("scripts/") ||
    path === "patches/README.md"
  ) {
    const target = path;
    dispositions[path] = {
      action: "replace",
      rationale:
        "Rewrite the repository-owned engineering control surface against the approved target contract.",
      targets: [target],
    };
  } else {
    dispositions[path] = {
      action: "remove",
      rationale: "Retire obsolete control-surface implementation in the whole-product rebuild.",
    };
  }
}
const result = checkRebuildGate(
  { baseline, candidate: candidateTree.commit, artifacts: dispositions },
  baselineTree,
  candidateTree,
  { kind: "whole-product" },
  permittedRetentions,
);
console.log(
  `Rebuild gate passed: ${result.covered} baseline paths covered; ${result.retiredBlobs} legacy blobs retired.`,
);
