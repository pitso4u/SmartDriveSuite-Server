const SERVER_PORT = 3003;
const SERVER_STORAGE_KEY = 'smartdriveClientServer';

export function getStoredServer() {
  return localStorage.getItem(SERVER_STORAGE_KEY) || '';
}

export function setStoredServer(value) {
  const normalized = value.trim().replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (!normalized) {
    localStorage.removeItem(SERVER_STORAGE_KEY);
    return '';
  }
  localStorage.setItem(SERVER_STORAGE_KEY, normalized);
  return normalized;
}

export function getAPIBaseURL() {
  const envServer = import.meta.env.VITE_SERVER_IP;
  const storedServer = getStoredServer();

  if (storedServer) {
    const hasPort = storedServer.includes(':');
    return `http://${storedServer}${hasPort ? '' : `:${SERVER_PORT}`}/api`;
  }

  if (envServer) {
    const clean = envServer.replace(/^https?:\/\//, '').replace(/\/$/, '');
    const hasPort = clean.includes(':');
    return `http://${clean}${hasPort ? '' : `:${SERVER_PORT}`}/api`;
  }

  return '/api';
}

async function request(path, options = {}) {
  const response = await fetch(`${getAPIBaseURL()}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data?.message || data?.errorMessage || `Request failed (${response.status})`);
  }

  return data;
}

export const api = {
  login: ({ username, password, deviceId }) =>
    request('/learners/authenticate', {
      method: 'POST',
      body: JSON.stringify({ username, password, deviceId }),
    }),
  getQuestions: (type) => request(`/questions/${type}`),
  getProgressForLearner: (learnerId) => request(`/progress-tracking/learner/${learnerId}`),
  saveProgress: (payload) =>
    request('/progress-tracking', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
