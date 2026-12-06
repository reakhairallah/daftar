# Courses API and shared provider

## Assigned files

- `server/models/Course.js`: course schema with string course-code ids and an optional Course reference for the co-requisite.
- `server/routes/courses.js`: public list/search/sort endpoint. Nelly can add the detail `GET /:code` handler to the same router.
- `server/lib/courseList.js`: validated query parameters and the MongoDB aggregation pipeline.
- `server/tests/`: Course model and list-route checks.
- `src/state/AppProvider.jsx`, `src/state/AppContext.js`, and `src/state/apiData.js`: shared data, normalized API ids, session restoration, and reload.
- `src/home/Home.jsx`: Home on the provider's real status and review data.
- `src/courses/`: URL search parameters, cancellable API requests, real states, and course-result rendering.
- Shared component adjustments: `CourseCard.jsx` accepts a server summary; `DataState.jsx` displays the server error message; `SignInRedirect.jsx` waits while a stored session is restored.
- `tests/api-data.test.mjs`, `tests/api-client.test.mjs`, and updated Home/Courses render tests.

## Course-list contract

`GET /api/courses?q=web&department=Computer%20Science%20%26%20Mathematics&sort=rating`

All filters are optional. Search is case-insensitive and treats punctuation literally. Sort values are rating (descending), difficulty (ascending), hours (ascending), and count (descending). Unreviewed courses come last; course code resolves ties. Invalid query values return 400 with a message. No matches return 200 with an empty array.

The response is an array. Each course includes `_id`, `id`, `code`, title, department, credits, coRequisite, and `summary` containing count, rating, difficulty, hours, and again (percentage). MongoDB joins the reviews collection and computes these values on each request. It does not write summaries back to courses. Home still calculates its term-specific ranking from reviews.

## Provider contract for the team

The provider initially fetches `/api/courses`, `/api/instructors`, `/api/terms`, and `/api/reviews`. These endpoints must return arrays. MongoDB `_id` values become frontend `id` values; courses also retain `code`. Populated review references become their ids, and anonymous author names are excluded from the user-name lookup.

The existing context fields remain available: courses, instructors, terms, reviews, users, currentUser, setCurrentUser, setReviews, and setUsers. Added fields are status (loading/error/ready), error, reload(), fetchCourses(filters, options), revision, authStatus, authError, and signOut().

Authentication uses the existing `daftarToken` storage key and `daftar:signed-out` event from Shahd's API helper. Sign-in/register should save the token and call setCurrentUser with the returned user. The provider restores that user on reload. Auth forms remain Shahd's integration work.

After a successful review create/update/delete request, the owning page should update shared reviews or call reload(). setReviews is an in-memory state update, not an API write; Rea's forms still need their POST/PUT/DELETE calls. Compare's remaining mock-data import belongs to Shahd's Phase 2 work. Course-detail/instructor endpoint wiring and seed data belong to Nelly.

## Setup and verification

The root .env.local needs VITE_API_URL set to the backend origin, without a trailing /api. Restart Vite after changing it. The backend needs the team's Atlas configuration in server/.env. Without the backend or required resource routes, the UI intentionally shows a real error and retry, rather than using fixtures.

Run npm test --prefix server, npm run test:provider, npm run test:home, npm run test:courses, and npm run build.

Local verification passed 8 backend checks, 8 API/provider checks, 11 Home checks, 12 Courses checks, and the production build. Targeted lint passed for the changed frontend files. Browser checks against a temporary HTTP fixture API covered URL search and sort, real request loading/errors, no matches, the unreviewed course, retry, stored-user restoration, a 401 signing the user out, and provider reload after a failed resource request. Layouts fit at 390px, 768px, and 1280px; the skip link focused main content.

These checks do not verify Atlas query execution, JWT verification against the real backend, or the deployed site. Those remain final integration checks once the database, review/instructor/term endpoints, and deployment are ready. No mock API server is part of the production application.
