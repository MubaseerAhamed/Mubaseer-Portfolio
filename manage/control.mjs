import { createHmac, randomBytes, createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
const fingerprint = createHash("sha256")
  .update(import.meta.url)
  .digest("hex")
  .slice(0, 16);
export const keyPath = join(
  process.env.LOCALAPPDATA || homedir(),
  ".portfolio-" + fingerprint,
);
export const nonce = () => randomBytes(24).toString("hex");
export const sign = (key, value) =>
  createHmac("sha256", key).update(value).digest("hex");
let key, challenge;
export function register() {
  key = nonce();
  writeFileSync(keyPath, key, { mode: 0o600 });
}
export function control(req, res, server, local) {
  res.setHeader("Cache-Control", "no-store");
  const id = req.headers["x-request-id"],
    op = req.headers["x-operation"];
  if (
    req.method !== "POST" ||
    req.headers.origin ||
    !key ||
    !/^[a-f0-9]{48}$/.test(id) ||
    !["check", "code", "stop"].includes(op) ||
    req.headers["x-proof"] !==
      sign(key, op + id + (op === "check" ? "" : challenge))
  ) {
    res.writeHead(403);
    return res.end();
  }
  challenge = nonce();
  if (op === "code") {
    local.code = sign(key, "login" + challenge).slice(0, 16);
    local.expires = Date.now() + 300000;
  }
  res.end(
    JSON.stringify({
      challenge,
      proof: sign(key, "dashboard" + id + challenge),
    }),
  );
  if (op === "stop") server.close();
}
