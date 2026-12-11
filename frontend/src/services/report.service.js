import { api } from "./api";

// from and to look like "2026-12-01"
export function getReport(from, to, token) {
  return api.get(`/api/reports?from=${from}&to=${to}`, token);
}

export function getDashboard(token) {
  return api.get("/api/dashboard", token);
}