import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

async function files(root) {
  const out = [];
  for (const entry of await readdir(root, { withFileTypes: true })) {
    if ([".git", "node_modules", "build"].includes(entry.name)) continue;
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) out.push(...(await files(full)));
    else if (/\.md$/i.test(entry.name)) out.push(full);
  }
  return out;
}
const docs = await files(".");
const failures = [];
for (const file of docs) {
  const source = await readFile(file, "utf8");
  for (const match of source.matchAll(
    /!??\[[^\]]*\]\(([^\s)]+)(?:\s+[^)]*)?\)|^\[[^\]]+\]:\s*<?([^\s>]+)>?/gm,
  )) {
    const link = match[1] ?? match[2];
    if (!link || /^(?:https?:|mailto:|#)/i.test(link)) continue;
    const [target, anchor] = link.split("#", 2);
    const resolved = path.resolve(path.dirname(file), decodeURIComponent(target));
    if (!resolved.startsWith(`${process.cwd()}${path.sep}`) && resolved !== process.cwd()) {
      failures.push(`${file}: link escapes repository: ${link}`);
      continue;
    }
    try {
      const body = await readFile(resolved, "utf8");
      if (anchor) {
        const headings = body
          .split("\n")
          .filter((line) => /^#{1,6}\s/.test(line))
          .map((line) =>
            line
              .replace(/^#+\s+/, "")
              .toLowerCase()
              .replace(/[^\p{L}\p{N}_ -]/gu, "")
              .trim()
              .replace(/\s+/g, "-"),
          );
        if (!headings.includes(decodeURIComponent(anchor).toLowerCase()))
          failures.push(`${file}: missing anchor ${link}`);
      }
    } catch {
      failures.push(`${file}: missing target ${link}`);
    }
  }
}
if (failures.length) throw new Error(failures.join("\n"));
console.log(`Checked local Markdown links in ${docs.length} files.`);
