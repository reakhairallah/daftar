import { useEffect, useState } from "react";
import ReviewCard from "../components/my-reviews/ReviewCard";
import EmptyReviews from "../components/my-reviews/EmptyReviews";
import DataState from "../components/DataState";
import SignInRedirect from "../components/SignInRedirect";
import { useAppData } from "../state/AppContext";
import { apiFetch } from "../lib/api";
import { termLabel, instructorLastName } from "../lib/reviewLabels";

export default function MyReviews() {
  const { currentUser } = useAppData();

  if (!currentUser) return <SignInRedirect />;

  return <MyReviewList currentUser={currentUser} />;
}

function MyReviewList({ currentUser }) {
  const { setReviews, instructors, terms } = useAppData();
  const [myReviews, setMyReviews] = useState([]);
  const [status, setStatus] = useState("loading");
  const [errorMessage, setErrorMessage] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let ignore = false;

    apiFetch("/api/me/reviews")
      .then((data) => {
        if (ignore) return;
        setMyReviews(data);
        setStatus("ready");
      })
      .catch((error) => {
        if (ignore) return;
        setErrorMessage(error.message);
        setStatus("error");
      });

    return () => {
      ignore = true;
    };
  }, [attempt]);

  function retry() {
    setStatus("loading");
    setAttempt(attempt + 1);
  }

  async function deleteReview(review) {
    if (!window.confirm(`Delete your ${review.courseCode} review? This cannot be undone.`)) return;

    setDeletingId(review.id);
    setDeleteError("");
    try {
      await apiFetch(`/api/reviews/${review.id}`, { method: "DELETE" });
      setMyReviews((current) => current.filter((r) => r.id !== review.id));
      setReviews((reviews) => reviews.filter((r) => r.id !== review.id));
    } catch (error) {
      setDeleteError(`Your ${review.courseCode} review was not deleted. ${error.message}`);
    } finally {
      setDeletingId(null);
    }
  }

  let content;
  if (status === "loading") {
    content = <DataState state="loading" />;
  } else if (status === "error") {
    content = <DataState state="error" errorMessage={errorMessage} onRetry={retry} />;
  } else if (myReviews.length === 0) {
    content = <EmptyReviews />;
  } else {
    content = (
      <>
        {deleteError && (
          <p role="alert" className="mb-4 rounded-card border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            {deleteError}
          </p>
        )}
        <ul className="space-y-3">
          {myReviews.map((review) => (
            <ReviewCard
              key={review.id}
              review={review}
              authorName={currentUser.fullName}
              instructorName={instructorLastName(instructors, review.instructorId)}
              termLabel={termLabel(terms, review.termId)}
              onDelete={() => deleteReview(review)}
              deleting={deletingId === review.id}
            />
          ))}
        </ul>
      </>
    );
  }

  return (
    <>
      <h1 className="font-display text-4xl font-semibold tracking-tight text-ink">My reviews</h1>
      <p className="mt-2 text-sm text-muted">
        Everything you have written, including the ones posted anonymously. Deleting one changes the course average straight away.
      </p>
      <div className="mt-6">{content}</div>
    </>
  );
}
