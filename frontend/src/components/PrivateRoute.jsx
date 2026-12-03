import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';

export default function PrivateRoute() {
  const authUser = useAuthStore((s) => s.authUser);
  if (!authUser) {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}
