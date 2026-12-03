import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useSettingStore } from '@/store/settingStore';
import { SocketProvider } from '@/context/SocketContext';

export default function RootLayout() {
  const authUser = useAuthStore((s) => s.authUser);
  const isCheckingAuth = useAuthStore((s) => s.isCheckingAuth);
  const checkAuth = useAuthStore((s) => s.checkAuth);
  const fetchSettings = useSettingStore((s) => s.fetchSettings);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (authUser?._id) {
      fetchSettings();
    }
  }, [authUser?._id, fetchSettings]);

  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-[#161512] text-white flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-[#81b64c]" />
        <p className="text-sm text-[#bababa] tracking-wide">Loading ChessNerds...</p>
      </div>
    );
  }

  return (
    <SocketProvider>
      <div className="min-h-screen bg-[#161512] text-white">
        <Outlet />
      </div>
    </SocketProvider>
  );
}
