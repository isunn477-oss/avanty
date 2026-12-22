import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import * as prettier from "prettier";

const root = process.cwd();
const targets = [
  "api/v1/profile.ts",
  "api/v1/search.ts",
  "src/server/auth/supabase.ts",
  "tests/search.test.ts",
];

async function formatSources() {
  for (const relativePath of targets) {
    const absolutePath = path.join(root, relativePath);
    const source = await readFile(absolutePath, "utf8");
    const config = (await prettier.resolveConfig(absolutePath)) ?? {};
    const formatted = await prettier.format(source, {
      ...config,
      filepath: absolutePath,
    });
    await writeFile(absolutePath, formatted, "utf8");
    console.log("AVANTY_FORMAT_FILE_BEGIN " + relativePath);
    process.stdout.write(formatted);
    console.log("AVANTY_FORMAT_FILE_END " + relativePath);
  }
}

async function createSnapshot() {
  const snapshotDir = path.join(root, "public", "_format_snapshot");
  await mkdir(snapshotDir, { recursive: true });
  const manifest = [];

  for (const relativePath of targets) {
    const source = await readFile(path.join(root, relativePath), "utf8");
    const name = relativePath.replaceAll("/", "--") + ".txt";
    await writeFile(path.join(snapshotDir, name), source, "utf8");
    manifest.push({ source: relativePath, snapshot: name, bytes: Buffer.byteLength(source) });
  }

  await writeFile(
    path.join(snapshotDir, "manifest.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), files: manifest }, null, 2),
    "utf8",
  );
}

if (process.argv.includes("--write")) await formatSources();
if (process.argv.includes("--snapshot")) await createSnapshot();
if (!process.argv.includes("--write") && !process.argv.includes("--snapshot")) {
  throw new Error("Pass --write or --snapshot.");
}
console.log("AVANTY_FORMAT_SNAPSHOT=OK");
