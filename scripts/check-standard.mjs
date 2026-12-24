import { readFile } from "node:fs/promises";
import {
  DocumentationContractSchema,
  StandardContractSchema,
  checkCoreToolchain,
} from "@rill/standard";

const contract = StandardContractSchema.parse(
  JSON.parse(await readFile("contracts/standard.json", "utf8")),
);
DocumentationContractSchema.parse(contract.documentation);
const { required } = checkCoreToolchain(contract.coreToolchain);
const packageJson = JSON.parse(await readFile("package.json", "utf8"));
for (const [name] of Object.entries(contract.coreToolchain.pins)) {
  if (
    packageJson.devDependencies?.[name] === undefined &&
    ![
      "bun",
      "just",
      "uv",
      "python",
      "editorconfig-checker",
      "gitleaks",
      "semgrep",
      "rumdl",
      "typos",
      "shellcheck",
      "actionlint",
    ].includes(name)
  ) {
    throw new Error(`Pinned JavaScript tool is missing from package.json: ${name}`);
  }
}
for (const path of [contract.documentation.readme, ...contract.documentation.languageMirrors]) {
  const text = await readFile(path, "utf8");
  const headings = path.endsWith("README.zh-CN.md")
    ? ["关于", "致谢"]
    : [contract.documentation.aboutHeading, contract.documentation.acknowledgmentsHeading];
  for (const heading of headings) {
    if (!text.split("\n").some((line) => line.trim() === `## ${heading}`))
      throw new Error(`${path} is missing ## ${heading}`);
  }
}
console.log(
  `Standard contract valid; ${required.length} inherited pins declared; documentation mirrors verified.`,
);
