import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { relative, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import worker from "./index.mjs";

test("serve only the public gallery and preserve wallpaper parameters", async t => {
  const origin = "https://portfolio.forb.sh";
  const upstream = t.mock.method(globalThis, "fetch", () => new Response());
  const site = fileURLToPath(new URL("../site/", import.meta.url));
  const files = readdirSync(site, { recursive: true, withFileTypes: true });
  for (const file of files.filter(f => f.isFile())) {
    const path = "/" + relative(site, join(file.parentPath, file.name)).split(sep).join("/");
    assert.equal((await worker.fetch(new Request(origin + path))).status, 200);
  }
  const path = "/canyon-flow/index.html?preview&seed=42";
  await worker.fetch(new Request(origin + path, { headers: { Cookie: "example=1" } }));
  assert.deepEqual(upstream.mock.calls.at(-1).arguments, [
    "https://forbish.github.io" + path, { method: "GET", redirect: "manual" },
  ]);
  const count = upstream.mock.callCount();
  assert.equal(worker.fetch(new Request(origin + "/other-project/")).status, 404);
  assert.equal(worker.fetch(new Request(origin, { method: "POST" })).status, 405);
  assert.equal(worker.fetch(new Request("http://portfolio.forb.sh/")).status, 308);
  assert.equal(upstream.mock.callCount(), count);
});
