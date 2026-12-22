import { readFile } from "node:fs/promises";
import prettier from "prettier";

const target = "src/server/config/env.ts";
const source = await readFile(target, "utf8");
const formatted = await prettier.format(source, { filepath: target });
const before = source.split("\n");
const after = formatted.split("\n");
const rows = before.length + 1;
const cols = after.length + 1;
const dp = Array.from({ length: rows }, () => new Uint16Array(cols));

for (let i = before.length - 1; i >= 0; i -= 1) {
  for (let j = after.length - 1; j >= 0; j -= 1) {
    dp[i][j] = before[i] === after[j]
      ? 1 + dp[i + 1][j + 1]
      : Math.max(dp[i + 1][j], dp[i][j + 1]);
  }
}

const changes = [];
let i = 0;
let j = 0;
while (i < before.length || j < after.length) {
  if (i < before.length && j < after.length && before[i] === after[j]) {
    i += 1;
    j += 1;
    continue;
  }
  const removed = [];
  const added = [];
  while (
    i < before.length || j < after.length
  ) {
    if (i < before.length && j < after.length && before[i] === after[j]) break;
    if (j < after.length && (i >= before.length || dp[i][j + 1] >= dp[i + 1][j])) {
      added.push(after[j]);
      j += 1;
    } else {
      removed.push(before[i]);
      i += 1;
    }
  }
  changes.push({ removed, added });
}

for (const change of changes) {
  process.stdout.write("FORMAT_REMOVE:" + JSON.stringify(change.removed) + "\n");
  process.stdout.write("FORMAT_ADD:" + JSON.stringify(change.added) + "\n");
}
process.stdout.write("FORMAT_DIFF_BLOCKS:" + changes.length + "\n");
