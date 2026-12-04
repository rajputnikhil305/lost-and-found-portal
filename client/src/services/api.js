// ============================================================
// services/api.js -- Configured Axios Client & API Services
// ============================================================
//
// PURPOSE:
//   Centralizes HTTP communication with the Express backend.
//   Uses VITE_API_URL from client/.env when configured, and
//   falls back to "/api" (handled by Vite's dev proxy).
//
// NOTE ON VITE ENV VARIABLES:
//   Vite exposes variables prefixed with VITE_ to browser code.
//   Never place secrets or API keys in client/.env.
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
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Let the browser set the multipart boundary automatically for FormData
    if (config.data instanceof FormData) {
      delete config.headers["Content-Type"];
    } else if (!config.headers["Content-Type"]) {
      config.headers["Content-Type"] = "application/json";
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

function buildCleanParams(params = {}) {
  const clean = {};
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== "") {
      clean[key] = value;
    }
  }
  return clean;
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

export const itemService = {
  getItems: async (params = {}) => {
    const response = await api.get("/items", {
      params: buildCleanParams(params),
    });
    return response.data;
  },

  getMyItems: async (params = {}) => {
    const response = await api.get("/items/mine", {
      params: buildCleanParams(params),
    });
    return response.data;
  },

  getItemById: async (id) => {
    const response = await api.get(`/items/${id}`);
    return response.data;
  },

  createItem: async (formData) => {
    const response = await api.post("/items", formData);
    return response.data;
  },

  updateItem: async (id, payload) => {
    const response = await api.put(`/items/${id}`, payload);
    return response.data;
  },

  updateItemStatus: async (id, status) => {
    const response = await api.patch(`/items/${id}/status`, { status });
    return response.data;
  },

  deleteItem: async (id) => {
    const response = await api.delete(`/items/${id}`);
    return response.data;
  },

  sendContactMessage: async (id, payload) => {
    const response = await api.post(`/items/${id}/contact`, payload);
    return response.data;
  },

  getItemContacts: async (id) => {
    const response = await api.get(`/items/${id}/contacts`);
    return response.data;
  },
};

export { TOKEN_STORAGE_KEY };
export default api;
