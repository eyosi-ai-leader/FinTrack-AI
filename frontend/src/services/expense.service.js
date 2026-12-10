import { api } from "./api";

export function listCategories(token) {
  return api.get("/api/categories", token);
}

export function listExpenses(token, from, to) {
  const query = from && to ? `?from=${from}&to=${to}` : "";
  return api.get(`/api/expenses${query}`, token);
}

export function createExpense(data, token) {
  return api.post("/api/expenses", data, token);
}

export function updateExpense(id, data, token) {
  return api.put(`/api/expenses/${id}`, data, token);
}

export function deleteExpense(id, token) {
  return api.delete(`/api/expenses/${id}`, token);
}