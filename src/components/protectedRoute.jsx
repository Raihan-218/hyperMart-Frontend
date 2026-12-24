import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLoginState } from '../utils/useLoginState.js';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const loginState = useLoginState();

  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" state={loginState} replace />;

  return children;
};

export default ProtectedRoute;
