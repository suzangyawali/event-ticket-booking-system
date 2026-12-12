import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthenticatedWelcome } from "./components/auth/AuthenticatedWelcome.jsx";
import { SiteNavigation } from "./components/navigation/SiteNavigation.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { useAuth } from "./hooks/useAuth.js";
import Discover from "./pages/Discover.jsx";
import EventDetail from "./pages/EventDetail.jsx";
import Login from "./pages/Login.jsx";
import MyBookings from "./pages/MyBookings.jsx";
import Register from "./pages/Register.jsx";

function AppRoutes() {
  const { authLoading, user } = useAuth();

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
        <SiteNavigation authenticated />
        <Routes>
          <Route path="/discover" element={<Discover />} />
          <Route path="/events/:id" element={<EventDetail />} />
          <Route path="/bookings" element={<MyBookings />} />
          <Route path="*" element={<AuthenticatedWelcome />} />
        </Routes>
      </>
    );
  }

  return (
    <>
      <SiteNavigation />
      <Routes>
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
