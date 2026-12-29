import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const folder = process.argv[2];
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const name = `Pufferly_${version}_x64-setup.exe`;
const installer = readFileSync(join(folder, name));
const signature = readFileSync(join(folder, `${name}.sig`), "utf8").trim();

const release = {
	version,
	files: [{ id: "windows", name, size: installer.length, sha256: createHash("sha256").update(installer).digest("hex") }],
	updates: [{ target: "windows-x86_64", name, signature }]
}

writeFileSync(join(folder, "release.json"), JSON.stringify(release, null, "\t"));