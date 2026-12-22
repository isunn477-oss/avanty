import { readFile } from "node:fs/promises";
import prettier from "prettier";

const targets = ["src/server/config/env.ts", "tests/env.test.ts"];

for (const target of targets) {
  const source = await readFile(target, "utf8");
  const formatted = await prettier.format(source, { filepath: target });
  process.stdout.write(`FORMAT_FILE_BEGIN:${target}\n${formatted}\nFORMAT_FILE_END:${target}\n`);
}
