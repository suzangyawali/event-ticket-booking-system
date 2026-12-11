const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || "The request could not be completed");
  }
  return data;
}

export function register(values) {
  return request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(values),
  });
}

export function login(values) {
  return request("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(values),
  });
}

export function getCurrentUser(token) {
  return request("/api/auth/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
}
