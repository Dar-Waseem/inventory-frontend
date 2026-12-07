// Every request to the Go API goes through api(). It adds the login token,
// turns error responses into exceptions with the server's message, and tells
// the app to log out when the server says the token is no longer valid.

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8080").replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

let unauthorizedHandler = () => {};

// The auth provider registers what happens on a 401: log out.
export function onUnauthorized(handler) {
  unauthorizedHandler = handler;
}

// signal lets TanStack Query cancel a request whose answer is no longer needed.
export async function api(path, { method = "GET", body, signal, skipAuthRedirect = false } = {}) {
  // A FormData body (a file upload) sets its own multipart Content-Type.
  const isForm = body instanceof FormData;
  const headers = isForm ? {} : { "Content-Type": "application/json" };
  const token = localStorage.getItem("token");
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(API_URL + path, {
      method,
      headers,
      body: body === undefined || isForm ? body : JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err; // cancelled on purpose, not a network problem
    throw new ApiError("Can't reach the server. Check your internet connection and try again.", 0);
  }

  if (res.status === 401 && !skipAuthRedirect) unauthorizedHandler();

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(data?.error ?? `Request failed (${res.status})`, res.status);
  return data;
}

// query({ q: "mouse", page: 2, category_id: "" }) → "?q=mouse&page=2"
export function query(params) {
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== "" && value !== null && value !== undefined) q.set(key, value);
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}
