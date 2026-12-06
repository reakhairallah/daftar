import test from "node:test";
import assert from "node:assert/strict";
import { loadAppData, loadCourseList, normalizeReview, normalizeUser, restoreCurrentUser } from "../src/state/apiData.js";

const responses = {
  "/api/courses": [{ _id: "CSC443", title: "Web Programming", department: "Computing" }],
  "/api/instructors": [{ _id: "abdelnour", name: "Nagib Abdelnour" }],
  "/api/terms": [{ _id: "fall-2026", season: "Fall", year: 2026 }],
  "/api/reviews": [{ _id: "review1", authorId: { _id: "user1", fullName: "Student One" }, courseCode: "CSC443", instructorId: "abdelnour", termId: "fall-2026", rating: 5 }],
};

test("provider loading requests all four public resources and normalizes MongoDB ids", async () => {
  const calls = [];
  const controller = new AbortController();
  const data = await loadAppData(async (path, options) => {
    calls.push(path);
    assert.equal(options.signal, controller.signal);
    return responses[path];
  }, controller.signal);
  assert.deepEqual(calls, Object.keys(responses));
  assert.equal(data.courses[0].code, "CSC443");
  assert.equal(data.instructors[0].id, "abdelnour");
  assert.equal(data.terms[0].id, "fall-2026");
  assert.equal(data.reviews[0].id, "review1");
  assert.equal(data.reviews[0].authorId, "user1");
  assert.deepEqual(data.users, [{ id: "user1", fullName: "Student One" }]);
});

test("empty arrays remain empty and errors do not produce sample data", async () => {
  const empty = await loadAppData(async () => []);
  assert.ok(Object.values(empty).every((value) => value.length === 0));
  await assert.rejects(loadAppData(async () => { throw new Error("API unavailable"); }), /API unavailable/);
  await assert.rejects(loadAppData(async () => ({ message: "bad response" })), /invalid/);
});

test("course searches encode filters for the backend and preserve its ordering", async () => {
  let calledPath;
  const data = await loadCourseList(async (path) => {
    calledPath = path;
    return [{ _id: "CSC375" }, { _id: "CSC443" }];
  }, { query: " web & apps ", department: "Computer Science & Mathematics", sortBy: "count" });
  const url = new URL(calledPath, "http://api.test");
  assert.equal(url.searchParams.get("q"), "web & apps");
  assert.equal(url.searchParams.get("department"), "Computer Science & Mathematics");
  assert.equal(url.searchParams.get("sort"), "count");
  assert.deepEqual(data.map((course) => course.code), ["CSC375", "CSC443"]);
});

test("populated references become ids and anonymous author names are not exposed", () => {
  const review = normalizeReview({ _id: "r1", anonymous: true, authorId: { _id: "u1", fullName: "Private Name" }, courseCode: { _id: "CSC443" }, instructorId: { _id: "abdelnour" }, termId: { _id: "fall-2026" } });
  assert.equal(review.courseCode, "CSC443");
  assert.equal(review.authorId, "u1");
  assert.equal(review.authorName, undefined);
  assert.equal(review.instructorId, "abdelnour");
});

test("signed-in user restoration uses auth/me and strips password fields", async () => {
  let requested;
  const user = await restoreCurrentUser(async (path) => {
    requested = path;
    return { user: { _id: "u1", fullName: "Student One", passwordHash: "must not be retained" } };
  });
  assert.equal(requested, "/api/auth/me");
  assert.equal(user.id, "u1");
  assert.ok(!Object.hasOwn(user, "passwordHash"));
  assert.equal(normalizeUser(null), null);
  await assert.rejects(restoreCurrentUser(async () => null), /invalid signed-in user/);
});
