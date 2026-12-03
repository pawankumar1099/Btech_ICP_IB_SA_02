import { useEffect, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { Calendar, Edit3, Loader2, Trophy } from 'lucide-react';
import toast from 'react-hot-toast';
import Navbar from '@/components/Navbar';
import { api } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler);

export default function ProfilePage() {
  const authUser = useAuthStore((s) => s.authUser);
  const setAuthUser = useAuthStore((s) => s.setAuthUser);

  const [profile, setProfile] = useState(null);
  const [games, setGames] = useState([]);
  const [eloTimeline, setEloTimeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ username: '', email: '', currentPassword: '', newPassword: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const loadProfile = async () => {
      setLoading(true);
      try {
        const [profRes, histRes] = await Promise.all([
          api.get('/users/profile'),
          api.get('/users/gameHistory'),
        ]);
        if (!active) return;
        const userDoc = profRes.data?.user || authUser;
        setProfile(userDoc);
        setGames(profRes.data?.games || []);
        setEloTimeline(histRes.data?.eloTimeline || []);
        setForm({
          username: userDoc?.username || '',
          email: userDoc?.email || '',
          currentPassword: '',
          newPassword: '',
        });
      } catch {
        toast.error('Failed to load profile');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadProfile();
    return () => {
      active = false;
    };
  }, [authUser]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { username: form.username, email: form.email };
      if (form.newPassword) {
        payload.currentPassword = form.currentPassword;
        payload.newPassword = form.newPassword;
      }
      const { data } = await api.put('/users/edit/profile', payload);
      setProfile(data);
      setAuthUser(data);
      setEditing(false);
      setForm((f) => ({ ...f, currentPassword: '', newPassword: '' }));
      toast.success('Profile updated');
    } catch (error) {
      toast.error(error.response?.data?.error || 'Update failed');
    } finally {
      setSaving(false);
    }
  };

  const chartData = {
    labels: eloTimeline.length
      ? eloTimeline.map((_, i) => `G${i + 1}`)
      : ['Start'],
    datasets: [
      {
        label: 'Rapid Elo',
        data: eloTimeline.length ? eloTimeline.map((t) => t.elo) : [profile?.elo || 400],
        borderColor: '#81b64c',
        backgroundColor: 'rgba(129, 182, 76, 0.16)',
        fill: true,
        tension: 0.3,
      },
    ],
  };

  const rapid = profile?.rapid || { win: 0, loss: 0, draw: 0 };
  const vsAI = profile?.vsAI || { win: 0, loss: 0, draw: 0 };

  return (
    <div className="min-h-screen flex flex-col bg-[#161512]">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 grid lg:grid-cols-[320px_1fr] gap-6">
        {/* Left Sidebar: User Card */}
        <aside className="space-y-4">
          <div className="bg-[#262421] border border-[#312e2b] rounded-2xl p-6">
            <div className="flex items-center gap-4 mb-5">
              <div className="w-16 h-16 rounded-2xl bg-[#81b64c]/20 border border-[#81b64c] flex items-center justify-center text-xl font-extrabold text-[#81b64c]">
                {(profile?.username || authUser?.username || 'P').slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h1 className="text-xl font-extrabold">{profile?.username || authUser?.username}</h1>
                <p className="text-xs text-[#bababa]">{profile?.email}</p>
                <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[#211f1c] border border-[#3d3a35] text-xs font-bold text-[#81b64c]">
                  {profile?.elo ?? 400} Elo
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center mb-5">
              <div className="p-2.5 rounded-lg bg-[#211f1c] border border-[#312e2b]">
                <span className="block text-lg font-extrabold text-[#81b64c]">{rapid.win}</span>
                <span className="text-[10px] uppercase font-bold text-[#bababa]">Wins</span>
              </div>
              <div className="p-2.5 rounded-lg bg-[#211f1c] border border-[#312e2b]">
                <span className="block text-lg font-extrabold text-red-400">{rapid.loss}</span>
                <span className="text-[10px] uppercase font-bold text-[#bababa]">Losses</span>
              </div>
              <div className="p-2.5 rounded-lg bg-[#211f1c] border border-[#312e2b]">
                <span className="block text-lg font-extrabold text-[#bababa]">{rapid.draw}</span>
                <span className="text-[10px] uppercase font-bold text-[#bababa]">Draws</span>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-[#211f1c] border border-[#312e2b] flex items-center justify-between text-xs mb-5">
              <span className="text-[#bababa] font-semibold">vs AI Record (Unrated)</span>
              <span className="font-mono font-bold text-white">
                {vsAI.win}W / {vsAI.loss}L / {vsAI.draw}D
              </span>
            </div>

            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className="w-full py-2 rounded-lg bg-[#211f1c] hover:bg-[#312e2b] border border-[#3d3a35] text-xs font-semibold flex items-center justify-center gap-1.5"
            >
              <Edit3 className="w-3.5 h-3.5 text-[#81b64c]" /> {editing ? 'Cancel Edit' : 'Edit Profile'}
            </button>

            {editing && (
              <form onSubmit={handleSaveProfile} className="mt-4 pt-4 border-t border-[#312e2b] space-y-3">
                <input
                  type="text"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                  placeholder="Username"
                  className="w-full px-3 py-2 rounded-lg bg-[#161512] border border-[#3d3a35] text-xs"
                />
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Email"
                  className="w-full px-3 py-2 rounded-lg bg-[#161512] border border-[#3d3a35] text-xs"
                />
                <input
                  type="password"
                  value={form.currentPassword}
                  onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
                  placeholder="Current password (optional)"
                  className="w-full px-3 py-2 rounded-lg bg-[#161512] border border-[#3d3a35] text-xs"
                />
                <input
                  type="password"
                  value={form.newPassword}
                  onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                  placeholder="New password (optional)"
                  className="w-full px-3 py-2 rounded-lg bg-[#161512] border border-[#3d3a35] text-xs"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-2 rounded-lg bg-[#81b64c] text-[#161512] text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Changes
                </button>
              </form>
            )}
          </div>
        </aside>

        {/* Main Section: Elo Chart + Games */}
        <section className="space-y-6">
          <div className="bg-[#262421] border border-[#312e2b] rounded-2xl p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#bababa] mb-4">
              Rating Progression
            </h2>
            <div className="h-52">
              <Line
                data={chartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: {
                    x: { grid: { color: '#312e2b' }, ticks: { color: '#bababa' } },
                    y: { grid: { color: '#312e2b' }, ticks: { color: '#bababa' } },
                  },
                }}
              />
            </div>
          </div>

          <div className="bg-[#262421] border border-[#312e2b] rounded-2xl p-5">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#bababa] mb-4 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#81b64c]" /> Recent Games ({games.length})
            </h2>

            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="h-14 rounded-xl bg-[#211f1c] animate-pulse" />
                ))}
              </div>
            ) : games.length === 0 ? (
              <p className="text-sm text-[#bababa] text-center py-10 border border-dashed border-[#312e2b] rounded-xl">
                No completed games yet. Play a match to see your history!
              </p>
            ) : (
              <div className="space-y-2.5">
                {games.map((g) => {
                  const isWhite = g.white && String(g.white) === String(profile?._id);
                  const opponentName = isWhite ? g.blackUsername : g.whiteUsername;
                  const eloAfter = isWhite ? g.whiteRatingAfter : g.blackRatingAfter;
                  const eloBefore = isWhite ? g.whiteRatingBefore : g.blackRatingBefore;
                  const delta = eloAfter - eloBefore;
                  const didWin = g.won && String(g.won) === String(profile?._id);
                  const isDraw = !g.won;

                  return (
                    <div
                      key={g._id}
                      className="p-3.5 rounded-xl bg-[#211f1c] border border-[#312e2b] flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-bold">
                          vs {opponentName || 'Opponent'}{' '}
                          <span className="text-xs font-normal text-[#bababa]">
                            ({isWhite ? 'White' : 'Black'} · {g.resultType}
                            {g.isAiGame ? ' · Unrated AI' : ''})
                          </span>
                        </p>
                        <p className="text-xs text-[#bababa] flex items-center gap-1 mt-0.5">
                          <Calendar className="w-3 h-3" />
                          {new Date(g.createdAt).toLocaleDateString()}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 text-right">
                        {!g.isAiGame && (
                          <span className="text-xs font-mono text-[#bababa]">{eloAfter} Elo</span>
                        )}
                        <span
                          className={`px-2.5 py-1 rounded text-xs font-bold ${
                            isDraw
                              ? 'bg-[#312e2b] text-[#bababa]'
                              : didWin
                              ? 'bg-[#81b64c]/20 text-[#81b64c]'
                              : 'bg-red-500/20 text-red-400'
                          }`}
                        >
                          {isDraw ? 'Draw' : didWin ? 'Win' : 'Loss'}
                          {!g.isAiGame ? ` (${delta >= 0 ? `+${delta}` : delta})` : ''}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
