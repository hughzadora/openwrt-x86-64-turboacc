import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { StandardContractSchema } from "@rill/standard";
import { requiredOutcomes, validateReleaseEvidence } from "./release-evidence.mjs";
import {
  parseSourceChecksums,
  validateArtifactNames,
  verifyArtifactBytes,
} from "./release-inputs.mjs";

const projectRoot = process.cwd();
const tempRoot = await mkdtemp(path.join(os.tmpdir(), "release-evidence-test-"));
const fixtureRoot = path.join(tempRoot, "repo");
const outsideFile = path.join(tempRoot, "outside.md");
const manifestSha256 = "b".repeat(64);
const hostedRunId = 123;
const contract = StandardContractSchema.parse(
  JSON.parse(await readFile(path.join(projectRoot, "contracts/standard.json"), "utf8")),
);
const imageArtifacts = [
  "stable-openwrt-x86-64-generic-squashfs-combined.img.gz",
  "stable-openwrt-x86-64-generic-squashfs-combined-efi.img.gz",
  "stable-openwrt-x86-64-generic-image.iso",
  "stable-openwrt-x86-64-generic-image-efi.iso",
];

try {
  await mkdir(path.join(fixtureRoot, "build/out-stable"), { recursive: true });
  await mkdir(path.join(fixtureRoot, "scripts"), { recursive: true });
  await writeFile(path.join(fixtureRoot, "README.md"), "fixture documentation\n");
  await writeFile(path.join(fixtureRoot, "scripts/check-rebuild.mjs"), "export {};\n");
  await writeFile(outsideFile, "outside fixture\n");
  await symlink(outsideFile, path.join(fixtureRoot, "outside-link"));
  const gitEnv = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null" };
  execFileSync("git", ["init", "-q", "-b", "main", fixtureRoot], { env: gitEnv });
  execFileSync("git", ["add", "README.md", "scripts/check-rebuild.mjs"], {
    cwd: fixtureRoot,
    env: gitEnv,
  });
  execFileSync(
    "git",
    [
      "-c",
      "user.name=Evidence Fixture",
      "-c",
      "user.email=evidence@example.invalid",
      "commit",
      "-q",
      "-m",
      "fixture candidate",
    ],
    { cwd: fixtureRoot, env: gitEnv },
  );
  const commit = execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: fixtureRoot,
    encoding: "utf8",
  }).trim();
  assert.equal(contract.metrics.qualityChecks.required, requiredOutcomes.length);
  await writeFile(
    path.join(fixtureRoot, "build/out-stable/build-manifest.json"),
    `{"repo_sha":"${commit}"}\n`,
  );
  await writeFile(
    path.join(fixtureRoot, "build/out-stable/SHA256SUMS.txt"),
    `${"0".repeat(64)}  fixture.img.gz\n`,
  );
  const evidencePath = (name) => path.join(fixtureRoot, name);
  const hostedUrl = `https://github.com/hughzadora/openwrt-x86-64-turboacc/actions/runs/${hostedRunId}`;
  const makeEvidence = () => ({
    manifestSha256,
    report: {
      candidate: commit,
      contract: {
        ...structuredClone(contract),
        metrics: {
          ...contract.metrics,
          completedAt: "2026-12-24T01:00:00Z",
          elapsedMinutes: 60,
          qualityChecks: {
            required: requiredOutcomes.length,
            passed: requiredOutcomes.length,
            failed: 0,
            skipped: 0,
          },
        },
      },
      outcomes: Object.fromEntries(
        requiredOutcomes.map((key) => [
          key,
          {
            status: "PASS",
            implementation: `Implemented ${key}`,
            verification: `Verified ${key} for ${commit}`,
            evidence:
              key === "hosted-ci"
                ? [hostedUrl]
                : [
                    key === "firmware-build"
                      ? "build/out-stable/build-manifest.json"
                      : key === "artifact-integrity"
                        ? "build/out-stable/SHA256SUMS.txt"
                        : key === "whole-product-rebuild"
                          ? "scripts/check-rebuild.mjs"
                          : "README.md",
                  ],
          },
        ]),
      ),
    },
  });
  const context = { commit, manifestSha256, contract, root: fixtureRoot, hostedRunId };
  assert.equal(
    (await validateReleaseEvidence({ ...context, evidence: makeEvidence() })).candidate,
    commit,
  );

  const staleCandidate = makeEvidence();
  staleCandidate.report.candidate = "c".repeat(40);
  await assert.rejects(
    validateReleaseEvidence({ ...context, evidence: staleCandidate }),
    /not bound/,
  );
  await assert.rejects(
    validateReleaseEvidence({
      ...context,
      evidence: { ...makeEvidence(), manifestSha256: "d".repeat(64) },
    }),
    /manifest digest/,
  );
  const missingOutcome = makeEvidence();
  delete missingOutcome.report.outcomes["whole-product-rebuild"];
  await assert.rejects(
    validateReleaseEvidence({ ...context, evidence: missingOutcome }),
    /exactly the required outcomes/,
  );
  const pendingOutcome = makeEvidence();
  pendingOutcome.report.outcomes["accessibility-usability"].status = "UNVERIFIED";
  pendingOutcome.report.contract.metrics.qualityChecks.passed -= 1;
  pendingOutcome.report.contract.metrics.qualityChecks.skipped += 1;
  await assert.rejects(
    validateReleaseEvidence({ ...context, evidence: pendingOutcome }),
    /every required outcome passed/,
  );
  const missingRun = makeEvidence();
  missingRun.report.outcomes["hosted-ci"].evidence = ["README.md"];
  await assert.rejects(
    validateReleaseEvidence({ ...context, evidence: missingRun }),
    /successful exact-SHA Actions run/,
  );
  const staleRun = makeEvidence();
  staleRun.report.outcomes["hosted-ci"].evidence = [hostedUrl.replace("123", "122")];
  await assert.rejects(
    validateReleaseEvidence({ ...context, evidence: staleRun }),
    /unsupported or stale/,
  );
  const replacedContract = makeEvidence();
  replacedContract.report.contract.documentation.readme = "other.md";
  await assert.rejects(
    validateReleaseEvidence({ ...context, evidence: replacedContract }),
    /cannot replace/,
  );
  const escapedEvidence = makeEvidence();
  escapedEvidence.report.outcomes["whole-product-rebuild"].evidence = ["outside-link"];
  await assert.rejects(
    validateReleaseEvidence({ ...context, evidence: escapedEvidence }),
    /escapes repository/,
  );
  const emptyEvidence = makeEvidence();
  emptyEvidence.report.outcomes["whole-product-rebuild"].evidence = ["empty.md"];
  await writeFile(path.join(fixtureRoot, "empty.md"), "");
  await assert.rejects(
    validateReleaseEvidence({ ...context, evidence: emptyEvidence }),
    /empty evidence file/,
  );

  // A tracked evidence file edited after the candidate commit is stale even if
  // the edit looks plausible; only the candidate tree binds it.
  await writeFile(path.join(fixtureRoot, "README.md"), `${commit}\n`);
  await assert.rejects(
    validateReleaseEvidence({ ...context, evidence: makeEvidence() }),
    /differs from the candidate commit/,
  );
  await writeFile(path.join(fixtureRoot, "README.md"), "fixture documentation\n");
  assert.equal(
    (await validateReleaseEvidence({ ...context, evidence: makeEvidence() })).candidate,
    commit,
  );

  // Generated evidence that carries a different candidate SHA is stale.
  const staleOutput = makeEvidence();
  staleOutput.report.outcomes.formatting.evidence = ["build/out-stable/stale.txt"];
  await mkdir(path.join(fixtureRoot, "build/out-stable"), { recursive: true });
  await writeFile(path.join(fixtureRoot, "build/out-stable/stale.txt"), `${"c".repeat(40)}\n`);
  await assert.rejects(
    validateReleaseEvidence({ ...context, evidence: staleOutput }),
    /does not bind the candidate commit/,
  );

  validateArtifactNames(imageArtifacts);
  assert.throws(
    () => validateArtifactNames(imageArtifacts.slice(1)),
    /missing required release image/,
  );
  assert.throws(
    () => validateArtifactNames(["stable-../../outside.img.gz"]),
    /invalid or unsupported/,
  );
  const validChecksums = `${"a".repeat(64)}  ${imageArtifacts[0]}\n${"b".repeat(64)}  ${imageArtifacts[1]}\n${"c".repeat(64)}  ${imageArtifacts[2]}\n${"d".repeat(64)}  ${imageArtifacts[3]}\n${"e".repeat(64)}  build-manifest.json\n`;
  assert.equal(parseSourceChecksums(validChecksums, imageArtifacts).length, 5);
  assert.throws(
    () => verifyArtifactBytes(Buffer.from("bad"), "a".repeat(64), imageArtifacts[0]),
    /checksum mismatch/,
  );
  assert.throws(
    () => parseSourceChecksums(`${validChecksums}../outside  ${"f".repeat(64)}\n`, imageArtifacts),
    /invalid or unsafe/,
  );
  assert.equal(
    await realpath(evidencePath("README.md")),
    path.join(await realpath(fixtureRoot), "README.md"),
  );
} finally {
  await rm(tempRoot, { recursive: true, force: true });
}

console.log("Release evidence and input checks passed with isolated fixtures.");
