import { readdir } from "node:fs/promises";
import process from "node:process";
import path from "node:path";

const API_ROOT = path.resolve("api");
const MAX_SERVERLESS_FUNCTIONS = 12;
const NEWLINE = String.fromCharCode(10);

async function collectFunctions(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectFunctions(absolute)));
    } else if (entry.isFile() && /\.(?:mjs|cjs|js|ts)$/.test(entry.name)) {
      files.push(path.relative(process.cwd(), absolute).split(path.sep).join("/"));
    }
  }

  return files;
}

const functions = (await collectFunctions(API_ROOT)).sort();

if (functions.length > MAX_SERVERLESS_FUNCTIONS) {
  process.stderr.write(
    "AVANTY_SERVERLESS_FUNCTION_LIMIT=FAILED " +
      "functions=" + functions.length + " limit=" + MAX_SERVERLESS_FUNCTIONS + NEWLINE,
  );
  for (const file of functions) process.stderr.write(" - " + file + NEWLINE);
  process.exit(1);
}

process.stdout.write(
  "AVANTY_SERVERLESS_FUNCTION_LIMIT=OK " +
    "functions=" + functions.length + " limit=" + MAX_SERVERLESS_FUNCTIONS + NEWLINE,
);
