import { api } from "./api";

export function registerUser(data) {
  return api.post("/api/auth/register", data);
}

export function loginUser(data) {
  return api.post("/api/auth/login", data);
}

// Asks the backend who owns this token
export function getCurrentUser(token) {
  return api.get("/api/auth/me", token);
}