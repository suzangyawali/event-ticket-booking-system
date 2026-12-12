import { createContext, useEffect, useState } from "react";
import { getCurrentUser, login, logout, register } from "../api/authApi.js";

export const AuthContext = createContext(null);

let sessionRestoreRequest;

function getErrorMessage(error) {
  return error.response?.data?.error?.message || error.message;
}

function restoreSession() {
  if (!sessionRestoreRequest) {
    sessionRestoreRequest = getCurrentUser().finally(() => {
      sessionRestoreRequest = null;
    });
  }

  return sessionRestoreRequest;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [busy, setBusy] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    restoreSession()
      .then(({ user: currentUser }) => {
        if (active) setUser(currentUser);
      })
      .catch((requestError) => {
        if (active && requestError.response?.status !== 401) {
          setError(getErrorMessage(requestError));
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function signIn(values) {
    setBusy(true);
    setMessage("");
    setError("");

    try {
      const result = await login(values);
      setUser(result.user);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function createAccount(values) {
    setBusy(true);
    setMessage("");
    setError("");

    try {
      await register(values);
      setMessage("Account created. Sign in to continue.");
      return true;
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError("");

    try {
      await logout();
      setUser(null);
      setMessage("");
      return true;
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      return false;
    } finally {
      setBusy(false);
    }
  }

  function clearFeedback() {
    setError("");
    setMessage("");
  }

  const value = {
    authLoading,
    busy,
    clearFeedback,
    createAccount,
    error,
    message,
    signIn,
    signOut,
    user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
