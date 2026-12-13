/* Prints the CHANGELOG entry of one version, to paste into the description of a GitHub release.
   Usage: node tools/release-notes.mjs            (current version from package.json)
          node tools/release-notes.mjs 0.3.0
          add --title or --body to print only that part (the release workflow does this) */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const current = JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
const args = process.argv.slice(2);
const onlyTitle = args.includes("--title");
const onlyBody = args.includes("--body");
const version = args.find((arg) => !arg.startsWith("--")) ?? current;

const lines = readFileSync(join(root, "CHANGELOG.md"), "utf8").split("\n");
const start = lines.findIndex((line) => line.startsWith(`## ${version} `));
if (start === -1) {
  console.error(`No entry for version ${version} in CHANGELOG.md`);
  process.exit(1);
}
let end = lines.findIndex((line, index) => index > start && line.startsWith("## "));
if (end === -1) end = lines.length;

const title = lines[start].replace("## ", "");
const body = lines
  .slice(start + 1, end)
  .join("\n")
  .trim();

if (onlyTitle) console.log(title);
else if (onlyBody) console.log(body);
else {
  console.log(`Tag: v${version}`);
  console.log(`Title: ${title}`);
  console.log("");
  console.log(body);
}
if (version !== current) console.error(`\nNote: the app itself is at version ${current}.`);
