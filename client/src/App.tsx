import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { getAuthMe, isUnauthorizedError, logout } from "./api";
import { AnalyticsPage } from "./routes/AnalyticsPage";
import { DailyEntryPage } from "./routes/DailyEntryPage";
import { GoalsSettingsPage } from "./routes/GoalsSettingsPage";
import { LoginPage } from "./routes/LoginPage";
import { MonthPage } from "./routes/MonthPage";

function currentMonthValue(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Berlin",
    year: "numeric",
    month: "2-digit"
  }).format(new Date());
}

export default function App(): JSX.Element {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const refreshAuth = useCallback(async () => {
    try {
      const result = await getAuthMe();
      setAuthenticated(result.authenticated);
    } catch {
      setAuthenticated(false);
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  useEffect(() => {
    if (!authChecked) {
      return;
    }

    if (!authenticated && location.pathname !== "/login") {
      navigate("/login", { replace: true });
    }

    if (authenticated && location.pathname === "/login") {
      navigate("/", { replace: true });
    }
  }, [authChecked, authenticated, location.pathname, navigate]);

  async function onLogout(): Promise<void> {
    try {
      await logout();
    } catch (error) {
      if (!isUnauthorizedError(error)) {
        console.error(error);
      }
    }
    setAuthenticated(false);
    navigate("/login", { replace: true });
  }

  if (!authChecked) {
    return <main className="page">Loading...</main>;
  }

  const currentMonth = currentMonthValue();
  const isDailyPage = location.pathname === "/";
  const isMonthPage = location.pathname.startsWith("/month/");
  const isAnalyticsPage = location.pathname.startsWith("/analytics/");
  const isSettingsPage = location.pathname === "/settings/goals";

  return (
    <>
      {authenticated && (
        <header className="top-nav">
          <nav>
            <Link to="/" className={isDailyPage ? "is-active" : ""}>
              Daily
            </Link>
            <Link to={`/month/${currentMonth}`} className={isMonthPage ? "is-active" : ""}>
              Month
            </Link>
            <Link to={`/analytics/${currentMonth}`} className={isAnalyticsPage ? "is-active" : ""}>
              Analytics
            </Link>
            <Link to="/settings/goals" className={isSettingsPage ? "is-active" : ""}>
              Settings
            </Link>
            <button type="button" onClick={() => void onLogout()}>
              Logout
            </button>
          </nav>
        </header>
      )}

      <Routes>
        <Route
          path="/login"
          element={<LoginPage onLoggedIn={() => {
            setAuthenticated(true);
            navigate("/", { replace: true });
          }} />}
        />

        <Route
          path="/"
          element={
            authenticated ? <DailyEntryPage onUnauthorized={() => setAuthenticated(false)} /> : <Navigate to="/login" replace />
          }
        />
        <Route
          path="/month/:month"
          element={
            authenticated ? <MonthPage onUnauthorized={() => setAuthenticated(false)} /> : <Navigate to="/login" replace />
          }
        />
        <Route
          path="/analytics/:month"
          element={
            authenticated ? <AnalyticsPage onUnauthorized={() => setAuthenticated(false)} /> : <Navigate to="/login" replace />
          }
        />
        <Route
          path="/settings/goals"
          element={
            authenticated ? (
              <GoalsSettingsPage onUnauthorized={() => setAuthenticated(false)} />
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />

        <Route path="*" element={<Navigate to={authenticated ? "/" : "/login"} replace />} />
      </Routes>
    </>
  );
}
