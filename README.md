# Daftar — Course & Instructor Reviews

Daftar collects what a course was actually like — with a named instructor, in a named term — and turns it into numbers students can use in registration week. One review per user, per course, per instructor, per term.

**Live:** https://daftar-reviews.vercel.app

---

## Team

**Team Daftar** · CSC443 Web Programming, Fall 2026, Section 31 · Topic 05 · Brief reference `CSC443-F26 · T05 · rev A`

| Member | Student ID |
|---|---|
| Cloey El Cham | 202408147 |
| Nelly Torbey | 202304643 |
| Rea Khairallah | 202404400 |
| Shahd Mughrabi | 202301406 |

---

## Who owns what

Files are listed by the member who committed them. A folder means every file inside it.

| Member | Surfaces (design file → route) | Files |
|---|---|---|
| Cloey | Home (`01-home.html` → `/`)<br>Courses (`02-courses.html` → `/courses`) | `src/home/`, `src/courses/`, `src/state/`, `tests/`<br>`src/components/`: `CourseCard.jsx`, `DataState.jsx`, `RatingSummary.jsx`<br>`src/data/mockData.js`, `src/lib/reviewSummaries.js`, `src/assets/fonts.css` |
| Nelly | Course detail (`03-course.html` → `/courses/:courseId`)<br>Instructor (`04-instructor.html` → `/instructors/:instructorId`) | `src/pages/`: `CourseDetail.jsx`, `Instructor.jsx`<br>`src/components/ReviewList.jsx`, `src/utils/`, `src/data/sampleData.js` |
| Rea | Write a review (`05-write.html` → `/reviews/new`, `/reviews/:reviewId/edit`)<br>My reviews (`06-myreviews.html` → `/me/reviews`) | `src/pages/`: `WriteReview.jsx`, `MyReviews.jsx`, `NotFound.jsx`<br>`src/components/write-review/`, `src/components/my-reviews/`<br>`src/components/`: `StarRating.jsx`, `DifficultyMeter.jsx`, `Badge.jsx`, `SignInRedirect.jsx`<br>`src/lib/`: `validateReview.js`, `findExistingReview.js`, `useUnsavedChangesWarning.js`, `reviewLabels.js`<br>`src/main.jsx`, `vercel.json` |
| Shahd | Compare (`07-compare.html` → `/compare`)<br>Sign in and register (`08-auth.html` → `/signin`, `/register`) | `src/pages/ComparePage.jsx`, `src/pages/auth/`<br>`src/components/comparecomponents/`, `src/components/authcomponents/` |

**Shared:** `src/App.jsx` (everyone added their own routes), `src/components/Layout.jsx` and `src/index.css` (Cloey and Rea).

### Phase 2 (back end and API integration)

Each member built the API routes that feed their own pages, then connected those pages to them.

| Member | Back end (`server/`) | Front end |
|---|---|---|
| Cloey | `models/Course.js`, `routes/courses.js` (`GET /api/courses`), `lib/courseList.js`, `tests/` | `src/state/AppProvider.jsx`, `src/state/apiData.js`, `src/courses/useCourseSearch.js`, Home and Courses on the API, `tests/api-client.test.mjs`, `tests/api-data.test.mjs`, `.env.example` |
| Nelly | `models/Instructor.js`, `models/Term.js`, `routes/instructors.js`, `routes/terms.js`, `routes/courses.js` (`GET /api/courses/:code`), `seed.js`; Atlas database and Render deployment | `src/pages/CourseDetail.jsx`, `src/pages/Instructor.jsx`, `src/components/ReviewList.jsx` on the API |
| Rea | `models/Review.js`, `routes/reviews.js` (all `/api/reviews` and `/api/me/reviews` routes: house rule, 403 ownership checks) | `src/pages/WriteReview.jsx`, `src/pages/MyReviews.jsx`, `src/components/my-reviews/ReviewCard.jsx` on the API; Vercel configuration; `README.md` |
| Shahd | `index.js`, `db.js`, `middleware/` (`logger.js`, `errorHandler.js`, `requireAuth.js`), `models/User.js`, `routes/auth.js`, `package.json`, `.env.example`, root `.gitignore` | `src/lib/api.js` (`apiFetch`, token storage, sign-out on 401), sign-in and register forms (`src/components/authcomponents/`, `src/pages/auth/AuthPage.jsx`), `src/pages/ComparePage.jsx` on the API |

