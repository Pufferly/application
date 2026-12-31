import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const folder = process.argv[2];
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const setupName = `Pufferly-Setup-${version}.exe`;
const updateName = `Pufferly_${version}_x64-setup.exe`;
const setup = readFileSync(join(folder, setupName));
const signature = readFileSync(join(folder, `${updateName}.sig`), "utf8").trim();

const release = {
	version,
	files: [{ id: "windows", name: setupName, size: setup.length, sha256: createHash("sha256").update(setup).digest("hex") }],
	updates: [{ target: "windows-x86_64", name: updateName, signature }]
}

writeFileSync(join(folder, "release.json"), JSON.stringify(release, null, "\t"));