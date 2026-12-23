import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getAdminSession } from '../../services/adminAuth.js';

export default function ProtectedAdminRoute({ children }) {
  const location = useLocation();
  const session = getAdminSession();

  if (!session || session.role !== 'admin') {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return children ? children : <Outlet />;
}
