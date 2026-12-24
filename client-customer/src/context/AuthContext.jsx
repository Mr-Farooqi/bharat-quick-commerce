import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api';

const AuthContext = createContext();

const readInitialCustomerToken = () => {
  try {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash || '';
      const match = hash.match(/adminLoginToken=([^&]+)/);
      if (match && match[1]) {
        const incoming = decodeURIComponent(match[1]);
        localStorage.setItem('blinkit_customer_token', incoming);
        localStorage.removeItem('blinkit_customer_user');
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        return incoming;
      }
    }
  } catch {}
  return localStorage.getItem('blinkit_customer_token') || null;
};

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(readInitialCustomerToken);
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('blinkit_customer_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(true);

  const fetchUser = async () => {
    if (token) {
      try {
        const res = await api.get('/auth/me');
        if (res.data.user) {
          setUser(res.data.user);
          localStorage.setItem('blinkit_customer_user', JSON.stringify(res.data.user));
        }
      } catch (err) {
        logout();
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchUser();
  }, [token]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', {
      email,
      password,
      requestedRole: 'customer',
    });

    if (res.data.success) {
      setToken(res.data.token);
      setUser(res.data.user);
      localStorage.setItem('blinkit_customer_token', res.data.token);
      localStorage.setItem('blinkit_customer_user', JSON.stringify(res.data.user));
      return res.data;
    }
  };

  const register = async (name, email, password, phone, referralCode = '') => {
    const res = await api.post('/auth/register', {
      name,
      email,
      password,
      phone,
      referralCode,
      role: 'customer',
    });

    if (res.data.success) {
      setToken(res.data.token);
      setUser(res.data.user);
      localStorage.setItem('blinkit_customer_token', res.data.token);
      localStorage.setItem('blinkit_customer_user', JSON.stringify(res.data.user));
      return res.data;
    }
  };

  const addAddress = async (addressData) => {
    const res = await api.post('/auth/addresses', addressData);
    if (res.data.success) {
      setUser((prev) => {
        const updated = { ...prev, addresses: res.data.addresses };
        localStorage.setItem('blinkit_customer_user', JSON.stringify(updated));
        return updated;
      });
    }
    return res.data;
  };

  const updateProfile = async (profileData) => {
    const res = await api.put('/auth/profile', profileData);
    if (res.data.success && res.data.user) {
      setUser(res.data.user);
      localStorage.setItem('blinkit_customer_user', JSON.stringify(res.data.user));
    }
    return res.data;
  };

  const deleteAddress = async (addressId) => {
    const res = await api.delete(`/auth/addresses/${addressId}`);
    if (res.data.success) {
      setUser((prev) => {
        const updated = { ...prev, addresses: res.data.addresses };
        localStorage.setItem('blinkit_customer_user', JSON.stringify(updated));
        return updated;
      });
    }
    return res.data;
  };

  const completeAuthSession = (data) => {
    if (data?.success && data?.token && data?.user) {
      setToken(data.token);
      setUser(data.user);
      localStorage.setItem('blinkit_customer_token', data.token);
      localStorage.setItem('blinkit_customer_user', JSON.stringify(data.user));
    }
    return data;
  };

  const requestCustomerEmailOtp = async (phone) => {
    const res = await api.post('/auth/customer-otp/request', { phone });
    return res.data;
  };

  const requestCustomerSignupEmailOtp = async ({ phone, name, email, password, referralCode = '' }) => {
    const res = await api.post('/auth/customer-otp/register-request', {
      phone,
      name,
      email,
      password,
      referralCode,
    });
    return res.data;
  };

  const verifyCustomerEmailOtp = async ({ phone, otp }) => {
    const res = await api.post('/auth/customer-otp/verify', { phone, otp });
    return completeAuthSession(res.data);
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('blinkit_customer_token');
    localStorage.removeItem('blinkit_customer_user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        register,
        requestCustomerEmailOtp,
        requestCustomerSignupEmailOtp,
        verifyCustomerEmailOtp,
        updateProfile,
        addAddress,
        deleteAddress,
        logout,
        refreshUser: fetchUser,
        loading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
