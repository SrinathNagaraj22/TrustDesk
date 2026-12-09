import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import {
  apiClient,
  getAuthToken,
  setAuthToken,
} from '@/src/api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(async () => {
    try {
      if (getAuthToken()) {
        await apiClient.post('/api/auth/logout');
      }
    } catch {
      // Clear local session even if server is unreachable
    } finally {
      setAuthToken(null);
      setUser(null);
    }
  }, []);

  const login = useCallback(async (email, password) => {
    const response = await apiClient.post('/api/auth/login', {
      email,
      password,
    });

    setAuthToken(response.data.token);

    setUser({
      email: response.data.email,
      role: response.data.role,
    });

    return response.data;
  }, []);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      const token = getAuthToken();

      if (!token) {
        if (active) setLoading(false);
        return;
      }

      try {
        const response = await apiClient.get('/api/auth/me');

        if (active) {
          setUser(response.data);
        }
      } catch {
        setAuthToken(null);

        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    restoreSession();

    const handleUnauthorized = () => {
      setAuthToken(null);
      setUser(null);
    };

    window.addEventListener(
      'trustdesk:unauthorized',
      handleUnauthorized
    );

    return () => {
      active = false;

      window.removeEventListener(
        'trustdesk:unauthorized',
        handleUnauthorized
      );
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
}