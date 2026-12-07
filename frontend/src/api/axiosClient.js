import axios from "axios";

// Where the backend lives, as seen by the browser.
// Vite replaces import.meta.env.VITE_API_URL at build time.
export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3000"
).replace(/\/$/, "");

export const TOKEN_STORAGE_KEY = "ems_token";

// One shared Axios instance for every request to the backend.
const axiosClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  timeout: 15000,
});

// ---- Request interceptor ----
// Attach the JWT to every request: Authorization: Bearer <token>
axiosClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// ---- Response interceptor ----
// AuthContext registers a handler here, so a 401 from any request logs the
// user out and sends them to the login page. (A plain function avoids a
// circular import between this file and AuthContext.)
let unauthorizedHandler = null;

export const setUnauthorizedHandler = (handler) => {
  unauthorizedHandler = handler;
};

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || "";

    // A 401 from /user/login only means "wrong password", not an expired
    // session, so the login page handles that itself.
    const isAuthRequest = url.includes("/user/login") || url.includes("/user/signup");

    if (status === 401 && !isAuthRequest && unauthorizedHandler) {
      unauthorizedHandler("Your session has expired. Please log in again.");
    }

    return Promise.reject(error);
  }
);

// Build the full URL of an uploaded picture, e.g. "/uploads/abc.png".
export const getPictureUrl = (picturePath) =>
  picturePath ? `${API_BASE_URL}${picturePath}` : null;

export default axiosClient;
