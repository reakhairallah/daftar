export function recordId(value) {
  if (value == null) return "";
  if (typeof value === "object") return String(value.id ?? value._id ?? value.code ?? "");
  return String(value);
}

export function normalizeUser(user) {
  if (!user) return null;
  return { id: recordId(user), fullName: user.fullName ?? "", email: user.email, major: user.major };
}

export function normalizeCourse(course) {
  return { ...course, id: recordId(course), code: course.code ?? recordId(course) };
}

export function normalizeReview(review) {
  return {
    ...review,
    id: recordId(review),
    authorId: recordId(review.authorId),
    courseCode: typeof review.courseCode === "object"
      ? review.courseCode.code ?? recordId(review.courseCode)
      : review.courseCode,
    instructorId: recordId(review.instructorId),
    termId: recordId(review.termId),
    authorName: review.anonymous ? undefined : review.authorId?.fullName ?? review.authorName,
  };
}

function requireArray(value, resource) {
  if (!Array.isArray(value)) throw new Error(`The server returned an invalid ${resource} response`);
  return value;
}

export async function loadAppData(request, signal) {
  const [courses, instructors, terms, reviews] = await Promise.all([
    request("/api/courses", { signal }),
    request("/api/instructors", { signal }),
    request("/api/terms", { signal }),
    request("/api/reviews", { signal }),
  ]);
  const reviewRows = requireArray(reviews, "reviews");
  const users = new Map();
  for (const review of reviewRows) {
    if (review.anonymous) continue;
    const fullName = review.authorId?.fullName ?? review.authorName;
    if (fullName) users.set(recordId(review.authorId), { id: recordId(review.authorId), fullName });
  }
  return {
    courses: requireArray(courses, "courses").map(normalizeCourse),
    instructors: requireArray(instructors, "instructors").map((item) => ({ ...item, id: recordId(item) })),
    terms: requireArray(terms, "terms").map((item) => ({ ...item, id: recordId(item) })),
    reviews: reviewRows.map(normalizeReview),
    users: [...users.values()],
  };
}

export async function loadCourseList(request, { query = "", department = "", sortBy = "rating" } = {}, signal) {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (department) params.set("department", department);
  params.set("sort", sortBy);
  const courses = await request(`/api/courses?${params}`, { signal });
  return requireArray(courses, "courses").map(normalizeCourse);
}

export async function restoreCurrentUser(request, signal) {
  const data = await request("/api/auth/me", { signal });
  const user = normalizeUser(data?.user ?? data);
  if (!user?.id) throw new Error("The server returned an invalid signed-in user");
  return user;
}
