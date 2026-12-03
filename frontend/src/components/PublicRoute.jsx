import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';

export default function PublicRoute() {
  const authUser = useAuthStore((s) => s.authUser);
  if (authUser) {
    return <Navigate to="/menu" replace />;
  }
  return <Outlet />;
}
