import axios from 'axios';

// Default to backend on port 8000
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to automatically add authorization headers
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle auth failures globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Clear token and redirect to login if session expires
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (userData) => api.post('/api/auth/register', userData),
  login: (credentials) => api.post('/api/auth/login', credentials),
  getMe: () => api.get('/api/auth/me'),
};

export const documentAPI = {
  upload: (formData) => api.post('/api/documents/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }),
  list: () => api.get('/api/documents/'),
  getDetails: (id) => api.get(`/api/documents/${id}`),
  delete: (id) => api.delete(`/api/documents/${id}`),
};

export const analysisAPI = {
  analyze: (docId) => api.post(`/api/analysis/${docId}/analyze`),
  getAnalysis: (docId) => api.get(`/api/analysis/${docId}`),
  chat: (docId, question) => api.post(`/api/analysis/${docId}/chat`, { document_id: docId, question }),
  getChatHistory: (docId) => api.get(`/api/analysis/${docId}/chat-history`),
  getReportUrl: (docId) => `${API_URL}/api/analysis/${docId}/report`,
};

export const adminAPI = {
  listUsers: () => api.get('/api/admin/users'),
  updateRole: (userId, role) => api.put(`/api/admin/users/${userId}/role`, { role }),
  deleteUser: (userId) => api.delete(`/api/admin/users/${userId}`),
  listAllDocuments: () => api.get('/api/admin/documents'),
  getStats: () => api.get('/api/admin/stats'),
};

export default api;