---

## Tech stack

- **React 19** with **Vite**
- **Tailwind CSS v3.4**
- **React Router v7**
- **ESLint**
- **Back end:** Node.js, **Express 5**, **MongoDB Atlas** with **Mongoose**, **bcrypt** (password hashing), **jsonwebtoken** (JWT sign-in)

In Phase 1 all data lived in React state. In Phase 2 every page reads from and writes to the API, so data survives a reload.

---

## Getting started

Requires Node.js 20.19+ or 22.12+ (Vite's supported runtime ranges).

```bash
git clone https://github.com/reakhairallah/daftar.git
cd daftar
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`).

Other scripts:

```bash
npm run build          # production build into dist/
npm run lint           # ESLint
npm run test:home      # Home tests
npm run test:courses   # Courses tests
```

---

## Deployment

The site is deployed on Vercel at https://daftar-reviews.vercel.app from the `main` branch; every merge into `main` redeploys it. `vercel.json` rewrites every path to `index.html`, so routes like `/me/reviews` also work when opened directly or refreshed.

The API is deployed on Render (free web service, root directory `server`, start command `npm start`) at https://daftar-api-cmlz.onrender.com. The database is a MongoDB Atlas free cluster. Vercel's `VITE_API_URL` points at the Render URL, and Render's `CLIENT_ORIGIN` allows the Vercel site through CORS. Render's free plan sleeps after 15 minutes idle, so the first request can take about a minute.

---

## Tailwind setup

**The catch:** Daftar uses its own colours and fonts (`text-ink`, `border-line`, `bg-brand-500`, `font-display`…). Those are not built into Tailwind. Without the config below they silently do nothing.

### How it was installed

```bash
npm install -D tailwindcss@3 postcss autoprefixer
npx tailwindcss init -p
```

