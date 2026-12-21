import "./build.mjs";
import { handler } from "./api/admin.js";
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { extname } from "node:path";
const origin = "http://127.0.0.1:4173";
const code = randomBytes(24).toString("hex");
const admin = handler({
  origin,
  code,
  secret: randomBytes(32),
  token: () =>
    execFileSync("gh", ["auth", "token", "--hostname", "github.com"], {
      encoding: "utf8",
    }).trim(),
});
createServer(async (req, res) => {
  if (req.headers.host !== "127.0.0.1:4173") {
    res.writeHead(403);
    return res.end();
  }
  const path = new URL(req.url, origin).pathname;
  if (path === "/admin" || path === "/api/admin") {
    try {
      let chunks = [],
        size = 0;
      for await (const chunk of req) {
        if ((size += chunk.length) > 4000000) throw Error();
        chunks.push(chunk);
      }
      const raw = Buffer.concat(chunks).toString();
      if (raw)
        req.body =
          req.headers["content-type"] === "application/x-www-form-urlencoded"
            ? Object.fromEntries(new URLSearchParams(raw))
            : JSON.parse(raw);
      return admin(req, res);
    } catch {
      res.writeHead(400);
      return res.end();
    }
  }
  const file = "dist" + (path === "/" ? "/index.html" : path);
  const mime = {
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript",
    ".mjs": "text/javascript",
    ".json": "application/json",
    ".css": "text/css",
    ".woff2": "font/woff2",
    ".webp": "image/webp",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".txt": "text/plain",
    ".xml": "application/xml",
  }[extname(file)];
  if (!mime || !existsSync(file) || path.includes("..")) {
    res.writeHead(404, { "Content-Type": "text/html" });
    return res.end(readFileSync("dist/404.html"));
  }
  res.setHeader("Content-Type", mime);
  res.end(readFileSync(file));
}).listen(4173, "127.0.0.1", () =>
  console.log(origin, "Owner sign-in at /admin with one-time code", code),
);
