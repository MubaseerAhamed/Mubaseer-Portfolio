import { OAuthApp } from "@octokit/oauth-app";
import { EncryptJWT, jwtDecrypt } from "jose";
import { randomBytes, createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { validate } from "../projects.mjs";
const repo = "MubaseerAhamed/Mubaseer-Portfolio",
  origin = "https://mubaseer-portfolio.vercel.app";
const random = () => randomBytes(32).toString("hex");
const hash = (data) => createHash("sha256").update(data).digest();
const owner = 194363063;
const limits = new Map();
function limit(key) {
  const now = Date.now();
  for (const [k, v] of limits) if (v.end < now) limits.delete(k);
  const v = limits.get(key) || { end: now + 60000, n: 0 };
  limits.set(key, v);
  return ++v.n > 60;
}
const page = (body) =>
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Portfolio administration</title><link rel="stylesheet" href="/style.css"><main class="wrap">' +
  body +
  "</main></html>";
const fail = (code, message) => {
  throw Object.assign(Error(message), { codeNumber: code });
};
export async function thumbnail(data) {
  if (typeof data !== "string" || data.length > 3000000)
    fail(400, "Maximum image size is 2 MB.");
  try {
    const buffer = Buffer.from(data, "base64");
    if (buffer.length > 2097152) throw Error();
    const img = sharp(buffer, {
      limitInputPixels: 16000000,
      failOn: "warning",
    });
    const meta = await img.metadata();
    if (!["jpeg", "webp", "png"].includes(meta.format) || meta.pages > 1)
      throw Error();
    const webp = await img
      .rotate()
      .resize(1280, 800, { fit: "contain", background: "white" })
      .webp()
      .toBuffer();
    return {
      path: "images/" + hash(webp).toString("hex") + ".webp",
      contents: webp.toString("base64"),
    };
  } catch {
    fail(
      400,
      "Use a valid still PNG, JPEG or WebP up to 2 MB and 16 megapixels.",
    );
  }
}
async function github(token, path, body) {
  const r = await fetch("https://api.github.com/" + path, {
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
      "User-Agent": "Mubaseer-Portfolio",
    },
    method: body ? "POST" : "GET",
    body: JSON.stringify(body),
  });
  if (!r.ok)
    fail(
      r.status === 401 ? 401 : 502,
      "GitHub request failed. Check permissions and try again.",
    );
  return r.json();
}
const root = "repos/" + repo + "/";
async function snapshot(token) {
  const { object } = await github(token, root + "git/ref/heads/main");
  const file = await github(
    token,
    root + "contents/data/projects.json?ref=" + object.sha,
  );
  return {
    sha: object.sha,
    projects: validate(
      JSON.parse(Buffer.from(file.content, "base64").toString()),
    ),
  };
}
export async function publish(token, input) {
  const current = await snapshot(token);
  if (input.sha !== current.sha)
    fail(409, "Main changed. Reload and reconcile your draft.");
  const projects = validate(input.projects);
  if (JSON.stringify(input).length > 3900000) fail(400, "Draft too large.");
  const additions = [];
  for (const p of projects) {
    if (input.uploads?.[p.slug] && Object.hasOwn(input.uploads, p.slug)) {
      const upload = await thumbnail(input.uploads[p.slug]);
      if (!additions.some((a) => a.path === upload.path))
        additions.push(upload);
      p.image = upload.path;
    } else if (
      p.image &&
      !current.projects.some((old) => old.image === p.image)
    )
      fail(400, "Upload the new thumbnail.");
  }
  validate(projects);
  const bytes = Buffer.from(JSON.stringify(projects, null, 2) + "\n");
  if (bytes.length > 800000) fail(400, "Project list too large.");
  additions.push({
    path: "data/projects.json",
    contents: bytes.toString("base64"),
  });
  async function commit(branchName) {
    return github(token, "graphql", {
      query:
        "mutation($input:CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){commit{oid}}}",
      variables: {
        input: {
          branch: { repositoryNameWithOwner: repo, branchName },
          expectedHeadOid: current.sha,
          message: { headline: "Update portfolio projects" },
          fileChanges: { additions },
        },
      },
    });
  }
  const result = await commit("main");
  if (result.data?.createCommitOnBranch)
    return { message: "Committed to main. Deployment pending verification." };
  if (!/protect|ruleset|pull request/i.test(result.errors?.[0]?.message || ""))
    fail(409, "Commit refused. Check permissions and refresh before retrying.");
  const branch = "projects/" + random().slice(0, 12);
  await github(token, root + "git/refs", {
    ref: "refs/heads/" + branch,
    sha: current.sha,
  });
  if (!(await commit(branch)).data?.createCommitOnBranch)
    fail(409, "Could not create review commit.");
  const pr = await github(token, root + "pulls", {
    head: branch,
    base: "main",
    title: "Update portfolio projects",
  });
  return { message: "Review pending at " + pr.html_url };
}
export function handler(local) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "same-origin");
    const send = (status, body, html = false) => {
      res.statusCode = status;
      res.setHeader(
        "Content-Type",
        html ? "text/html; charset=utf-8" : "application/json",
      );
      res.end(html ? page(body) : JSON.stringify(body));
    };
    const redirect = (url) => {
      res.statusCode = 303;
      res.setHeader("Location", url);
      res.end();
    };
    try {
      const base = local?.origin || origin;
      if (req.headers.host !== new URL(base).host)
        return send(401, { message: "Unauthorized host" });
      const url = new URL(req.url, base),
        params = url.searchParams,
        action = params.get("action");
      const {
        PORTFOLIO_CLIENT_ID: clientId,
        PORTFOLIO_CLIENT_SECRET: clientSecret,
        SESSION_SECRET,
        PROJECT_TOKEN,
      } = process.env;
      if (
        !local &&
        (!clientId ||
          !clientSecret ||
          !PROJECT_TOKEN ||
          !(SESSION_SECRET?.length >= 32) ||
          process.env.VERCEL_ENV !== "production")
      )
        return send(
          401,
          '<h1>Owner access disabled</h1><a href="/">Return home</a>',
          true,
        );
      if (limit(req.headers["x-real-ip"] || "localhost"))
        return send(429, { message: "Try again in one minute." });
      const key = hash(local?.secret || SESSION_SECRET);
      const name = local ? "localPortfolio" : "__Host-portfolio";
      const cookie = (value) =>
        res.setHeader(
          "Set-Cookie",
          name +
            "=" +
            value +
            "; HttpOnly; Path=/; SameSite=Lax; Max-Age=" +
            (value ? 1800 : 0) +
            (local ? "" : "; Secure"),
        );
      const seal = async (payload, time = "30m") =>
        cookie(
          await new EncryptJWT(payload)
            .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
            .setExpirationTime(time)
            .encrypt(key),
        );
      let session;
      try {
        session = (
          await jwtDecrypt(
            req.headers.cookie
              .split("; ")
              .find((s) => s.startsWith(name + "="))
              .slice(name.length + 1),
            key,
          )
        ).payload;
      } catch {}
      const redirectUrl = base + "/admin?action=callback";
      const app = local
        ? null
        : new OAuthApp({
            clientId,
            clientSecret,
            redirectUrl,
            allowSignup: false,
          });
      if (req.method === "GET" && action === "login" && app) {
        const state = random();
        await seal({ state }, "5m");
        return redirect(
          app.getWebFlowAuthorizationUrl({ state, scopes: [] }).url,
        );
      }
      if (req.method === "GET" && action === "callback" && app) {
        if (
          !session?.state ||
          params.get("state") !== session.state ||
          !params.get("code")
        )
          return send(403, { message: "Invalid sign-in state" });
        cookie("");
        const { authentication } = await app.createToken({
          code: params.get("code"),
          redirectUrl,
        });
        if ((await github(authentication.token, "user")).id !== owner) {
          await app.deleteToken({ token: authentication.token });
          return send(403, { message: "Owner only" });
        }
        await seal({ token: authentication.token, csrf: random() });
        return redirect("/admin");
      }
      if (
        local &&
        req.method === "POST" &&
        action === "login" &&
        req.headers.origin === base &&
        req.body?.code === local.code &&
        local.code
      ) {
        local.code = null;
        local.id = random();
        await seal({ id: local.id, csrf: random() });
        return redirect("/admin");
      }
      if (!session?.csrf || (local ? session.id !== local.id : !session.token))
        return send(
          401,
          "<h1>Owner sign-in</h1>" +
            (local
              ? '<form method="post" action="/admin?action=login"><label>One-time terminal code<input name="code" required></label><button>Sign in</button></form>'
              : '<a class="btn" href="/admin?action=login">Sign in with GitHub</a>'),
          true,
        );
      const token = local ? await local.token() : PROJECT_TOKEN;
      if ((await github(local ? token : session.token, "user")).id !== owner)
        return send(403, { message: "Owner only" });
      if (req.method === "POST") {
        if (
          req.headers.origin !== base ||
          req.headers["x-csrf"] !== session.csrf ||
          !req.headers["content-type"]?.startsWith("application/json")
        )
          return send(403, { message: "Invalid request" });
        if (action === "logout") {
          cookie("");
          if (local) local.id = null;
          else await app.deleteToken({ token: session.token });
          return send(200, {});
        }
        if (action === "publish")
          return send(200, await publish(token, req.body));
      }
      if (req.method !== "GET")
        return send(405, { message: "Method not allowed" });
      if (action === "data")
        return send(200, { ...(await snapshot(token)), csrf: session.csrf });
      if (action === "editor") {
        res.setHeader("Content-Type", "text/javascript");
        return res.end(readFileSync("manage/editor.js"));
      }
      return send(200, readFileSync("manage/index.html", "utf8"), true);
    } catch (error) {
      return send(error.codeNumber || 400, {
        message: error.codeNumber
          ? error.message
          : "Unable to complete request. Check project fields or sign in again.",
      });
    }
  };
}
export default handler();
