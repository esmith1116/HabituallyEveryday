const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const TOKEN_KEY = 'token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

async function request(path, { method = 'GET', body, headers = {} } = {}) {
  const token = getToken();

  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Can't reach the server right now — check your connection and try again.");
  }

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json() : null;

  if (!res.ok) {
    const message = data?.error ? capitalize(data.error) : 'Something went wrong on our end — try again in a moment.';
    throw new Error(message);
  }

  return data;
}

export const api = {
  signup: (email, password) => request('/auth/signup', { method: 'POST', body: { email, password } }),
  login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),

  getHabits: () => request('/habits'),
  getHabit: (id) => request(`/habits/${id}`),
  createHabit: (habit) => request('/habits', { method: 'POST', body: habit }),
  updateHabit: (id, habit) => request(`/habits/${id}`, { method: 'PUT', body: habit }),
  deleteHabit: (id) => request(`/habits/${id}`, { method: 'DELETE' }),

  getEntries: (habitId) => request(`/habits/${habitId}/entries`),
  createEntry: (habitId, entry) => request(`/habits/${habitId}/entries`, { method: 'POST', body: entry }),
  updateEntry: (id, entry) => request(`/entries/${id}`, { method: 'PUT', body: entry }),
  deleteEntry: (id) => request(`/entries/${id}`, { method: 'DELETE' }),
};
