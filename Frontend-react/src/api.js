import axios from "axios";

let onUnauthorized = null;

export function setOnUnauthorized(callback) {
  onUnauthorized = callback;
}

// Ganti lewat VITE_APP_URL di .env bila host Laravel berbeda.
// Gunakan "" jika /api diproxy oleh Vite.
const appUrl = (
  import.meta.env.VITE_APP_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

const api = axios.create({
  baseURL: `${appUrl}/api`,
});

export { appUrl };

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      if (onUnauthorized) {
        onUnauthorized();
      }
    }

    return Promise.reject(error);
  },
);

export default api;
