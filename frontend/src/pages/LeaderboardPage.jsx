import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Medal, Trophy } from 'lucide-react';
import toast from 'react-hot-toast';
import Navbar from '@/components/Navbar';
import { api } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

export default function LeaderboardPage() {
  const navigate = useNavigate();
  const authUser = useAuthStore((s) => s.authUser);
  const [players, setPlayers] = useState([]);
  const [currentUserRank, setCurrentUserRank] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/users/leaderboard');
        if (!active) return;
        setPlayers(data.leaderboard || []);
        setCurrentUserRank(data.currentUserRank || null);
      } catch {
        toast.error('Failed to load leaderboard');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const medalColor = (idx) => {
    if (idx === 0) return 'text-amber-400';
    if (idx === 1) return 'text-slate-300';
    if (idx === 2) return 'text-amber-600';
    return 'text-[#bababa]';
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#161512]">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('/menu')}
            className="inline-flex items-center gap-1.5 text-xs text-[#bababa] hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Menu
          </button>
        </div>

        <div className="text-center">
          <Trophy className="w-10 h-10 text-[#81b64c] mx-auto mb-2" />
          <h1 className="text-3xl font-extrabold">Leaderboard</h1>
          <p className="text-xs text-[#bababa] mt-1">Top ranked players by Rapid Elo rating</p>
        </div>

        {/* Current User Rank Card */}
        <div className="p-4 rounded-2xl bg-[#262421] border border-[#81b64c]/50 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#81b64c]">
              Your Current Standing
            </p>
            <p className="text-lg font-extrabold">{authUser?.username}</p>
          </div>
          <div className="flex items-center gap-6 text-right">
            <div>
              <span className="block text-[10px] uppercase text-[#bababa]">Rank</span>
              <span className="text-lg font-extrabold text-white">
                {currentUserRank ? `#${currentUserRank}` : '—'}
              </span>
            </div>
            <div>
              <span className="block text-[10px] uppercase text-[#bababa]">Elo</span>
              <span className="text-lg font-extrabold text-[#81b64c]">{authUser?.elo ?? 400}</span>
            </div>
          </div>
        </div>

        {/* Ranked Table */}
        <div className="bg-[#262421] border border-[#312e2b] rounded-2xl overflow-hidden">
          {loading ? (
            <div className="p-6 space-y-2">
              {[1, 2, 3, 4, 5].map((n) => (
                <div key={n} className="h-12 rounded-lg bg-[#211f1c] animate-pulse" />
              ))}
            </div>
          ) : players.length === 0 ? (
            <p className="p-8 text-center text-sm text-[#bababa]">No ranked players yet.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-[#211f1c] border-b border-[#312e2b] text-[11px] uppercase tracking-wider text-[#bababa]">
                <tr>
                  <th className="py-3 px-4">Rank</th>
                  <th className="py-3 px-4">Player</th>
                  <th className="py-3 px-4 text-center hidden sm:table-cell">W / L / D</th>
                  <th className="py-3 px-4 text-right">Elo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#312e2b]">
                {players.map((p, idx) => {
                  const isMe = String(p._id) === String(authUser?._id);
                  return (
                    <tr
                      key={p._id}
                      className={isMe ? 'bg-[#81b64c]/15' : 'hover:bg-[#211f1c]/60 transition'}
                    >
                      <td className="py-3 px-4 font-bold">
                        <span className="inline-flex items-center gap-1.5">
                          {idx < 3 ? (
                            <Medal className={`w-4 h-4 ${medalColor(idx)}`} />
                          ) : (
                            <span className="w-4 text-center text-xs text-[#bababa]">#{idx + 1}</span>
                          )}
                          {idx < 3 && <span className={medalColor(idx)}>#{idx + 1}</span>}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold">
                        {p.username}
                        {isMe && (
                          <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-[#81b64c] text-[#161512] font-extrabold">
                            YOU
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center text-xs text-[#bababa] hidden sm:table-cell">
                        {p.rapid?.win || 0} / {p.rapid?.loss || 0} / {p.rapid?.draw || 0}
                      </td>
                      <td className="py-3 px-4 text-right font-extrabold text-[#81b64c]">
                        {p.elo}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
