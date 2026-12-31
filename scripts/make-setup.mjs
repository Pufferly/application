import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [launcher, folder] = process.argv.slice(2);
const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const files = readFileSync(join(folder, `Pufferly_${version}_x64-setup.exe`));
const size = Buffer.alloc(8);
size.writeBigUInt64LE(BigInt(files.length));

writeFileSync(join(folder, `Pufferly-Setup-${version}.exe`), Buffer.concat([readFileSync(launcher), files, size, Buffer.from("PUFFERLY-PACKAGE")]));