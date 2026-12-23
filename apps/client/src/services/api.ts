
import axios from 'axios';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  organizationId: string;
  role: 'employee' | 'agent' | 'admin';
  isActive: boolean;
}

export interface AuthOrganization {
  id: string;
  name: string;
  slug: string;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
  organization: AuthOrganization;
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const storedAuth = localStorage.getItem('auth');

  if (storedAuth) {
    try {
      const session = JSON.parse(storedAuth) as AuthSession;

      if (session.token) {
        config.headers.Authorization = `Bearer ${session.token}`;
      }
    } catch {
      localStorage.removeItem('auth');
    }
  }

  return config;
});

export default api;
