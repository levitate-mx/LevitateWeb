import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import test from "node:test";
import worker from "../worker/index.js";
import { publicVideoPaths } from "../worker/public-video.js";

const bytes = new TextEncoder().encode("0123456789");
const etag = '"clip"';
const url = "https://levitate.mx/assets/levitate-home-hero.mp4";
function withAssets(body = bytes) {
  return { ASSETS: { fetch(request) {
    const headers = { "content-type": "video/mp4", "content-length": String(bytes.length), etag };
    if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });
    // The production binding currently ignores Range.
    return new Response(request.method === "HEAD" ? null : body, { headers });
  } } };
}
const get = (headers = {}, env = withAssets(), method = "GET") =>
  worker.fetch(new Request(url, { method, headers }), env, {});

test("the video routes intercept only the six deployed video variants", async () => {
  const config = JSON.parse(await readFile(new URL("../wrangler.jsonc", import.meta.url), "utf8"));
  assert.deepEqual(new Set(config.assets.run_worker_first.filter(path => path.endsWith(".mp4"))), publicVideoPaths);
  assert.equal(publicVideoPaths.size, 6);
});

test("serves playable byte ranges and the matching portion of the asset", async () => {
  for (const [range, body, expected] of [
    ["bytes=0-1", "01", "0-1"], ["bytes=4-6", "456", "4-6"],
    ["bytes=7-", "789", "7-9"], ["bytes=-2", "89", "8-9"],
    ["bytes=5-500", "56789", "5-9"], ["bytes=0-", "0123456789", "0-9"],
  ]) {
    const response = await get({ range });
    assert.equal(response.status, 206);
    assert.equal(response.headers.get("accept-ranges"), "bytes");
    assert.equal(response.headers.get("content-type"), "video/mp4");
    assert.equal(response.headers.get("content-length"), String(body.length));
    assert.equal(response.headers.get("content-range"), "bytes " + expected + "/10");
    assert.equal(response.headers.get("etag"), etag);
    assert.equal(await response.text(), body);
  }
});

test("honors validators, unsatisfiable ranges, ordinary GET and HEAD", async () => {
  for (const range of ["bytes=10-", "bytes=-0", "bytes=6-4"]) {
    const response = await get({ range });
    assert.equal(response.status, 416);
    assert.equal(response.headers.get("content-range"), "bytes */10");
  }
  assert.equal((await get({ "if-range": etag, range: "bytes=0-1" })).status, 206);
  assert.equal((await get({ "if-none-match": etag, range: "bytes=0-1" })).status, 304);
  for (const headers of [{}, { "if-range": '"old"', range: "bytes=0-1" }, { range: "bytes=0-1,4-6" }]) {
    const response = await get(headers);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), "0123456789");
  }
  const head = await get({ range: "bytes=0-1" }, withAssets(), "HEAD");
  assert.equal(head.status, 200);
  assert.equal(head.headers.get("content-length"), "10");
  assert.equal(await head.text(), "");
});

test("a WebKit probe cancels the upstream stream after the requested bytes", async () => {
  let read = 0;
  const { promise: cancelled, resolve: onCancel } = Promise.withResolvers();
  const stream = new ReadableStream({
    pull(controller) { controller.enqueue(bytes.subarray(read, ++read)); },
    cancel() { onCancel(); },
  });
  const response = await get({ range: "bytes=0-1" }, withAssets(stream));
  assert.equal(await response.text(), "01");
  await cancelled;
  assert.ok(read < bytes.length);
});
