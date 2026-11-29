import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api',
  headers: {
    Accept: 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('sivca_jwt');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Si enviamos FormData (imágenes), eliminar Content-Type para que Axios genere el boundary multipart
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  } else if (!config.headers['Content-Type']) {
    config.headers['Content-Type'] = 'application/json';
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isAuthRoute = error.config?.url?.includes('/auth/login');
    if (status === 401 && !isAuthRoute) {
      localStorage.removeItem('sivca_jwt');
      localStorage.removeItem('sivca_user');
      if (window.location.pathname.startsWith('/admin')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(err, fallback = 'Ocurrió un error inesperado.') {
  if (err?.response?.status === 413) {
    return 'La imagen supera el tamaño máximo permitido (3 MB).';
  }
  const data = err?.response?.data;
  if (!data) return fallback;
  if (data.errors) {
    const firstKey = Object.keys(data.errors)[0];
    if (firstKey && Array.isArray(data.errors[firstKey])) {
      return data.errors[firstKey][0];
    }
  }
  return data.message || fallback;
}

export default api;
