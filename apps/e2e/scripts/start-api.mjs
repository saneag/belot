import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import pg from "pg";

const require = createRequire(import.meta.url);
if (!process.env.TEST_DATABASE_URL)
  throw new Error("Set TEST_DATABASE_URL to a dedicated PostgreSQL test database");
const schema = "e2e_" + process.pid;
const admin = new pg.Pool({ connectionString: process.env.TEST_DATABASE_URL });
await admin.query('CREATE SCHEMA "' + schema + '"');
const url = new URL(process.env.TEST_DATABASE_URL);
url.searchParams.set("options", "-c search_path=" + schema);
const toggleCtrl = createServer((req, res) => {
  if (req.method !== "POST" || req.url !== "/api/sdk/v1/flags") {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ flags: { "backend-game-init": true } }));
});
await new Promise((resolve) => toggleCtrl.listen(0, "127.0.0.1", resolve));
const { port: toggleCtrlPort } = toggleCtrl.address();
const child = spawn(process.execPath, [require.resolve("tsx/cli"), "index.ts"], {
  cwd: new URL("../../api/", import.meta.url),
  env: {
    ...process.env,
    DATABASE_URL: url.toString(),
    PORT: process.env.E2E_API_PORT ?? "3001",
    TOGGLE_CTRL_API_URL: `http://127.0.0.1:${toggleCtrlPort}/api`,
    TOGGLE_CTRL_SERVER_KEY: "tc_server_e2e",
  },
  stdio: "inherit",
});
let stopping = false;
async function cleanup(code = 0) {
  if (stopping) return;
  stopping = true;
  await admin.query('DROP SCHEMA "' + schema + '" CASCADE');
  await admin.end();
  toggleCtrl.close();
  process.exit(code);
}
process.on("SIGINT", () => child.kill("SIGINT"));
process.on("SIGTERM", () => child.kill("SIGTERM"));
child.on("exit", (code) => void cleanup(code ?? 0));
