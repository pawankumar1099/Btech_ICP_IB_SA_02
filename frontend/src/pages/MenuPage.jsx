import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bot, Play, RotateCcw, Shield, Swords, Trophy, User, Users } from 'lucide-react';
import Navbar from '@/components/Navbar';
import { api } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { loadLocalRecovery } from '@/store/chessStore';
import { ChessPieceSvg } from '@/components/chess/ChessPieces';

export default function MenuPage() {
  const authUser = useAuthStore((s) => s.authUser);
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeRecovery, setActiveRecovery] = useState(null);

  useEffect(() => {
    let mounted = true;
    const checkStatus = async () => {
      try {
        const [adminRes, gameRes] = await Promise.all([
          api.get('/users/admin').catch(() => ({ data: { isAdmin: false } })),
          api.get('/users/game/check').catch(() => ({ data: { hasActiveGame: false } })),
        ]);
        if (!mounted) return;
        setIsAdmin(Boolean(adminRes.data?.isAdmin));

        const local = loadLocalRecovery();
        if (local?.roomId) {
          setActiveRecovery(local);
        } else if (gameRes.data?.hasActiveGame && gameRes.data?.game) {
          setActiveRecovery(gameRes.data.game);
        }
      } catch {
        // ignore
      }
    };
    checkStatus();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#161512]">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-8 flex flex-col justify-center">
        {/* Active Game Reconnect Banner */}
        {activeRecovery && (
          <div className="mb-6 p-4 rounded-xl bg-[#262421] border border-[#81b64c]/60 flex flex-wrap items-center justify-between gap-3 shadow-lg">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-[#81b64c]/20 text-[#81b64c] flex items-center justify-center">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold">Active Match Found</p>
                <p className="text-xs text-[#bababa]">
                  Room {activeRecovery.roomId} — resume where you left off.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/game/multiplayer')}
              className="px-4 py-2 rounded-lg bg-[#81b64c] hover:bg-[#95c95e] text-[#161512] text-xs font-bold uppercase tracking-wider"
            >
              Reconnect Now
            </button>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-8 items-center">
          {/* Main Ready to Play Card */}
          <div className="bg-[#262421] border border-[#312e2b] rounded-2xl p-7 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#81b64c]">
                  Welcome, {authUser?.username}
                </p>
                <h1 className="text-3xl font-extrabold mt-1">Ready to Play?</h1>
              </div>
              <div className="text-right px-3 py-1.5 rounded-lg bg-[#211f1c] border border-[#312e2b]">
                <span className="block text-[10px] uppercase font-bold text-[#bababa]">Rapid Elo</span>
                <span className="text-lg font-extrabold text-[#81b64c]">{authUser?.elo ?? 400}</span>
              </div>
            </div>

            <div className="space-y-3">
              <Link
                to="/game/matchmaking"
                className="w-full py-3.5 px-5 rounded-xl bg-[#81b64c] hover:bg-[#95c95e] text-[#161512] font-bold text-base flex items-center justify-between shadow-lg transition"
              >
                <span className="flex items-center gap-3">
                  <Play className="w-5 h-5 fill-current" /> Play Now (Matchmaking)
                </span>
                <span className="text-xs uppercase font-extrabold px-2 py-0.5 rounded bg-[#161512]/15">
                  Rated
                </span>
              </Link>

              <Link
                to="/ai"
                className="w-full py-3.5 px-5 rounded-xl bg-[#211f1c] hover:bg-[#312e2b] border border-[#3d3a35] text-white font-semibold text-base flex items-center justify-between transition"
              >
                <span className="flex items-center gap-3">
                  <Bot className="w-5 h-5 text-[#81b64c]" /> Play vs AI (Solo)
                </span>
                <span className="text-xs text-[#bababa]">6 Levels · No Friends Needed</span>
              </Link>

              <Link
                to="/game/local"
                className="w-full py-3 px-5 rounded-xl bg-[#211f1c] hover:bg-[#312e2b] border border-[#312e2b] text-[#bababa] hover:text-white font-semibold text-sm flex items-center justify-between transition"
              >
                <span className="flex items-center gap-3">
                  <Users className="w-4 h-4 text-[#81b64c]" /> Pass &amp; Play (Offline 2P)
                </span>
                <span className="text-xs text-[#bababa]">Same Device</span>
              </Link>

              <Link
                to="/friends/invite"
                className="w-full py-3.5 px-5 rounded-xl bg-[#211f1c] hover:bg-[#312e2b] border border-[#3d3a35] text-white font-semibold text-base flex items-center justify-between transition"
              >
                <span className="flex items-center gap-3">
                  <Swords className="w-5 h-5 text-[#81b64c]" /> Invite Friends
                </span>
                <span className="text-xs text-[#bababa]">Social & Challenges</span>
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-6 pt-5 border-t border-[#312e2b]">
              <Link
                to="/profile"
                className="p-3 rounded-lg bg-[#211f1c] hover:bg-[#312e2b] border border-[#312e2b] flex items-center gap-2 text-xs font-semibold text-[#bababa] hover:text-white transition"
              >
                <User className="w-4 h-4 text-[#81b64c]" /> Profile
              </Link>
              <Link
                to="/leaderboard"
                className="p-3 rounded-lg bg-[#211f1c] hover:bg-[#312e2b] border border-[#312e2b] flex items-center gap-2 text-xs font-semibold text-[#bababa] hover:text-white transition"
              >
                <Trophy className="w-4 h-4 text-[#81b64c]" /> Leaderboard
              </Link>
              <Link
                to="/friends/invite"
                className="p-3 rounded-lg bg-[#211f1c] hover:bg-[#312e2b] border border-[#312e2b] flex items-center gap-2 text-xs font-semibold text-[#bababa] hover:text-white transition"
              >
                <Users className="w-4 h-4 text-[#81b64c]" /> Friends
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="col-span-2 sm:col-span-3 p-3 rounded-lg bg-[#81b64c]/15 hover:bg-[#81b64c]/25 border border-[#81b64c]/40 flex items-center justify-center gap-2 text-xs font-bold text-[#81b64c] transition"
                >
                  <Shield className="w-4 h-4" /> Open Admin Analytics Dashboard
                </Link>
              )}
            </div>
          </div>

          {/* Desktop Chess Illustration Panel */}
          <div className="hidden md:flex flex-col items-center justify-center p-8 rounded-2xl bg-[#211f1c] border border-[#312e2b] text-center">
            <div className="w-44 h-44 rounded-full bg-[#262421] border-2 border-[#3d3a35] flex items-center justify-center gap-2 p-6 mb-5 shadow-inner">
              <ChessPieceSvg type="k" color="white" className="w-20 h-20 -mr-4" />
              <ChessPieceSvg type="q" color="black" className="w-20 h-20 -ml-4" />
            </div>
            <h2 className="text-xl font-bold mb-2">Sharpen Every Endgame</h2>
            <p className="text-sm text-[#bababa] max-w-xs">
              Every win and loss updates your rapid Elo rating. Track your progress and challenge
              friends in real time.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
