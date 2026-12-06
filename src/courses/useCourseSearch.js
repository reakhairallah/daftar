import { useEffect, useState } from "react";

export function useCourseSearch({ query, department, sortBy }, { status, error, fetchCourses, revision }) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ key: null, status: "loading", courses: [], error: null });
  const key = JSON.stringify([query, department, sortBy, attempt, revision]);

  useEffect(() => {
    if (status !== "ready") return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetchCourses({ query, department, sortBy }, { signal: controller.signal }).then((courses) => {
        if (!controller.signal.aborted) setResult({ key, status: "ready", courses, error: null });
      }).catch((failure) => {
        if (!controller.signal.aborted) setResult({ key, status: "error", courses: [], error: failure.message });
      });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [status, key, query, department, sortBy, fetchCourses]);

  const current = status !== "ready"
    ? { status, error, courses: [] }
    : result.key === key ? result : { status: "loading", error: null, courses: [] };
  return { ...current, retrySearch: () => setAttempt((value) => value + 1) };
}
