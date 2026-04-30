import { createContext, useContext, useState, useEffect } from 'react';
import api from '../api';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [business, setBusiness] = useState(() => {
    try { return JSON.parse(localStorage.getItem('business')); } catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.get('/auth/me').then(res => {
        setBusiness(res.data.data);
        localStorage.setItem('business', JSON.stringify(res.data.data));
      }).catch(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('business');
        setBusiness(null);
      }).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = (token, businessData) => {
    localStorage.setItem('token', token);
    localStorage.setItem('business', JSON.stringify(businessData));
    setBusiness(businessData);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('business');
    setBusiness(null);
  };

  return (
    <AuthContext.Provider value={{ business, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
