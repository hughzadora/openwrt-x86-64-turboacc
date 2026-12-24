import { createHash } from "node:crypto";

export const requiredImagePatterns = [
  /^stable-openwrt-x86-64-generic-squashfs-combined\.img\.gz$/,
  /^stable-openwrt-x86-64-generic-squashfs-combined-efi\.img\.gz$/,
  /^stable-openwrt-x86-64-generic-image\.iso$/,
  /^stable-openwrt-x86-64-generic-image-efi\.iso$/,
];

export function validateArtifactNames(artifacts) {
  if (!Array.isArray(artifacts) || artifacts.length === 0)
    throw new Error("build manifest must identify at least one artifact");
  if (new Set(artifacts).size !== artifacts.length)
    throw new Error("build manifest contains duplicate artifact names");
  for (const name of artifacts) {
    if (
      typeof name !== "string" ||
      !/^[A-Za-z0-9][A-Za-z0-9._+-]*$/.test(name) ||
      !name.startsWith("stable-") ||
      !/\.(?:img\.gz|iso|manifest|bin|apk)$/.test(name)
    )
      throw new Error(`invalid or unsupported release artifact name: ${name}`);
  }
  for (const pattern of requiredImagePatterns) {
    if (!artifacts.some((name) => pattern.test(name)))
      throw new Error(`build manifest is missing required release image: ${pattern}`);
  }
}

export function parseSourceChecksums(text, artifacts) {
  const lines = text
    .trimEnd()
    .split("\n")
    .map((line) => {
      const match = /^([0-9a-f]{64})  ([A-Za-z0-9][A-Za-z0-9._+-]*)$/.exec(line);
      if (!match) throw new Error(`invalid or unsafe source checksum line: ${line}`);
      return { digest: match[1], name: match[2] };
    });
  const names = lines.map(({ name }) => name);
  const expected = [...artifacts, "build-manifest.json"].sort();
  if (
    new Set(names).size !== names.length ||
    JSON.stringify(names.toSorted()) !== JSON.stringify(expected)
  )
    throw new Error("source checksum file does not exactly cover manifest and listed artifacts");
  return lines;
}

export function verifyArtifactBytes(data, expectedDigest, name) {
  const actual = createHash("sha256").update(data).digest("hex");
  if (actual !== expectedDigest) throw new Error(`source artifact checksum mismatch: ${name}`);
  return actual;
}
