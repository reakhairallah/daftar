import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import SelectField from "../components/write-review/SelectField";
import TextField from "../components/write-review/TextField";
import StarRating from "../components/StarRating";
import DifficultyMeter from "../components/DifficultyMeter";
import FieldMessage from "../components/write-review/FieldMessage";
import AlreadyReviewedNotice from "../components/write-review/AlreadyReviewedNotice";
import EditRefused from "../components/write-review/EditRefused";
import SignInRedirect from "../components/SignInRedirect";
import DataState from "../components/DataState";
import { labelClass } from "../components/write-review/fieldStyles";
import { validateReview, MIN_BODY } from "../lib/validateReview";
import { findExistingReview } from "../lib/findExistingReview";
import { useUnsavedChangesWarning } from "../lib/useUnsavedChangesWarning";
import { useAppData } from "../state/AppContext";
import { apiFetch } from "../lib/api";

const emptyForm = {
  courseCode: "",
  instructorId: "",
  termId: "",
  hoursPerWeek: "",
  rating: 0,
  difficulty: 0,
  wouldTakeAgain: null,
  body: "",
  anonymous: false,
};

function reviewToForm(review) {
  return {
    courseCode: review.courseCode,
    instructorId: review.instructorId,
    termId: review.termId,
    hoursPerWeek: String(review.hoursPerWeek),
    rating: review.rating,
    difficulty: review.difficulty,
    wouldTakeAgain: review.wouldTakeAgain,
    body: review.body,
    anonymous: review.anonymous,
  };
}

export default function WriteReview() {
  const { reviewId } = useParams();
  const { currentUser, status, error, reload } = useAppData();

  if (!currentUser) return <SignInRedirect />;
  if (reviewId && status === "loading") return <DataState state="loading" />;
  if (reviewId && status === "error") return <DataState state="error" errorMessage={error} onRetry={reload} />;
  return <ReviewForm key={reviewId ?? "new"} reviewId={reviewId} />;
}

