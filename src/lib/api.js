const API_URL = import.meta.env.VITE_API_URL;
const TOKEN_KEY = "daftarToken";

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function apiFetch(path, options = {}) {
  const headers = { ...options.headers };
  const token = localStorage.getItem(TOKEN_KEY);

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new Error("Could not reach the server");
  }

  const data = await res.json().catch(() => null);

  if (res.status === 401) {
    clearToken();
    window.dispatchEvent(new Event("daftar:signed-out"));
  }

  if (!res.ok) {
    const error = new Error(data?.message || "Something went wrong");
    error.status = res.status;
    throw error;
  }

  return data;
}
