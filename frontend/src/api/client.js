export const API_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:3000').replace(/\/$/, '')

async function request(path, options = {}) {
  const token = localStorage.getItem('kohra_token')
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  }
  const resp = await fetch(`${API_URL}${path}`, { ...options, headers })
  const data = await resp.json().catch(() => ({}))
  if (!resp.ok) {
    throw new Error(data.error || `Request failed (${resp.status})`)
  }
  return data
}

export const api = {
  health: () => request('/health'),
  citiesWeather: (limit = 5) => request(`/weather/cities?limit=${limit}`),
  geocode: (q) => request(`/geocode?q=${encodeURIComponent(q)}`),
  dashboard: () => request('/dashboard'),
  createPlan: (payload) =>
    request('/plan', { method: 'POST', body: JSON.stringify(payload) }),
  getPlan: (planId) => request(`/plan/${planId}`),
  listPlans: () => request('/plans'),
  deletePlan: (planId) => request(`/plan/${planId}`, { method: 'DELETE' }),
  triggerNudge: (planId) => request(`/plan/${planId}/nudge`, { method: 'POST', body: '{}' }),
  signup: (payload) =>
    request('/auth/signup', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  listAlerts: () => request('/alerts'),
  markAlertRead: (alertId) => request(`/alerts/${alertId}/read`, { method: 'POST', body: '{}' }),
  listCheckins: () => request('/checkins'),
  postCheckin: (payload) =>
    request('/checkins', { method: 'POST', body: JSON.stringify(payload) }),
  resetLocalData: () => request('/settings/reset', { method: 'POST', body: '{}' }),
  departureFinder: (payload) =>
    request('/departure-finder', { method: 'POST', body: JSON.stringify(payload) }),
  fleetDispatch: (payload) =>
    request('/fleet', { method: 'POST', body: JSON.stringify(payload) }),
  askAssistant: (payload) =>
    request('/assistant', { method: 'POST', body: JSON.stringify(payload) }),
}
