import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const tag = process.argv[2];
const { version } = JSON.parse(read("package.json"));
const { plugins } = JSON.parse(read("src-tauri/tauri.conf.json"));
const cargoVersion = /^version = "(.+)"$/m.exec(read("src-tauri/Cargo.toml"))?.[1];

const problems = [
	tag !== `v${version}` && `The tag is ${tag}, but package.json has ${version}`,
	cargoVersion !== version && `Cargo.toml has ${cargoVersion}, but package.json has ${version}`,
	!plugins.updater.pubkey && "plugins.updater.pubkey is empty in tauri.conf.json, players could not update"
].filter(Boolean);

problems.forEach(problem => console.error(problem));
process.exitCode = problems.length ? 1 : 0;