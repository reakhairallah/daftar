import { Navigate, useLocation } from "react-router-dom";
import { useAppData } from "../state/AppContext";

export default function SignInRedirect() {
  const location = useLocation();
  const { authStatus } = useAppData();
  if (authStatus === "loading") return <p role="status">Checking sign-in…</p>;
  return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
}
