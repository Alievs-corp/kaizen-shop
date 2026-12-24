import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const api = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "apps", "api");
const wrapper = process.platform === "win32" ? "gradlew.bat" : "gradlew";
const command = `"${path.join(api, wrapper)}" ${process.argv.slice(2).join(" ")}`;
const result = spawnSync(command, { cwd: api, stdio: "inherit", shell: true });

process.exit(result.status ?? 1);
