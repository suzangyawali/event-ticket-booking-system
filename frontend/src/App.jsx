import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef } from "react";
import { SiteNavigation } from "./components/navigation/SiteNavigation.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { useAuth } from "./hooks/useAuth.js";
import Discover from "./pages/Discover.jsx";
import AdminEventManagement from "./pages/AdminEventManagement.jsx";
import EventDetail from "./pages/EventDetail.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import Login from "./pages/Login.jsx";
import MyBookings from "./pages/MyBookings.jsx";
import Register from "./pages/Register.jsx";

function AppRoutes() {
  const { authLoading, busy, signOut, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const hadAuthenticatedUser = useRef(Boolean(user));

  useEffect(() => {
    if (hadAuthenticatedUser.current && !user && !authLoading) {
      navigate("/", { replace: true });
    }
    hadAuthenticatedUser.current = Boolean(user);
  }, [authLoading, navigate, user]);

  if (authLoading) {
    return (
      <main className="page-shell">
        <section className="welcome-card">
          <p className="muted" role="status">Checking your session…</p>
        </section>
      </main>
    );
  }

  if (user) {
    return (
      <>
        <SiteNavigation onSignOut={signOut} signingOut={busy} user={user} />
        <Routes>
          <Route path="/discover" element={<Discover />} />
          <Route path="/events/:id" element={<EventDetail />} />
          <Route path="/bookings" element={<MyBookings />} />
          {user.role === "ADMIN" && (
            <Route path="/admin/events" element={<AdminEventManagement />} />
          )}
          <Route path="*" element={<Navigate to="/discover" replace />} />
        </Routes>
      </>
    );
  }

  return (
    <>
      <SiteNavigation landingPage={location.pathname === "/"} />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
