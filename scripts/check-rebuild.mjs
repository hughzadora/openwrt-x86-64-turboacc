import { execFileSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { checkRebuildGate } from "@rill/standard";

const baseline = "13259b0ee9ae2457a3bfb5a3a23c774ba3554024";
try {
  execFileSync("git", ["cat-file", "-e", `${baseline}^{commit}`], { stdio: "ignore" });
} catch {
  execFileSync("git", ["fetch", "--no-tags", "origin", baseline], { stdio: "inherit" });
}
const verifiedBaseline = execFileSync("git", ["rev-parse", `${baseline}^{commit}`], {
  encoding: "utf8",
}).trim();
if (verifiedBaseline !== baseline)
  throw new Error("fetched rebuild baseline does not match the pinned commit");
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
const exactRetentions = [
  "LICENSE",
  ...Object.keys(baselineTree.files).filter(
    (path) => path.startsWith("patches/maofan/") || path.startsWith("patches/turboacc/"),
  ),
  "patches/VERIFIED_COMMIT",
  "patches/defaults/99-router-services",
];
permittedRetentions.push(...exactRetentions);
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
for (const retainedPath of exactRetentions) {
  if (
    !candidateTree.files[retainedPath] ||
    baselineTree.files[retainedPath] !== candidateTree.files[retainedPath]
  ) {
    throw new Error(`retained path changed or missing: ${retainedPath}`);
  }
}
const consolidatedDocs = new Map([
  ["docs/README.md", "INDEX.md"],
  ["scripts/README.md", "INDEX.md"],
  ["docs/operations/home-router.md", "README.md"],
  ["docs/reference/router-state.md", "README.md"],
  ["docs/reference/delivery-metrics.md", "docs/reference/standard.md"],
]);
const dispositions = {};
for (const path of Object.keys(baselineTree.files)) {
  if (exactRetentions.includes(path)) {
    dispositions[path] = {
      action: "retain",
      rationale: "Preserve the exact baseline license and approved upstream integration inputs.",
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
        : path === "scripts/check-format"
          ? [".oxfmtrc.json", "scripts/check-standard.mjs"]
          : path === "scripts/check-links"
            ? ["scripts/check-links.mjs"]
            : path === "scripts/commit-msg-check" || path === "scripts/commit-policy-check"
              ? ["scripts/check-commit.mjs"]
              : path === "scripts/commit-policy-ci"
                ? ["scripts/check-commit-range.mjs"]
                : path === "scripts/pull-request-check"
                  ? [".github/workflows/pull-request.yml"]
                  : path === "scripts/publish-release"
                    ? ["scripts/publish-release.mjs"]
                    : ["scripts/check-standard.mjs", "scripts/check-rebuild.mjs"],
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
    const target = consolidatedDocs.get(path) ?? path;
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
