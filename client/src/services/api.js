import { API_BASE_URL } from '../config/apiConfig';

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
  } catch (networkErr) {
    const err = new Error(
      `Unable to reach backend server (${API_BASE_URL}). If hosted on Render free tier, it may be waking up—please retry.`
    );
    err.isNetworkError = true;
    err.cause = networkErr;
    throw err;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  health: () => request('/health'),
  bootstrap: () => request('/bootstrap'),
  sync: (payload) =>
    request('/sync', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  createItem: (item) =>
    request('/items', {
      method: 'POST',
      body: JSON.stringify(item),
    }),
  updateItemStatus: (id, status) =>
    request(`/items/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteItem: (id) =>
    request(`/items/${id}`, {
      method: 'DELETE',
    }),
  runMatching: () =>
    request('/matches/run', {
      method: 'POST',
    }),
  verifyMatchAnswers: (id, answers) =>
    request(`/matches/${id}/verify`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    }),
  updateMatchStatus: (id, status) =>
    request(`/matches/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  getAgentActivity: () => request('/agents/activity'),
  markNotificationsRead: (payload) =>
    request('/agents/notifications/read', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  testWorkflowFailure: () =>
    request('/agents/test-failure', {
      method: 'POST',
    }),
  resetDemo: () =>
    request('/agents/reset', {
      method: 'POST',
    }),
};
