import { before, after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";

let vite;
let api;
let storage;
const previousWindow = globalThis.window;
before(async () => {
  vite = await createServer({
    root: path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
    configFile: false, plugins: [react()], logLevel: "error",
    define: { "import.meta.env.VITE_API_URL": JSON.stringify("http://api.test") },
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  api = await vite.ssrLoadModule("/src/lib/api.js");
});
beforeEach(() => {
  storage = new Map();
  globalThis.window = new EventTarget();
  window.localStorage = {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: (key) => storage.delete(key),
  };
  globalThis.localStorage = window.localStorage;
});
after(async () => {
  globalThis.window = previousWindow;
  delete globalThis.localStorage;
  await vite?.close();
});

test("API requests use the configured origin, saved token, and JSON body", async (t) => {
  api.saveToken("test-token");
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "http://api.test/api/reviews");
    assert.equal(options.headers.Authorization, "Bearer test-token");
    assert.equal(options.headers["Content-Type"], "application/json");
    assert.deepEqual(JSON.parse(options.body), { rating: 5 });
    return new Response(JSON.stringify({ id: "r1" }), { status: 201 });
  });
  assert.deepEqual(await api.apiFetch("/api/reviews", { method: "POST", body: { rating: 5 } }), { id: "r1" });
});

test("401 clears the stored token and emits the provider's signed-out event", async (t) => {
  api.saveToken("expired-test-token");
  let signedOut = 0;
  window.addEventListener("daftar:signed-out", () => signedOut++);
  t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({ message: "Token expired" }), { status: 401 }));
  await assert.rejects(api.apiFetch("/api/auth/me"), (error) => error.status === 401 && error.message === "Token expired");
  assert.equal(storage.has("daftarToken"), false);
  assert.equal(signedOut, 1);
});

test("server errors retain their message and network failures use plain language", async (t) => {
  const fetchMock = t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({ message: "Already reviewed" }), { status: 409 }));
  await assert.rejects(api.apiFetch("/api/reviews"), (error) => error.status === 409 && error.message === "Already reviewed");
  fetchMock.mock.mockImplementation(async () => { throw new Error("Network detail"); });
  await assert.rejects(api.apiFetch("/api/courses"), /Could not reach the server/);
});
