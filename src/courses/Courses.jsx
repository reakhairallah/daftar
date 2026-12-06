import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { useAppData } from "../state/AppContext";
import { useCourseSearch } from "./useCourseSearch.js";
import CourseResults from "./CourseResults.jsx";

const fieldClass =
  "w-full rounded border border-line bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted/60 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100";
const labelClass =
  "text-[11px] font-semibold uppercase tracking-[0.13em] text-muted";

export default function Courses() {
  const app = useAppData();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const department = params.get("department") ?? "";
  const requestedSort = params.get("sort") ?? "rating";
  const sortBy = ["rating", "difficulty", "hours", "count"].includes(requestedSort) ? requestedSort : "rating";
  const result = useCourseSearch({ query, department, sortBy }, app);
  const viewState = result.status;
  const visibleCourses = result.courses;
  const departments = [...new Set([
    ...app.courses.map((course) => course.department).filter(Boolean),
    ...(department ? [department] : []),
  ])].sort();

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Courses — Daftar";
    return () => { document.title = previousTitle; };
  }, []);

  function updateFilter(name, value) {
    const next = new URLSearchParams(params);
    next.delete("state");
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true });
  }

  function retry() {
    if (app.status === "error") app.reload();
    else result.retrySearch();
  }

  function clearFilters() {
    const next = new URLSearchParams(params);
    for (const name of ["q", "department", "sort", "state"]) next.delete(name);
    setParams(next, { replace: true });
  }

  return (
    <>
      <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">
        Courses
      </h1>
      <p className="mt-2 text-sm text-muted">
        Scores are the mean of every review currently posted. Difficulty and hours
        are separate measures, so they get separate columns — never one axis
        pretending to carry both.
      </p>

      <form
        className="mt-6 flex flex-wrap items-end gap-3 rounded-card border border-line bg-surface p-4"
        aria-label="Course filters"
        onSubmit={(event) => event.preventDefault()}
      >
        <div className="flex min-w-0 flex-1 basis-44 flex-col gap-1.5">
          <label htmlFor="q" className={labelClass}>Course code or title</label>
          <input
            id="q"
            name="q"
            type="search"
            className={fieldClass}
            placeholder="CSC443, algorithms"
            value={query}
            onChange={(event) => updateFilter("q", event.target.value)}
          />
        </div>

        <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-56">
          <label htmlFor="dept" className={labelClass}>Department</label>
          <select
            id="dept"
            name="department"
            className={fieldClass}
            value={department}
            onChange={(event) => updateFilter("department", event.target.value)}
          >
            <option value="">All departments</option>
            {departments.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </div>

        <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-44">
          <label htmlFor="sort" className={labelClass}>Sort by</label>
          <select
            id="sort"
            name="sort"
            className={fieldClass}
            value={sortBy}
            onChange={(event) => updateFilter("sort", event.target.value)}
          >
            <option value="rating">Highest rated</option>
            <option value="difficulty">Easiest</option>
            <option value="hours">Fewest hours</option>
            <option value="count">Most reviewed</option>
          </select>
        </div>

        <button
          type="button"
          className="rounded px-3 py-2.5 text-xs font-semibold text-muted transition hover:bg-brand-50 hover:text-ink"
          onClick={clearFilters}
        >
          Clear
        </button>
        <span className="flex-1" aria-hidden="true" />
        <p role="status" className="font-mono text-xs text-muted">
          {viewState === "loading" ? "Loading courses…" : viewState === "error" ? "Results unavailable" : (
            <>{visibleCourses.length} {visibleCourses.length === 1 ? "course" : "courses"}</>
          )}
        </p>
      </form>

      <div className="mt-5">
        <CourseResults
          state={viewState}
          courses={visibleCourses}
          reviews={app.reviews}
          errorMessage={result.error}
          hasFilters={Boolean(query.trim() || department)}
          onRetry={retry}
          onClear={clearFilters}
        />
      </div>
    </>
  );
}
