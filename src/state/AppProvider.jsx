import { useCallback, useEffect, useMemo, useState } from "react";
import { AppContext } from "./AppContext";
import { apiFetch, clearToken } from "../lib/api";
import { loadAppData, loadCourseList, normalizeReview, normalizeUser, restoreCurrentUser } from "./apiData";

const emptyData = { courses: [], instructors: [], terms: [], reviews: [], users: [] };
const storedToken = () => typeof window === "undefined" ? null : window.localStorage.getItem("daftarToken");

export default function AppProvider({ children, request = apiFetch }) {
  const [data, setData] = useState(emptyData);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);
  const [revision, setRevision] = useState(0);
  const [currentUser, setUser] = useState(null);
  const [authStatus, setAuthStatus] = useState(() => storedToken() ? "loading" : "ready");
  const [authError, setAuthError] = useState(null);

  const reload = useCallback(() => {
    setStatus("loading");
    setError(null);
    setRevision((value) => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadAppData(request, controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      setData(result);
      setStatus("ready");
    }).catch((failure) => {
      if (controller.signal.aborted) return;
      setError(failure.message || "The data could not be loaded");
      setStatus("error");
    });
    return () => controller.abort();
  }, [request, revision]);

  const setCurrentUser = useCallback((value) => {
    setUser((previous) => normalizeUser(typeof value === "function" ? value(previous) : value));
    setAuthStatus("ready");
    setAuthError(null);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const token = storedToken();
    const signedOut = () => {
      setUser(null);
      setAuthStatus("ready");
      setAuthError(null);
    };
    window.addEventListener("daftar:signed-out", signedOut);
    if (token) {
      restoreCurrentUser(request, controller.signal).then((user) => {
        if (controller.signal.aborted || storedToken() !== token) return;
        setUser(user);
        setAuthStatus("ready");
      }).catch((failure) => {
        if (controller.signal.aborted) return;
        setUser(null);
        setAuthStatus(failure.status === 401 ? "ready" : "error");
        if (failure.status !== 401) setAuthError(failure.message);
      });
    }
    return () => {
      controller.abort();
      window.removeEventListener("daftar:signed-out", signedOut);
    };
  }, [request]);

  const fetchCourses = useCallback((filters, { signal } = {}) => loadCourseList(request, filters, signal), [request]);
  const setReviews = useCallback((value) => {
    setData((previous) => {
      const next = typeof value === "function" ? value(previous.reviews) : value;
      return { ...previous, reviews: next.map(normalizeReview) };
    });
  }, []);
  const setUsers = useCallback((value) => {
    setData((previous) => ({ ...previous, users: typeof value === "function" ? value(previous.users) : value }));
  }, []);
  const signOut = useCallback(() => {
    clearToken();
    setCurrentUser(null);
  }, [setCurrentUser]);
  const users = useMemo(() => currentUser
    ? [...data.users.filter((user) => user.id !== currentUser.id), currentUser]
    : data.users, [data.users, currentUser]);

  return (
    <AppContext.Provider value={{
      ...data, users, currentUser, setCurrentUser, setReviews, setUsers,
      status, error, reload, fetchCourses, revision, authStatus, authError, signOut,
    }}>
      {children}
    </AppContext.Provider>
  );
}
