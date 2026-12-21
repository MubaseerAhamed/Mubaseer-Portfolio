import { owner } from "./admin.js";
import { fileURLToPath } from "node:url";
import { spawn, execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { createInterface } from "node:readline/promises";
import { keyPath, nonce, sign } from "./control.mjs";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const origin = "http://127.0.0.1:4173";
let challenge = "",
  key;
async function contact(op) {
  const id = nonce();
  key = existsSync(keyPath) ? readFileSync(keyPath, "utf8") : nonce();
  const r = await fetch(origin + "/manager-check", {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(3000),
    headers: {
      "X-Request-Id": id,
      "X-Operation": op,
      "X-Proof": sign(key, op + id + (op === "check" ? "" : challenge)),
    },
  });
  if (!r.ok)
    throw Error(
      "Port 4173 is in use by an unverified service. Close it first.",
    );
  const reply = await r.json();
  if (reply.proof !== sign(key, "dashboard" + id + reply.challenge))
    throw Error("Dashboard verification failed.");
  challenge = reply.challenge;
}
async function start() {
  console.log("Portfolio Manager | Checking GitHub sign-in...");
  let id;
  try {
    id = execFileSync(
      "gh",
      ["api", "--hostname", "github.com", "user", "--jq", ".id"],
      { encoding: "utf8", timeout: 20000 },
    ).trim();
  } catch {
    throw Error(
      "Sign in with gh auth login for github.com, then reopen the shortcut.",
    );
  }
  if (id !== String(owner))
    throw Error(
      "Only MubaseerAhamed can launch this manager. Switch accounts with gh auth switch.",
    );
  try {
    await contact("check");
  } catch (e) {
    if (e.cause?.code !== "ECONNREFUSED") throw e;
    console.log("Starting local dashboard...");
    const child = spawn("cmd.exe", ["/d", "/c", "npm.cmd start"], {
      stdio: "ignore",
      detached: true,
      windowsHide: true,
    });
    child.unref();
    for (let n = 0; n < 60; n++) {
      await delay(300);
      try {
        await contact("check");
        break;
      } catch (err) {
        if (err.cause?.code !== "ECONNREFUSED") throw err;
      }
    }
    if (!challenge)
      throw Error(
        "Server did not start. Run npm.cmd start in the repository for details.",
      );
  }
  await contact("code");
  console.log(
    "Open " +
      origin +
      "/admin and paste this one-time code within five minutes if prompted:\n\n    " +
      sign(key, "login" + challenge).slice(0, 16) +
      "\n",
  );
  execFileSync("powershell.exe", [
    "-NoProfile",
    "-NonInteractive",
    "-Command",
    "Start-Process 'http://127.0.0.1:4173/admin'",
  ]);
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const reply = await rl.question(
      "Type S then Enter to stop the server, or press Enter to leave it running. ",
    );
    if (reply.trim().toLowerCase() === "s") {
      await contact("check");
      await contact("stop");
      console.log("Server stopped.");
    }
  } finally {
    rl.close();
  }
}
start().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