### `tailwind.config.js`

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#19151a',      // main text
        muted: '#6b6168',    // secondary text
        line: '#e5deda',     // borders
        paper: '#faf8f5',    // page background
        surface: '#ffffff',  // cards, inputs
        brand: {
          50: '#fbf2f3',
          100: '#f6e2e5',
          300: '#da9aa4',
          400: '#c46c7b',
          500: '#a84a5b',
          600: '#8c3547',
          700: '#72293a',
          800: '#5a2130',
        },
        accent: {
          50: '#fdf8e9',
          400: '#d4a72c',
          500: '#b4891b',
          800: '#554011',
          900: '#33270a',
        },
      },
      fontFamily: {
        display: ['Newsreader', 'Georgia', 'ui-serif', 'serif'],
        body: ['"Libre Franklin"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
```

### `src/index.css`

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

### Fonts

The supplied Newsreader and Libre Franklin font faces are embedded in `src/assets/fonts.css`, imported by `src/index.css`. They load locally and do not depend on Google Fonts or an internet connection.

---

## Project structure

```
src/
  home/           Home surface
  courses/        Courses surface, result states, search and sorting
  pages/          Course detail, Instructor, Write a review, My reviews, Compare, Auth, NotFound
  components/     shared components (Layout, DataState, RatingSummary, StarRating…) plus one folder per surface
  data/           Phase 1 data, now only used by server/seed.js
  state/          shared data provider, loads everything from the API
  lib/            plain JS helpers: review calculations, validation, the one-review rule
  utils/          rating calculations used by the Instructor page
  assets/         supplied fonts
  App.jsx         routes
  main.jsx        entry point and router setup
server/
  index.js        Express app: JSON parsing, CORS, logging, routers, 404, error handler
  db.js           MongoDB connection
  middleware/     logger, requireAuth (JWT), central error handler
  models/         User, Course, Instructor, Term, Review
  routes/         auth, courses, instructors, terms, reviews
  seed.js         loads the Phase 1 data into Atlas
```

---

## Data model

We store four entities, plus the terms a review can belong to. Every average, count and percentage is computed from the reviews that currently exist; nothing is cached.

| Entity | Fields |
|---|---|
| User | `id`, `fullName`, `email`, `major` |
| Course | `code`, `title`, `department`, `credits`, `coRequisite` |
| Instructor | `id`, `name`, `department` |
| Term | `id`, `season`, `year` |
| Review | `id`, `authorId`, `courseCode`, `instructorId`, `termId`, `rating` (1–5), `difficulty` (1–5), `hoursPerWeek`, `wouldTakeAgain`, `body`, `anonymous`, `createdAt`, `updatedAt` |

A review links to its author, course, instructor and term by id. The house rule is one review per `authorId` + `courseCode` + `instructorId` + `termId`. See [Database schema](#database-schema) for how this is stored in MongoDB.

---

## Phase 2: courses and shared data

The `cloey/phase2-courses` work adds `server/models/Course.js`, the list handler in `server/routes/courses.js`, and `server/lib/courseList.js`. The public `GET /api/courses` endpoint accepts `q`, `department`, and `sort` (`rating`, `difficulty`, `hours`, or `count`). It returns an array of courses with calculated summaries, not stored rating columns.

`src/state/AppProvider.jsx` loads courses, instructors, terms, and reviews through the shared API helper. Home and Courses use actual loading/error/empty responses. Courses search is in the URL and requests filtered results from the backend. The provider restores a stored session through `/api/auth/me` and listens for the helper's signed-out event on a 401 response.

Copy the root `.env.example` to local `.env.local` and set `VITE_API_URL` to the API origin without `/api`. The server uses `server/.env.example` as its configuration template; Atlas configuration and the team's other resource endpoints are required for a complete local run. Do not commit local environment files.

Checks: `npm test --prefix server`, `npm run test:provider`, `npm run test:home`, `npm run test:courses`, and `npm run build`. See [Courses API and provider handoff](docs/courses.md) for file ownership and integration details. Local tests and browser checks used controlled test responses; live Atlas execution and deployed-site verification remain pending until the shared database and endpoints are ready.

---

## API

**Base URL:** `https://daftar-api-cmlz.onrender.com` (locally `http://localhost:5000`, set by `PORT`).

**Token:** sign in or register to get a `token`, then send it on protected routes as `Authorization: Bearer <token>`. Tokens expire after `JWT_EXPIRES_IN` (1 day).

**Errors:** every error is JSON with one field, `{ "message": "..." }`, so the front end can show it as it is.

| Code | Meaning in this API |
|---|---|
| 200 | Read, update or delete succeeded |
| 201 | Created (register, new review) |
| 400 | Input failed validation, or a bad query parameter |
| 401 | No token, invalid token or expired token ("who are you?") |
| 403 | Signed in, but the review is not yours ("not yours") |
| 404 | Record or route does not exist |
| 409 | Duplicate: email already registered, or a second review for the same course + instructor + term |
| 500 | Unexpected server error (no stack trace is sent) |

### Auth

| Method | Path | Token | Request body | Response | Codes |
|---|---|---|---|---|---|
| POST | `/api/auth/register` | no | `fullName`, `email` (must end with `@lau.edu`), `password` (8+ characters), `major` (optional) | `{ token, user }` | 201, 400, 409 |
| POST | `/api/auth/login` | no | `email`, `password` | `{ token, user }` | 200, 400, 401 |
| GET | `/api/auth/me` | yes | — | `{ user }` | 200, 401, 404 |

`user` is `{ id, fullName, email, major }`, plus MongoDB's `_id`, which has the same value as `id`. The password hash is never sent.

### Courses, instructors, terms

| Method | Path | Token | Request | Response | Codes |
|---|---|---|---|---|---|
| GET | `/api/courses` | no | query: `q` (search code or title), `department`, `sort` = `rating` \| `difficulty` \| `hours` \| `count` | array of courses, each with `summary { count, rating, difficulty, hours, again }` computed from reviews | 200, 400 |
| GET | `/api/courses/:code` | no | — | `{ course, reviews }` | 200, 404 |
| GET | `/api/instructors` | no | — | array of instructors, by name | 200 |
| GET | `/api/instructors/:id` | no | — | `{ instructor, reviews }` | 200, 404 |
| GET | `/api/terms` | no | — | array of terms, newest first | 200 |

In `/api/courses/:code` and `/api/instructors/:id`, each review's `authorId` is populated as `{ id, fullName }`, or `null` when the review is anonymous.

### Reviews

| Method | Path | Token | Request body | Response | Codes |
|---|---|---|---|---|---|
| GET | `/api/reviews` | no | — | array of all reviews | 200 |
| GET | `/api/reviews/:id` | no | — | one review | 200, 404 |
| GET | `/api/me/reviews` | yes | — | the signed-in user's reviews, newest first | 200, 401 |
| POST | `/api/reviews` | yes | `courseCode`, `instructorId`, `termId`, `rating` (1–5), `difficulty` (1–5), `hoursPerWeek` (whole number, 0–30), `wouldTakeAgain` (true/false), `body` (40+ characters), `anonymous` (optional, default false) | the new review | 201, 400, 401, 409 |
| PUT | `/api/reviews/:id` | yes, author only | any of the POST fields | the updated review | 200, 400, 401, 403, 404, 409 |
| DELETE | `/api/reviews/:id` | yes, author only | — | `{ message: "Review deleted" }` | 200, 401, 403, 404 |

A review is `{ id, authorId, courseCode, instructorId, termId, rating, difficulty, hoursPerWeek, wouldTakeAgain, body, anonymous, createdAt, updatedAt }`. `updatedAt` is `null` until the review is edited.

**Rules the server enforces:**
- The author is always the user in the token. An `authorId` sent in the body is ignored.
- `PUT` and `DELETE` load the review first and compare its `authorId` with the token's user: anyone else gets **403**.
- One review per author + course + instructor + term (the house rule). The route checks first and answers **409**; a unique index in MongoDB backs it up if two identical requests arrive at the same moment.

---

## Running Phase 2 locally

You need Node.js 20.19+ or 22.12+, and access to a MongoDB Atlas database.

```bash
git clone https://github.com/reakhairallah/daftar.git
cd daftar
npm install
npm install --prefix server
```

### Environment variables

Copy `server/.env.example` to `server/.env`, and `.env.example` to `.env.local`, then fill in the values. Both files are git-ignored; never commit them.

| Variable | File | What it is for |
|---|---|---|
| `MONGODB_URI` | `server/.env` | Atlas connection string the API connects to |
| `JWT_SECRET` | `server/.env` | Key that signs and verifies tokens; a token signed with another key gets 401 |
| `JWT_EXPIRES_IN` | `server/.env` | How long a token lasts, e.g. `1d`. Required: without it sign-in fails |
| `CLIENT_ORIGIN` | `server/.env` | The front-end origin CORS allows, e.g. `http://localhost:5173` |
| `PORT` | `server/.env` | Local API port. On macOS, port 5000 is taken by AirPlay Receiver, so use `5001` |
| `SEED_TEST_PASSWORD` | `server/.env` | Seeding only: the password given to every seeded user |
| `CONFIRM_SEED_RESET` | command line | Seeding only: must be `YES`, because seeding wipes the collections |
| `VITE_API_URL` | `.env.local` (Vercel: project settings) | API origin without `/api`, e.g. `http://localhost:5001` |

### Run both halves

```bash
cd server
npm start            # API: "Connected to MongoDB", then "Server running on port …"
```

In a second terminal, from the project folder:

```bash
npm run dev          # front end on http://localhost:5173
```

### Seed the database

This deletes every user, course, instructor, term and review, then loads the Phase 1 data from `src/data/mockData.js`: 4 courses, 1 instructor, 3 terms, 52 users and 134 reviews.

```bash
cd server
CONFIRM_SEED_RESET=YES node seed.js
```

**Test logins:** every seeded user's email is `firstname.lastname@lau.edu`, for example `rea.khairallah@lau.edu`, who owns 3 reviews. The password for all of them is `pass333daftar333`.

### Checks

```bash
npm run build
npm run test:home && npm run test:courses && npm run test:provider
npm test --prefix server
```

---

## Database schema

MongoDB Atlas, through Mongoose. Five collections. Courses, instructors and terms keep readable ids (`CSC443`, `abdelnour`, `fall-2026`) as their `_id`, so links in the front end did not change from Phase 1. Users get normal ObjectIds.

| Collection | Fields | Notes |
|---|---|---|
| `users` | `_id` (ObjectId), `fullName`, `email`, `major`, `passwordHash` | `email` is unique. The password is hashed with bcrypt and never sent back |
| `courses` | `_id` (String, the course code), `title`, `department`, `credits`, `coRequisite` | `coRequisite` refers to another course |
| `instructors` | `_id` (String), `name`, `department` | |
| `terms` | `_id` (String), `season` (`Spring`, `Summer`, `Fall`), `year` | |
| `reviews` | `_id`, `authorId`, `courseCode`, `instructorId`, `termId`, `rating` (1–5), `difficulty` (1–5), `hoursPerWeek` (0–30), `wouldTakeAgain`, `body` (40+ characters), `anonymous`, `createdAt`, `updatedAt` | `updatedAt` is `null` until edited |

### Relationships

```
users        1 ──── * reviews
courses      1 ──── * reviews
instructors  1 ──── * reviews
terms        1 ──── * reviews
courses      1 ──── * courses   (coRequisite)
```

- `reviews.authorId` → `users._id` (ObjectId ref). Every review belongs to one user; this is what the 403 ownership check compares.
- `reviews.courseCode` → `courses._id`, `reviews.instructorId` → `instructors._id`, `reviews.termId` → `terms._id` (String refs).
- `courses.coRequisite` → `courses._id`.

**How the relationships are used:**
- `GET /api/courses/:code` and `GET /api/instructors/:id` use `.populate('authorId', 'fullName')` to show who wrote each review (hidden when anonymous).
- `GET /api/courses` joins reviews with a `$lookup` to compute each course's averages. Averages and counts are never stored, so they can't go stale.
- **House rule:** a unique compound index on `{ authorId, courseCode, instructorId, termId }` in `reviews`: one review per user, course, instructor and term.

---

## Problems we hit

- **Port 5000 on macOS.** `npm start` failed, and requests to `localhost:5000` came back as an empty 403. The answer came from `AirTunes`: macOS AirPlay Receiver listens on port 5000. We run the API locally on `PORT=5001` and point `VITE_API_URL` at it. Render picks its own port, so production is unaffected.
- **Sign-in worked locally but answered 500 on Render.** Register even created the user before failing. The token step crashed: `jsonwebtoken` throws when `expiresIn` is undefined, and `JWT_EXPIRES_IN` had been left out of Render's environment variables. Adding it fixed every protected route at once. Lesson: every variable in `server/.env.example` has to exist on Render too.
- **Every review looked "Edited".** With Mongoose's `timestamps: true`, `updatedAt` is filled in when a review is created, and the "Edited" badge shows whenever `updatedAt` has a value. The Review schema now lets Mongoose set only `createdAt`; `updatedAt` starts as `null` and the edit route sets it.
- **Sharing validation rules between the form and the API.** The plan was to reuse `src/lib/validateReview.js` on the server, but the server uses CommonJS (`require`) and the React code uses ES modules (`import`). The same limits are written as Mongoose validators in `server/models/Review.js`; the form keeps its copy for instant feedback, and the server is the authority.
- **Clear duplicate-review errors.** The central error handler turns MongoDB's duplicate-key error into 409, but its message names a database field ("That authorId is already in use"). The review routes check for an existing review first and answer 409 with a sentence the form can show. The unique index still catches two identical requests arriving at the same moment.

