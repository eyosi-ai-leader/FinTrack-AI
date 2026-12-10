import { api } from "./api";

export function listIncome(token, from, to) {
  const query = from && to ? `?from=${from}&to=${to}` : "";
  return api.get(`/api/income${query}`, token);
}

export function createIncome(data, token) {
  return api.post("/api/income", data, token);
}

export function updateIncome(id, data, token) {
  return api.put(`/api/income/${id}`, data, token);
}

export function deleteIncome(id, token) {
  return api.delete(`/api/income/${id}`, token);
}