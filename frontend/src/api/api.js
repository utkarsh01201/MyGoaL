const API_BASE = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : (import.meta.env.DEV ? 'http://localhost:5000/api' : '/api');

const getHeaders = (token) => ({
  'Content-Type': 'application/json',
  ...(token && { Authorization: `Bearer ${token}` })
});

export const api = {
  register: async (data) => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  login: async (data) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },

  getUsers: async (token) => {
    const res = await fetch(`${API_BASE}/users`, { headers: getHeaders(token) });
    return res.json();
  },

  getMessages: async (token, roomId) => {
    const res = await fetch(`${API_BASE}/messages/${roomId}`, { headers: getHeaders(token) });
    return res.json();
  },

  updateProfile: async (token, data) => {
    const res = await fetch(`${API_BASE}/rooms/profile`, {
      method: 'PUT',
      headers: getHeaders(token),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  createRoom: async (token, data) => {
    const res = await fetch(`${API_BASE}/rooms`, {
      method: 'POST',
      headers: getHeaders(token),
      body: JSON.stringify(data)
    });
    return res.json();
  },

  getRooms: async (token) => {
    const res = await fetch(`${API_BASE}/rooms`, { headers: getHeaders(token) });
    return res.json();
  }
};
