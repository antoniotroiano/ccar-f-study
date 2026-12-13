/* Raises the app version in one step before a release.
   Usage: node tools/bump-version.mjs patch|minor|major|<x.y.z>
          node tools/bump-version.mjs            (prints the current version)
   Changes "version" in package.json and package-lock.json. The service worker cache name and the version shown
   in the app follow from there. Does not touch CHANGELOG.md: add the entry yourself. */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const packagePath = join(root, "package.json");
const lockPath = join(root, "package-lock.json");
const VERSION_PATTERN = /^\d+\.\d+\.\d+$/;

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

const packageJson = JSON.parse(readFileSync(packagePath, "utf8"));
const current = packageJson.version;
if (!VERSION_PATTERN.test(current)) fail(`package.json has no valid version: ${current}`);

const [argument] = process.argv.slice(2);
if (argument === undefined) {
  console.log(`Current version: ${current}`);
  process.exit(0);
}

const [major, minor, patch] = current.split(".").map(Number);
let next;
if (argument === "patch") next = [major, minor, patch + 1];
else if (argument === "minor") next = [major, minor + 1, 0];
else if (argument === "major") next = [major + 1, 0, 0];
else if (VERSION_PATTERN.test(argument)) next = argument.split(".").map(Number);
else fail("Use patch, minor, major or a version like 1.2.3");
const version = next.join(".");

// Writes the file with the same indentation and final newline as before
const writeJson = (path, data) => writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);

packageJson.version = version;
writeJson(packagePath, packageJson);

const lock = JSON.parse(readFileSync(lockPath, "utf8"));
lock.version = version;
if (lock.packages?.[""]) lock.packages[""].version = version;
writeJson(lockPath, lock);

console.log(`Version ${current} -> ${version}`);
console.log("Next: add an entry to CHANGELOG.md, run the tests, then the release.");
