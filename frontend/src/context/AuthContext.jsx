import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api.js';

const AuthContext = createContext(null);
const TOKEN_KEY = 'mern_auth_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);

    if (!token) return undefined;

    let active = true;

    // Revalidate a saved token with the API before treating the session as signed in.
    api
      .get('/auth/me')
      .then(({ data }) => {
        if (active) setUser(data.data);
      })
      .catch(() => {
        // A saved token that the server rejects cannot keep a local signed-in session.
        localStorage.removeItem(TOKEN_KEY);
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      // Avoid applying the pending request result after the provider has unmounted.
      active = false;
    };
  }, []);

  async function login(credentials) {
    const { data } = await api.post('/auth/login', credentials);
    // Keep the token across page refreshes; the API client sends it on protected requests.
    localStorage.setItem(TOKEN_KEY, data.data.token);
    setUser({
      id: data.data.id,
      first_name: data.data.first_name,
      last_name: data.data.last_name,
      email: data.data.email,
      role: data.data.role,
    });
    return data.data;
  }

  function logout() {
    // Clearing both values makes protected pages redirect to login.
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }

  const updateUser = useCallback((updatedUser) => {
    // Merge profile responses so fields not returned by the update remain available.
    setUser((currentUser) =>
      currentUser ? { ...currentUser, ...updatedUser } : updatedUser,
    );
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}
