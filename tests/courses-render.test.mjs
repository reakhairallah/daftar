import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import { courses, homeReviews } from "../src/data/mockData.js";
import { getCourseResults } from "../src/courses/courseResults.js";

let server;
let Courses;
let CourseResults;
let AppContext;
before(async () => {
  server = await createServer({
    root: path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."),
    configFile: false, plugins: [react()], logLevel: "error",
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  Courses = (await server.ssrLoadModule("/src/courses/Courses.jsx")).default;
  CourseResults = (await server.ssrLoadModule("/src/courses/CourseResults.jsx")).default;
  AppContext = (await server.ssrLoadModule("/src/state/AppContext.js")).AppContext;
});
after(async () => { await server?.close(); });

function render(Component, props = {}, overrides = {}, url = "/courses") {
  const value = {
    courses, reviews: homeReviews, status: "ready", error: null, revision: 0,
    fetchCourses: async () => [], reload() {}, ...overrides,
  };
  return renderToStaticMarkup(createElement(MemoryRouter, { initialEntries: [url] },
    createElement(AppContext.Provider, { value }, createElement(Component, props))));
}
const results = (props = {}) => render(CourseResults, {
  state: "ready", courses: getCourseResults(courses, homeReviews), reviews: homeReviews, ...props,
});

test("populated results show the API's row order and summaries", () => {
  const html = results();
  const positions = ["CSC443", "CSC375", "CSC310", "CSC498"].map((code) => html.indexOf(`href="/courses/${code}"`));
  assert.ok(positions.every((position) => position >= 0));
  assert.deepEqual([...positions].sort((a, b) => a - b), positions);
  assert.match(html, /No reviews yet/);
  // No separate review array is needed to display a server-computed summary.
  assert.match(results({ reviews: [] }), /4\.2/);
});

test("loading reserves two course rows without showing stale results", () => {
  const html = results({ state: "loading" });
  assert.match(html, /aria-busy="true"/);
  assert.equal((html.match(/<li /g) ?? []).length, 2);
  assert.doesNotMatch(html, /href="\/courses\/CSC443"/);
});

test("request errors show the server message and a retry", () => {
  const html = results({ state: "error", errorMessage: "Course service unavailable" });
  assert.match(html, /role="alert"/);
  assert.match(html, /Course service unavailable/);
  assert.match(html, />Try again<\/button>/);
});

test("an existing unreviewed course offers its first review", () => {
  const html = results({ courses: getCourseResults(courses, homeReviews, { query: "CSC498" }) });
  assert.match(html, /Nobody has reviewed CSC498 yet/);
  assert.match(html, /href="\/reviews\/new\?course=CSC498"/);
});

test("no matches and an empty catalogue have distinct messages", () => {
  assert.match(results({ courses: [] }), /No courses match your filters/);
  assert.match(results({ courses: [] }), /Clear filters/);
  const empty = results({ courses: [], hasFilters: false });
  assert.match(empty, /No courses available yet/);
  assert.doesNotMatch(empty, /Clear filters|NaN|Infinity/);
});

test("Courses uses URL search values and waits for a real request", () => {
  const html = render(Courses, {}, {}, "/courses?q=algorithms&sort=count&state=empty");
  assert.match(html, /value="algorithms"/);
  assert.match(html, /value="count" selected/);
  assert.match(html, /Loading course results/);
  assert.doesNotMatch(html, /Nobody has reviewed CSC498 yet/);
});

test("a shared API failure is shown before trying filtered requests", () => {
  const html = render(Courses, {}, { status: "error", error: "Could not reach the server" });
  assert.match(html, /Could not reach the server/);
  assert.match(html, /Try again/);
});
