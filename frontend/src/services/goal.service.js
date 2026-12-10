import { api } from "./api";

export function listGoals(token) {
  return api.get("/api/goals", token);
}

export function createGoal(data, token) {
  return api.post("/api/goals", data, token);
}

export function updateGoal(id, data, token) {
  return api.put(`/api/goals/${id}`, data, token);
}

// Adds money to a goal or withdraws it: data = { amount, withdraw }
export function contributeToGoal(id, data, token) {
  return api.post(`/api/goals/${id}/contributions`, data, token);
}

export function deleteGoal(id, token) {
  return api.delete(`/api/goals/${id}`, token);
}