function ReviewForm({ reviewId }) {
  const { courses, instructors, terms, reviews, setReviews, currentUser } = useAppData();
  const editingReview = reviews.find((review) => review.id === reviewId);
  const isEditing = Boolean(editingReview);

  const initialForm = isEditing ? reviewToForm(editingReview) : emptyForm;

  const [form, setForm] = useState(initialForm);
  const [touched, setTouched] = useState({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [refusal, setRefusal] = useState(null);
  const navigate = useNavigate();

  const existingReview = findExistingReview(reviews, form, currentUser.id, editingReview?.id);
  const existingReviewPath = existingReview && `/reviews/${existingReview.id}/edit`;

  const hasUnsavedChanges = !saved && !refusal && JSON.stringify(form) !== JSON.stringify(initialForm);
  useUnsavedChangesWarning(hasUnsavedChanges, existingReviewPath);

  useEffect(() => {
    if (saved) navigate("/me/reviews");
  }, [saved, navigate]);

  if (refusal) {
    return <EditRefused title={refusal.title} text={refusal.text} />;
  }
  if (reviewId && !editingReview) {
    return <EditRefused title="This review does not exist" text="It may have been deleted, or the link is wrong." />;
  }
  if (editingReview && editingReview.authorId !== currentUser.id) {
    return <EditRefused title="You can only edit your own reviews" text="This review was written by someone else." />;
  }

  const errors = validateReview(form);

  const shownErrors = {};
  for (const name in errors) {
    if (touched[name] || submitAttempted) shownErrors[name] = errors[name];
  }

  const shownErrorCount = Object.keys(shownErrors).length;

  const courseOptions = courses.map((c) => ({ value: c.code, label: `${c.code} · ${c.title}` }));
  const instructorOptions = instructors.map((i) => ({ value: i.id, label: i.name }));
  const termOptions = terms.map((t) => ({ value: t.id, label: `${t.season} ${t.year}` }));

  function updateField(name, value) {
    setForm({ ...form, [name]: value });
    setTouched({ ...touched, [name]: true });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitAttempted(true);

    const hasErrors = Object.keys(errors).length > 0;
    if (hasErrors || existingReview) return;

    const fields = { ...form, hoursPerWeek: Number(form.hoursPerWeek), body: form.body.trim() };

    setSaving(true);
    setSaveError("");
    try {
      if (isEditing) {
        const updatedReview = await apiFetch(`/api/reviews/${editingReview.id}`, { method: "PUT", body: fields });
        setReviews((current) => current.map((review) => (review.id === updatedReview.id ? updatedReview : review)));
      } else {
        const newReview = await apiFetch("/api/reviews", { method: "POST", body: fields });
        setReviews((current) => [...current, newReview]);
      }
      setSaved(true);
    } catch (error) {
      if (error.status === 403) {
        setRefusal({ title: "You can only edit your own reviews", text: error.message });
      } else if (error.status === 404) {
        setRefusal({ title: "This review does not exist", text: "It may have been deleted, or the link is wrong." });
      } else {
        setSaveError(error.message);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">
        {isEditing ? "Edit your review" : "Write a review"}
      </h1>
      <p className="mt-2 max-w-prose text-sm text-muted">
        One review per course, per instructor, per term. You can come back and edit it; you cannot post a second one.
      </p>

      <form className="mt-10 max-w-3xl space-y-7" onSubmit={handleSubmit} noValidate>
        <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
          <SelectField
            id="r-course"
            label="Course"
            options={courseOptions}
            value={form.courseCode}
            onChange={(value) => updateField("courseCode", value)}
            error={shownErrors.courseCode}
          />

          <SelectField
            id="r-inst"
            label="Instructor"
            options={instructorOptions}
            value={form.instructorId}
            onChange={(value) => updateField("instructorId", value)}
            error={shownErrors.instructorId}
            help="Reviews are tied to who taught it. The same course with a different instructor is a different review."
          />

          <SelectField
            id="r-term"
            label="Term"
            options={termOptions}
            value={form.termId}
            onChange={(value) => updateField("termId", value)}
            error={shownErrors.termId}
          />

          <TextField
            id="r-hours"
            label="Hours a week, outside class"
            type="number"
            min="0"
            value={form.hoursPerWeek}
            onChange={(value) => updateField("hoursPerWeek", value)}
            error={shownErrors.hoursPerWeek}
          />
        </div>

        {existingReview && (
          <AlreadyReviewedNotice review={existingReview} editPath={existingReviewPath} instructors={instructors} terms={terms} />
        )}

        <fieldset
          className="flex flex-col gap-1.5"
          aria-describedby={shownErrors.rating ? "r-rating-msg" : undefined}
        >
          <legend className={labelClass}>Overall rating</legend>
          <div className="mt-1.5">
            <StarRating value={form.rating} onChange={(value) => updateField("rating", value)} />
          </div>
          <FieldMessage id="r-rating-msg" error={shownErrors.rating} />
        </fieldset>

        <fieldset className="flex flex-col gap-1.5" aria-describedby="r-diff-msg">
          <legend className={labelClass}>Difficulty</legend>
          <div className="mt-1.5 max-w-xs">
            <DifficultyMeter value={form.difficulty} onChange={(value) => updateField("difficulty", value)} />
          </div>
          <FieldMessage
            id="r-diff-msg"
            error={shownErrors.difficulty}
            help="Hard is not the same as bad. A course can be five stars and five difficulty."
          />
        </fieldset>

        <fieldset
          className="flex flex-col gap-1.5"
          aria-describedby={shownErrors.wouldTakeAgain ? "r-again-msg" : undefined}
        >
          <legend className={labelClass}>Would you take it again</legend>
          <div className="mt-1.5 flex gap-3">
            {[
              { label: "Yes", value: true },
              { label: "No", value: false },
            ].map((choice) => (
              <button
                key={choice.label}
                type="button"
                aria-pressed={choice.value === form.wouldTakeAgain}
                onClick={() => updateField("wouldTakeAgain", choice.value)}
                className={`rounded border px-3 py-1.5 text-xs font-semibold ${
                  choice.value === form.wouldTakeAgain ? "border-brand-600 bg-brand-50 text-brand-800" : "border-line bg-surface text-ink hover:bg-brand-50"
                }`}
              >
                {choice.label}
              </button>
            ))}
          </div>
          <FieldMessage id="r-again-msg" error={shownErrors.wouldTakeAgain} />
        </fieldset>

        <TextField
          id="r-body"
          label="What was it actually like"
          multiline
          rows="6"
          placeholder="What the work was, what surprised you, what you would tell yourself before registering"
          value={form.body}
          onChange={(value) => updateField("body", value)}
          error={shownErrors.body}
          help={`Minimum ${MIN_BODY} characters. Say something a reader could act on.`}
        />

        <label className="flex cursor-pointer items-start gap-3 rounded-card border border-line bg-brand-50/50 p-4">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4 accent-brand-700"
            checked={form.anonymous}
            onChange={(e) => updateField("anonymous", e.target.checked)}
          />
          <span>
            <span className="block text-sm font-semibold text-ink">Post this anonymously</span>
            <span className="mt-1 block text-sm text-muted">
              Readers will not see your name. It is still your review &mdash; it appears in My reviews and you can edit or delete it.
            </span>
          </span>
        </label>

        {saveError && (
          <p role="alert" className="rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            Your review was not saved. {saveError}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
          <button type="submit" disabled={saving} className="rounded bg-brand-700 px-4 py-2.5 text-sm font-semibold text-paper hover:bg-brand-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-wait disabled:opacity-60">
            {isEditing ? (saving ? "Saving…" : "Save changes") : (saving ? "Posting…" : "Post review")}
          </button>
          <Link to="/me/reviews" className="rounded px-4 py-2.5 text-sm font-semibold text-muted hover:bg-brand-50 hover:text-ink">
            Cancel
          </Link>
          <span className="flex-1" />
          <p aria-live="polite" className="text-xs font-semibold text-red-700">
            {shownErrorCount === 1 && "One field needs attention"}
            {shownErrorCount > 1 && `${shownErrorCount} fields need attention`}
          </p>
        </div>
      </form>
    </>
  );
}
