// ============================================================
// services/api.js -- Configured Axios Client & Auth API Calls
// ============================================================
//
// PURPOSE:
//   Centralizes HTTP communication with the Express backend.
//   Uses VITE_API_URL from client/.env when configured, and
//   falls back to "/api" (handled by Vite's dev proxy).
//
// INTERCEPTORS:
//   - Request interceptor attaches the stored JWT token as
//     "Authorization: Bearer <token>" on outgoing requests.
//   - Response interceptor clears stale tokens if a protected
//     endpoint returns 401 Unauthorized.
// ============================================================

import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "/api";
const TOKEN_STORAGE_KEY = "token";

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response ? error.response.status : null;
    const requestUrl = error.config ? error.config.url || "" : "";
    const isAuthAttempt =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/register");

    if (status === 401 && !isAuthAttempt) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      if (typeof unauthorizedHandler === "function") {
        unauthorizedHandler();
      }
    }

    return Promise.reject(error);
  }
);

export function getApiErrorMessage(error, fallback = "Something went wrong.") {
  if (error.response && error.response.data && error.response.data.message) {
    return error.response.data.message;
  }
  if (error.message === "Network Error") {
    return "Cannot reach the server. Check that the backend is running.";
  }
  return fallback;
}

export const authService = {
  register: async ({ name, email, password }) => {
    const response = await api.post("/auth/register", {
      name,
      email,
      password,
    });
    return response.data;
  },

  login: async ({ email, password }) => {
    const response = await api.post("/auth/login", { email, password });
    return response.data;
  },

  getMe: async () => {
    const response = await api.get("/auth/me");
    return response.data;
  },
};

export { TOKEN_STORAGE_KEY };
export default api;

