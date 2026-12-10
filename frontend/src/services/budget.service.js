import { api } from "./api";

export function listBudgets(token) {
  return api.get("/api/budgets", token);
}

export function createBudget(data, token) {
  return api.post("/api/budgets", data, token);
}

export function updateBudget(id, data, token) {
  return api.put(`/api/budgets/${id}`, data, token);
}

export function deleteBudget(id, token) {
  return api.delete(`/api/budgets/${id}`, token);
}