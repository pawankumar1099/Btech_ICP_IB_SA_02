import { Link } from 'react-router-dom';
import { Crown, Home } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';

export default function NotFoundPage() {
  const authUser = useAuthStore((s) => s.authUser);

  return (
    <div className="min-h-screen bg-[#161512] text-white flex items-center justify-center p-4">
      <div className="bg-[#262421] border border-[#312e2b] rounded-2xl p-8 max-w-md w-full text-center shadow-2xl">
        <div className="w-14 h-14 rounded-2xl bg-[#81b64c]/15 text-[#81b64c] flex items-center justify-center mx-auto mb-4">
          <Crown className="w-7 h-7" />
        </div>
        <h1 className="text-4xl font-extrabold mb-2">404</h1>
        <p className="text-sm text-[#bababa] mb-6">
          That square isn&apos;t on the board. Let&apos;s get you back to ChessNerds.
        </p>
        <Link
          to={authUser ? '/menu' : '/'}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#81b64c] hover:bg-[#95c95e] text-[#161512] font-bold text-sm transition"
        >
          <Home className="w-4 h-4" />
          {authUser ? 'Return to Menu' : 'Return Home'}
        </Link>
      </div>
    </div>
  );
}
