import React from 'react';
import AdminNav from './AdminNav.jsx';
import { useAuth } from '../context/AuthContext';
import { Navigate, Outlet } from 'react-router-dom';
import { useLoginState } from '../utils/useLoginState.js';

const AdminRoute = () => {
  const { isAuthenticated, user, loading } = useAuth();
  const loginState = useLoginState();

  if (loading) return <div className="container">Checking access…</div>;

  if (isAuthenticated && user?.role === 'admin') {
    return <><AdminNav /><Outlet /></>;
  }
  if (isAuthenticated && user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }
  return <Navigate to="/login" state={loginState} replace />;
};

export default AdminRoute;
