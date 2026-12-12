import { apiClient } from "./axios.js";

export function register(values) {
  return apiClient.post("/api/auth/register", values).then(({ data }) => data);
}

export function login(values) {
  return apiClient.post("/api/auth/login", values).then(({ data }) => data);
}

export function getCurrentUser() {
  return apiClient.get("/api/auth/me").then(({ data }) => data);
}

export function logout() {
  return apiClient.post("/api/auth/logout");
}
