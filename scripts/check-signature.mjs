import { createHash, createPublicKey, verify } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const KEY_START = Buffer.from("302a300506032b6570032100", "hex");

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const partsOf = text => {
	const bytes = Buffer.from(Buffer.from(text, "base64").toString("utf8").split("\n")[1], "base64");
	return { id: bytes.subarray(2, 10), value: bytes.subarray(10) }
}

const { version } = JSON.parse(read("package.json"));
const config = JSON.parse(process.argv[3] ? readFileSync(process.argv[3], "utf8") : read("src-tauri/tauri.conf.json"));
const update = join(process.argv[2], `Pufferly_${version}_x64-setup.exe`);
const key = partsOf(config.plugins.updater.pubkey);
const signature = partsOf(readFileSync(`${update}.sig`, "utf8"));
const publicKey = createPublicKey({ key: Buffer.concat([KEY_START, key.value]), format: "der", type: "spki" });
const hash = createHash("blake2b512").update(readFileSync(update)).digest();

if (!key.id.equals(signature.id) || !verify(null, hash, publicKey, signature.value)) {
	console.error("The update is signed with another key, launchers would not accept it");
	process.exitCode = 1;
}