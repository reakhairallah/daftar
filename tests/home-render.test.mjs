import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { courses, homeReviews, seedUsers, seedInstructors, seedTerms } from "../src/data/mockData.js";

let server;
let Home;
let Layout;
let AppProvider;
let AppContext;
before(async () => {
  server = await createServer({
    root: path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
    configFile: false, plugins: [react()], logLevel: "error",
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  Home = (await server.ssrLoadModule("/src/home/Home.jsx")).default;
  Layout = (await server.ssrLoadModule("/src/components/Layout.jsx")).default;
  AppProvider = (await server.ssrLoadModule("/src/state/AppProvider.jsx")).default;
  AppContext = (await server.ssrLoadModule("/src/state/AppContext.js")).AppContext;
});
after(async () => { await server?.close(); });

function render(Component, overrides = {}, url = "/") {
  const value = {
    courses, reviews: homeReviews, users: seedUsers, instructors: seedInstructors,
    terms: seedTerms, currentUser: seedUsers[0], status: "ready", error: null,
    authStatus: "ready", reload() {}, ...overrides,
  };
  return renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [url] },
    createElement(AppContext.Provider, { value }, createElement(Component))));
}

test("Home renders supplied API data and ranks the current term by actual means", () => {
  const html = render(Home);
  assert.match(html, /38 reviews/);
  const positions = ["CSC443", "CSC375", "CSC310"].map((code) => html.indexOf(`href="/courses/${code}"`));
  assert.ok(positions[0] >= 0 && positions[0] < positions[1] && positions[1] < positions[2]);
});

test("shared review changes recalculate the displayed numbers", () => {
  const edited = homeReviews.map((review, index) => index === 0 ? { ...review, rating: 1 } : review);
  assert.match(render(Home, { reviews: edited }), /4\.1/);
  assert.match(render(Home, { reviews: homeReviews.slice(1) }), /37 reviews/);
});

test("real provider status controls loading and error rather than state URLs", () => {
  const loading = render(Home, { status: "loading" });
  const error = render(Home, { status: "error", error: "The API is unavailable" });
  assert.equal((loading.match(/role="status"/g) ?? []).length, 2);
  assert.equal((error.match(/role="alert"/g) ?? []).length, 2);
  assert.match(error, /The API is unavailable/);
  assert.match(error, /Try again/);
  assert.doesNotMatch(loading, /38 reviews/);
  assert.match(render(Home, {}, "/?state=empty"), /38 reviews/);
});

test("a real empty review response renders empty cards without invalid numbers", () => {
  const html = render(Home, { reviews: [] });
  assert.match(html, /No reviewed courses this term/);
  assert.doesNotMatch(html, /NaN|Infinity|href="\/courses\/CSC443"/);
});

test("the header displays the current API user or signed-out navigation", () => {
  assert.match(render(Layout), /signed in as Rea Khairallah/);
  const guest = render(Layout, { currentUser: null });
  assert.match(guest, /href="\/signin"/);
  assert.doesNotMatch(guest, /signed in as|href="\/me\/reviews"/);
});

test("the production provider starts loading with no sample reviews or seeded user", () => {
  const html = renderToStaticMarkup(createElement(MemoryRouter, null,
    createElement(AppProvider, null, createElement(Home))));
  assert.match(html, /Loading reviews/);
  assert.doesNotMatch(html, /38 reviews|4\.2/);
});
