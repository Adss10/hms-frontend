import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8087/api/v1";

const TOKEN_KEY = "hms.token";
const REFRESH_KEY = "hms.refreshToken";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  set: (token, refreshToken) => {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Single-flight refresh so parallel 401s don't each trigger their own refresh call.
let refreshPromise = null;

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isAuthRoute = original?.url?.includes("/auth/login") || original?.url?.includes("/auth/refresh-token");

    if (status === 401 && !original._retry && !isAuthRoute && tokenStore.getRefresh()) {
      original._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = api
            .post("/auth/refresh-token", { refreshToken: tokenStore.getRefresh() })
            .then((r) => r.data.data)
            .finally(() => {
              refreshPromise = null;
            });
        }
        const refreshed = await refreshPromise;
        tokenStore.set(refreshed.token, refreshed.refreshToken);
        original.headers.Authorization = `Bearer ${refreshed.token}`;
        return api(original);
      } catch (refreshError) {
        tokenStore.clear();
        window.location.href = "/login";
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

// The backend wraps every payload as { status, statusCode, statusMessage, data }.
// Unwrap it here so the rest of the app just deals with `data`.
export async function unwrap(promise) {
  const res = await promise;
  return res.data.data;
}

// Shared by every document download() (patient/staff/doctor) - the backend
// GET .../download either streams the file directly (local storage) or
// returns { downloadUrl } as JSON (S3-backed storage: a presigned URL the
// caller fetches separately, unauthenticated, on its own request - browsers
// don't reliably auto-follow a cross-origin redirect from an endpoint that
// required a preflight, which an Authorization-header request always does,
// even though each leg's CORS headers are individually correct). Always
// requested as a blob so a real file (any content-type) and a JSON body can
// be told apart by inspecting the blob's own type after the fact.
export async function downloadDocument(path, filename) {
  const res = await api.get(path, { responseType: "blob" });
  let blob = res.data;
  if (blob.type && blob.type.includes("application/json")) {
    // Presigned URL case - fetch its actual content into a blob too (a
    // plain unauthenticated request, not through `api`/axios) so the
    // download behaves identically either way: the `download` attribute
    // below only reliably forces a save for a same-origin blob: URL, not
    // for linking straight to a cross-origin presigned URL.
    const { downloadUrl } = JSON.parse(await blob.text());
    blob = await (await fetch(downloadUrl)).blob();
  }
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename || "document";
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export default api;
