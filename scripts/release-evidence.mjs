import { execFileSync, spawnSync } from "node:child_process";
import { readFile, realpath, stat } from "node:fs/promises";
import path from "node:path";
import { StandardEvidenceSchema, checkDeliveryGate } from "@rill/standard";
export const requiredOutcomes = [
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

const sameJson = (left, right) => JSON.stringify(left) === JSON.stringify(right);

export async function validateReleaseEvidence({
  evidence,
  commit,
  manifestSha256,
  contract,
  root,
  hostedRunId,
}) {
  if (!evidence || typeof evidence !== "object" || !evidence.report)
    throw new Error("release evidence record must contain a report and manifestSha256");
  const report = StandardEvidenceSchema.parse(evidence.report);
  if (report.candidate !== commit) throw new Error(`delivery evidence is not bound to ${commit}`);
  if (evidence.manifestSha256 !== manifestSha256)
    throw new Error("delivery evidence build manifest digest does not match the candidate build");
  if (
    !sameJson(report.contract.coreToolchain, contract.coreToolchain) ||
    !sameJson(report.contract.commitPolicy, contract.commitPolicy) ||
    !sameJson(report.contract.documentation, contract.documentation)
  )
    throw new Error("delivery evidence cannot replace the repository Standard contract");
  if (report.contract.metrics.qualityChecks.required !== requiredOutcomes.length)
    throw new Error("delivery evidence metrics do not match the required outcome count");
  if (!Number.isFinite(report.contract.metrics.elapsedMinutes))
    throw new Error("release evidence metrics must record completed elapsed time");
  if (report.contract.metrics.completedAt === null)
    throw new Error("release evidence metrics must record completion time");
  if (report.contract.metrics.qualityChecks.passed !== requiredOutcomes.length)
    throw new Error("release evidence metrics must report every required outcome passed");
  if (
    report.contract.metrics.qualityChecks.failed !== 0 ||
    report.contract.metrics.qualityChecks.skipped !== 0
  )
    throw new Error("release evidence metrics cannot contain failed or skipped outcomes");
  if (Object.keys(report.outcomes).length !== requiredOutcomes.length)
    throw new Error("delivery evidence must contain exactly the required outcomes");

  const missing = requiredOutcomes.filter((key) => !Object.hasOwn(report.outcomes, key));
  if (missing.length) throw new Error(`delivery evidence missing: ${missing.join(", ")}`);
  for (const [key, outcome] of Object.entries(report.outcomes)) {
    if (!requiredOutcomes.includes(key)) throw new Error(`unexpected delivery outcome: ${key}`);
    if (!outcome.evidence.length)
      throw new Error(`delivery evidence references missing for ${key}`);
    for (const reference of outcome.evidence) {
      if (reference.startsWith("https://")) {
        if (
          key !== "hosted-ci" ||
          reference !==
            `https://github.com/hughzadora/openwrt-x86-64-turboacc/actions/runs/${hostedRunId}`
        )
          throw new Error(`unsupported or stale external evidence reference for ${key}`);
        continue;
      }
      if (path.isAbsolute(reference) || reference.split(/[\\/]/).includes(".."))
        throw new Error(`unsafe evidence reference for ${key}: ${reference}`);
      if (/^build\/out-stable\/.*\.(?:img\.gz|iso|manifest|bin|apk)$/.test(reference))
        throw new Error(`firmware artifacts are not verification records for ${key}`);
      const evidencePath = path.join(root, reference);
      const resolvedRoot = await realpath(root);
      const resolvedPath = await realpath(evidencePath);
      if (!resolvedPath.startsWith(`${resolvedRoot}${path.sep}`))
        throw new Error(`evidence reference escapes repository for ${key}: ${reference}`);
      const metadata = await stat(resolvedPath);
      if (!metadata.isFile())
        throw new Error(`evidence reference is not a regular file for ${key}`);
      const data = await readFile(resolvedPath);
      if (data.length === 0) throw new Error(`empty evidence file for ${key}: ${reference}`);
      // The checksum record is generated and cannot contain its own candidate SHA.
      // It is bound transitively: the publisher verifies its build-manifest.json
      // digest, and the evidence record pins those exact manifest bytes.
      const checksumRecord =
        key === "artifact-integrity" && reference === "build/out-stable/SHA256SUMS.txt";
      if (!checksumRecord) {
        const tracked = spawnSync("git", ["rev-parse", "--verify", `${commit}:${reference}`], {
          cwd: root,
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        });
        if (tracked.status === 0) {
          // Source evidence is bound by the candidate tree, so a working-tree
          // edit made after the candidate commit must not satisfy the gate.
          const actual = execFileSync("git", ["hash-object", "--", resolvedPath], {
            cwd: root,
            encoding: "utf8",
          }).trim();
          if (tracked.stdout.trim() !== actual)
            throw new Error(
              `evidence file for ${key} differs from the candidate commit: ${reference}`,
            );
        } else if (!data.includes(Buffer.from(commit))) {
          // Generated evidence outside the candidate tree must carry the SHA itself.
          throw new Error(
            `generated evidence for ${key} does not bind the candidate commit: ${reference}`,
          );
        }
      }
    }
    if (
      key === "hosted-ci" &&
      !outcome.evidence.includes(
        `https://github.com/hughzadora/openwrt-x86-64-turboacc/actions/runs/${hostedRunId}`,
      )
    )
      throw new Error("hosted-ci evidence must cite the successful exact-SHA Actions run");
  }
  if (
    report.outcomes["hosted-ci"].evidence.length !== 1 ||
    report.outcomes["hosted-ci"].evidence[0] !==
      `https://github.com/hughzadora/openwrt-x86-64-turboacc/actions/runs/${hostedRunId}`
  )
    throw new Error(
      "hosted-ci evidence must exclusively cite the successful exact-SHA Actions run",
    );
  if (
    report.outcomes["firmware-build"].evidence.includes("build/out-stable/build-manifest.json") ===
    false
  )
    throw new Error("firmware-build evidence must cite the build manifest");
  if (
    report.outcomes["artifact-integrity"].evidence.includes("build/out-stable/SHA256SUMS.txt") ===
    false
  )
    throw new Error("artifact-integrity evidence must cite the source checksum record");
  if (
    report.outcomes["whole-product-rebuild"].evidence.includes("scripts/check-rebuild.mjs") ===
    false
  )
    throw new Error("whole-product-rebuild evidence must cite the rebuild gate");
  const delivery = checkDeliveryGate(report, requiredOutcomes);
  if (!delivery.accepted || delivery.pending.length)
    throw new Error(`Rill delivery gate rejected release: ${delivery.pending.join(", ")}`);
  return report;
}
