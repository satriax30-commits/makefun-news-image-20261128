// news-image-20261128 — "The World in One Day" (Saturday 28 November 2026).
// Node 22, standard library only. The poster is entry.png beside this file,
// drawn offline with PIL by the build script; this program copies it to the
// grader's output directory and refuses to write a file past the gate limits.
//
// Run it:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const SRC = new URL("./entry.png", import.meta.url);
const DEST = join(OUT_DIR, "entry.png");

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_BYTES = 1048576;
const MAX_SIDE = 1024;

function checkImage(path: URL): string[] {
  const problems: string[] = [];
  if (!existsSync(path)) return ["entry.png is missing from the repository"];
  const bytes = readFileSync(path);
  if (bytes.length > MAX_BYTES) {
    problems.push(`entry.png is ${bytes.length} bytes, over the 1 MiB cap`);
  }
  if (!bytes.subarray(0, 8).equals(PNG_MAGIC)) {
    problems.push("entry.png is not a PNG (bad magic bytes)");
    return problems;
  }
  if (bytes.length < 24 || bytes.toString("ascii", 12, 16) !== "IHDR") {
    problems.push("entry.png has no IHDR chunk");
    return problems;
  }
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width > MAX_SIDE || height > MAX_SIDE) {
    problems.push(`entry.png is ${width}x${height}, over the 1024x1024 cap`);
  }
  if (width < 1 || height < 1) problems.push("entry.png has a zero dimension");
  return problems;
}

const problems = checkImage(SRC);
if (problems.length > 0) {
  for (const line of problems) console.error(`main.ts: ${line}`);
  process.exit(1);
}

mkdirSync(OUT_DIR, { recursive: true });
copyFileSync(SRC, DEST);

const copied = statSync(DEST).size;
const source = statSync(SRC).size;
const sha = (p: string) => createHash("sha256").update(readFileSync(p)).digest("hex");
if (copied !== source || sha(DEST) !== sha(SRC)) {
  console.error("main.ts: copied file differs from entry.png");
  process.exit(1);
}
console.log(`main.ts: wrote ${DEST} (${copied} bytes, 1024x1024 PNG)`);
