/**
 * Base API client for the Insurance Intelligence Engine.
 * All requests use credentials: "include" so session cookies are sent automatically.
 * The Vite dev proxy forwards /api/** to http://localhost:8000.
 */

const BASE_URL = '/api/v1';

async function request(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    // Try to parse a FastAPI detail message
    let detail = `HTTP ${response.status}`;
    try {
      const data = await response.json();
      detail = data.detail || detail;
    } catch (_) {
      // ignore parse failures
    }
    const err = new Error(detail);
    err.status = response.status;
    throw err;
  }

  return response.json();
}

export const get = (path, params) => {
  const url = params
    ? `${path}?${new URLSearchParams(params).toString()}`
    : path;
  return request(url, { method: 'GET' });
};

export const post = (path, body) =>
  request(path, {
    method: 'POST',
    body: JSON.stringify(body),
  });

export const del = (path, params) => {
  const url = params
    ? `${path}?${new URLSearchParams(params).toString()}`
    : path;
  return request(url, { method: 'DELETE' });
};
