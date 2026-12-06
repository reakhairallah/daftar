const { before, after, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const express = require('express');
const Course = require('../models/Course');
const courseRoutes = require('../routes/courses');
const errorHandler = require('../middleware/errorHandler');

let server;
let baseUrl;
let calls;
let result;
let databaseError;
const realAggregate = Course.aggregate;

before(async () => {
  // Replace only the database boundary; exercise the real Express route and errors.
  Course.aggregate = async (pipeline) => {
    calls.push(pipeline);
    if (databaseError) throw databaseError;
    return result;
  };
  const app = express();
  app.use('/api/courses', courseRoutes);
  app.use(errorHandler);
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  baseUrl = `http://127.0.0.1:${server.address().port}/api/courses`;
});

beforeEach(() => {
  calls = [];
  databaseError = null;
  result = [{ _id: 'CSC443', code: 'CSC443', title: 'Web Programming' }];
});

after(async () => {
  Course.aggregate = realAggregate;
  if (server) {
    server.closeAllConnections();
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
});

test('the public course list returns database results as a JSON array', async () => {
  const response = await fetch(baseUrl);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), result);
  assert.deepEqual(calls[0][0], { $match: {} });
  assert.equal(calls[0].find((stage) => stage.$lookup).$lookup.foreignField, 'courseCode');
});

test('search is literal and case-insensitive and combines with department', async () => {
  const query = new URLSearchParams({ q: ' csc.443+ ', department: 'Computer Science & Mathematics' });
  const response = await fetch(`${baseUrl}?${query}`);
  assert.equal(response.status, 200);
  const filter = calls[0][0].$match;
  assert.equal(filter.department, 'Computer Science & Mathematics');
  for (const field of ['_id', 'title']) {
    const condition = filter.$or.find((entry) => entry[field])[field];
    const pattern = new RegExp(condition.$regex, condition.$options);
    assert.ok(pattern.test('CSC.443+'));
    assert.ok(!pattern.test('CSC044333'));
  }
});

test('sort choices request the matching database measure and put unreviewed courses last', async () => {
  const expectations = {
    rating: { hasReviews: -1, 'summary.rating': -1, _id: 1 },
    difficulty: { hasReviews: -1, 'summary.difficulty': 1, _id: 1 },
    hours: { hasReviews: -1, 'summary.hours': 1, _id: 1 },
    count: { hasReviews: -1, 'summary.count': -1, _id: 1 },
  };
  for (const [sort, expected] of Object.entries(expectations)) {
    const response = await fetch(`${baseUrl}?sort=${sort}`);
    assert.equal(response.status, 200);
    assert.deepEqual(calls.at(-1).find((stage) => stage.$sort).$sort, expected);
  }
});

test('invalid or repeated query values return 400 before reaching the database', async (t) => {
  t.mock.method(console, 'error', () => {});
  for (const suffix of [
    '?sort=unknown',
    '?q=one&q=two',
    '?department=one&department=two',
    `?q=${'x'.repeat(101)}`,
    '?sort=__proto__',
  ]) {
    const response = await fetch(`${baseUrl}${suffix}`);
    assert.equal(response.status, 400);
    const body = await response.json();
    assert.deepEqual(Object.keys(body), ['message']);
    assert.equal(typeof body.message, 'string');
  }
  assert.equal(calls.length, 0);
});

test('no matching courses return 200 with an empty array', async () => {
  result = [];
  const response = await fetch(`${baseUrl}?q=unknown`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), []);
});

test('database failures reach the central handler without exposing internal errors', async (t) => {
  t.mock.method(console, 'error', () => {});
  databaseError = new Error('Private database failure detail');
  const response = await fetch(baseUrl);
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { message: 'Internal server error' });
});
