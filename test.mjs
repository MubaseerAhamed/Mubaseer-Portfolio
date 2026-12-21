import test from "node:test";
import assert from "node:assert/strict";
import { handler, thumbnail } from "./manage/admin.js";
import sharp from "sharp";
test("local authentication, authorization, conflicts and session revocation", async (t) => {
  const origin = "http://127.0.0.1:4173",
    local = { origin, secret: "fixture", token: () => "mock", code: "test" };
  const endpoint = handler(local);
  let id = 1,
    cookie,
    csrf,
    writes = 0;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    if (options.method === "POST") {
      writes++;
      assert.equal(
        JSON.parse(options.body).variables.input.expectedHeadOid,
        "abc",
      );
      return Response.json({
        data: { createCommitOnBranch: { commit: { oid: "def" } } },
      });
    }
    return Response.json(
      url.endsWith("/user")
        ? { id }
        : url.includes("git/ref")
          ? { object: { sha: "abc" } }
          : { content: "W10=" },
    );
  });
  async function run(action, method = "GET", body) {
    const res = {
      setHeader(k, v) {
        if (k === "Set-Cookie" && v.includes("1800")) cookie = v.split(";")[0];
      },
      end(text) {
        this.text = text;
      },
    };
    await endpoint(
      {
        url: "/admin?action=" + action,
        method,
        body,
        headers: {
          host: "127.0.0.1:4173",
          cookie,
          origin,
          "x-csrf": csrf,
          "content-type": "application/json",
        },
      },
      res,
    );
    return res;
  }
  for (const action of [
    "editor",
    "data",
    "publish",
    "delete",
    "upload",
    "create",
    "edit",
  ])
    assert.equal(
      (await run(action, action === "editor" ? "GET" : "POST")).statusCode,
      401,
    );
  assert.equal((await run("login", "POST", { code: "test" })).statusCode, 403);
  assert.equal((await run("login", "POST", { code: "test" })).statusCode, 401);
  local.code = "next";
  id = 194363063;
  assert.equal((await run("login", "POST", { code: "next" })).statusCode, 303);
  id = 1;
  assert.equal((await run("publish", "POST")).statusCode, 403);
  id = 194363063;
  assert.equal((await run("publish", "POST")).statusCode, 403);
  csrf = JSON.parse((await run("data")).text).csrf;
  assert.equal((await run("publish", "POST", { sha: "old" })).statusCode, 409);
  assert.equal(
    (await run("publish", "POST", { sha: "abc", projects: [{}] })).statusCode,
    400,
  );
  assert.equal(writes, 0);
  assert.equal(
    (await run("publish", "POST", { sha: "abc", projects: [] })).statusCode,
    200,
  );
  assert.equal(writes, 1);
  assert.equal((await run("logout", "POST")).statusCode, 200);
  assert.equal((await run("data")).statusCode, 401);
});
test("raster validation and conversion", async () => {
  await assert.rejects(thumbnail(Buffer.from("<svg/>").toString("base64")));
  const data = await sharp({
    create: { width: 10, height: 10, channels: 3, background: "blue" },
  })
    .png()
    .toBuffer();
  assert.match(
    (await thumbnail(data.toString("base64"))).path,
    /^images\/[a-f0-9]{64}\.webp$/,
  );
});
