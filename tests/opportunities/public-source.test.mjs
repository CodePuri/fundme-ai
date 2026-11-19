import assert from "node:assert/strict";
import test from "node:test";
import { ingestWebsite } from "../../lib/ingestion/website.ts";

test("assessment ingestion rejects local and credential-bearing destinations before connecting", async () => {
  const result = await ingestWebsite("http://127.0.0.1:1/");
  assert.equal(result.error, "Only public website addresses are allowed.");
  const credentials = await ingestWebsite("https://user:pass@example.org/");
  assert.equal(credentials.error, "Only public website addresses are allowed.");
});

test("source resolution rejects DNS answers that mix public and private addresses", async () => {
  const { resolvePublicAddress } = await import("../../lib/ingestion/public-source.ts");
  await assert.rejects(resolvePublicAddress("source.example.org", async () => [
    { address: "8.8.8.8", family: 4 }, { address: "::ffff:10.0.0.1", family: 6 },
  ]), /Only public website/);
});

test("validated addresses are pinned and private redirects never open a second connection", async () => {
  const { fetchPublicSource } = await import("../../lib/ingestion/public-source.ts");
  const opened = [];
  await assert.rejects(fetchPublicSource("https://source.example.org/", {}, {
    resolve: async () => [{ address: "8.8.8.8", family: 4 }],
    read: async (url, target) => {
      opened.push({ url: url.href, address: target.address });
      return { location: "https://127.0.0.1/private" };
    },
  }), /Only public website/);
  assert.deepEqual(opened, [{ url: "https://source.example.org/", address: "8.8.8.8" }]);
});

test("source fetch stops after a bounded number of redirects", async () => {
  const { fetchPublicSource } = await import("../../lib/ingestion/public-source.ts");
  let opened = 0;
  await assert.rejects(fetchPublicSource("https://source.example.org/", {}, {
    resolve: async () => [{ address: "8.8.8.8", family: 4 }],
    read: async () => ({ location: `/redirect-${++opened}` }),
  }), /too many times/);
  assert.equal(opened, 4);
});

test("source response rejects compressed and oversized chunked bodies", async () => {
  const { Readable } = await import("node:stream");
  const { readPublicSourceBody } = await import("../../lib/ingestion/public-source.ts");
  for (const [headers, chunks] of [
    [{ "content-encoding": "gzip" }, [Buffer.alloc(5)]],
    [{}, [Buffer.alloc(800_000), Buffer.alloc(200_001)]],
  ]) {
    const response = Readable.from(chunks);
    response.headers = headers;
    await assert.rejects(readPublicSourceBody(response), /exceeded the supported limits/);
    assert.equal(response.destroyed, true);
  }
});
