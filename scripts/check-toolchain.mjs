import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
const contract = JSON.parse(await readFile("contracts/standard.json", "utf8"));
const expected = contract.coreToolchain.pins;
const version = (command, args) => execFileSync(command, args, { encoding: "utf8" }).trim();
const checks = [
  ["bun", version("bun", ["--version"]), expected.bun],
  ["uv", version("uv", ["--version"]).split(/\s+/)[1], expected.uv],
  [
    "python",
    version("uv", [
      "run",
      "--no-project",
      "--python",
      expected.python,
      "python",
      "--version",
    ]).split(/\s+/)[1],
    expected.python,
  ],
  [
    "just",
    version("uv", [
      "tool",
      "run",
      "--from",
      `rust-just==${expected.just}`,
      "just",
      "--version",
    ]).split(/\s+/)[1],
    expected.just,
  ],
  ["lefthook", version("bunx", ["lefthook", "version"]), expected.lefthook],
  [
    "commitlint",
    version("bunx", ["commitlint", "--version"]).split("@").at(-1),
    expected["@commitlint/cli"],
  ],
  ["oxfmt", version("bunx", ["oxfmt", "--version"]).split(/\s+/).at(-1), expected.oxfmt],
  ["oxlint", version("bunx", ["oxlint", "--version"]).split(/\s+/).at(-1), expected.oxlint],
  [
    "dependency-cruiser",
    version("bunx", ["depcruise", "--version"]).split(/\s+/).at(-1),
    expected["dependency-cruiser"],
  ],
  ["knip", version("bunx", ["knip", "--version"]).split(/\s+/).at(-1), expected.knip],
];
for (const [name, actual, wanted] of checks)
  if (actual !== wanted)
    throw new Error(`${name} version mismatch: expected ${wanted}, got ${actual}`);
for (const [name, wanted] of Object.entries({
  "@commitlint/cli": expected["@commitlint/cli"],
  oxfmt: expected.oxfmt,
  oxlint: expected.oxlint,
  dependencyCruiser: expected["dependency-cruiser"],
  knip: expected.knip,
})) {
  const pkg = name === "dependencyCruiser" ? "dependency-cruiser" : name;
  const actual = JSON.parse(await readFile(`node_modules/${pkg}/package.json`, "utf8")).version;
  if (actual !== wanted)
    throw new Error(`${pkg} version mismatch: expected ${wanted}, got ${actual}`);
}
console.log("Pinned runtime and installed JavaScript tool versions verified.");
