// Version-consistency check: CHANGELOG head vD, DEV/PREVIOUS cores in
// server source, and package.json "version" must agree, with DEV exactly
// one semver bump above PREVIOUS. Exit 1 on any mismatch; prints all values.
import { readFileSync } from "node:fs";
const root = new URL("..", import.meta.url);
const changelog = readFileSync(new URL("CHANGELOG.md", root), "utf8");
const actions = readFileSync(new URL("server/src/actions.ts", root), "utf8");
const pkg = JSON.parse(readFileSync(new URL("package.json", root), "utf8"));
const grab = (re, text, label) => { const m = text.match(re); if (!m) { console.error(`missing ${label}`); process.exit(1); } return m[1]; };
const changelogVersion = grab(/^## vD:(\d+\.\d+\.\d+)/m, changelog, "changelog vD head");
const dev = grab(/^const DEV_VERSION_CORE = "(\d+\.\d+\.\d+)";/m, actions, "DEV_VERSION_CORE");
const previous = grab(/^const PREVIOUS_DEV_VERSION_CORE = "(\d+\.\d+\.\d+)";/m, actions, "PREVIOUS_DEV_VERSION_CORE");
const parse = v => v.split(".").map(Number);
const [a,b,c] = parse(previous), [x,y,z] = parse(dev);
const oneBump = (x===a+1&&y===0&&z===0)||(x===a&&y===b+1&&z===0)||(x===a&&y===b&&z===c+1);
const problems = [];
if (changelogVersion !== dev) problems.push(`changelog vD:${changelogVersion} != DEV_VERSION_CORE ${dev}`);
if (pkg.version !== dev) problems.push(`package.json version ${pkg.version} != DEV_VERSION_CORE ${dev}`);
if (!oneBump) problems.push(`DEV ${dev} is not exactly one bump above PREVIOUS ${previous}`);
console.log(`changelog=${changelogVersion} dev=${dev} previous=${previous} package=${pkg.version}`);
if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
console.log("version consistent");
