import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Gamepad2, Shield, ShieldAlert, Users } from 'lucide-react';
import Navbar from '@/components/Navbar';
import { api } from '@/lib/utils';

export default function AdminPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/users/admin')
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch(() => {
        if (active) setData({ isAdmin: false });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#161512]">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-6 space-y-6">
        <button
          type="button"
          onClick={() => navigate('/menu')}
          className="inline-flex items-center gap-1.5 text-xs text-[#bababa] hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Menu
        </button>

        {loading ? (
          <div className="h-40 rounded-2xl bg-[#262421] animate-pulse" />
        ) : !data?.isAdmin ? (
          <div className="bg-[#262421] border border-[#312e2b] rounded-2xl p-10 text-center max-w-md mx-auto">
            <ShieldAlert className="w-10 h-10 text-red-400 mx-auto mb-3" />
            <h1 className="text-xl font-bold mb-1">Admin Access Required</h1>
            <p className="text-sm text-[#bababa]">
              Your account is not configured in ADMIN_USERNAMES on the server.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2.5">
              <Shield className="w-7 h-7 text-[#81b64c]" />
              <h1 className="text-2xl font-extrabold">Admin Analytics</h1>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="p-5 rounded-2xl bg-[#262421] border border-[#312e2b] flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase font-bold text-[#bababa]">Registered Players</p>
                  <p className="text-3xl font-extrabold mt-1">{data.stats?.totalUsers ?? 0}</p>
                </div>
                <Users className="w-8 h-8 text-[#81b64c]" />
              </div>

              <div className="p-5 rounded-2xl bg-[#262421] border border-[#312e2b] flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase font-bold text-[#bababa]">Completed Games</p>
                  <p className="text-3xl font-extrabold mt-1">{data.stats?.totalGames ?? 0}</p>
                </div>
                <Gamepad2 className="w-8 h-8 text-[#81b64c]" />
              </div>
            </div>

            <div className="bg-[#262421] border border-[#312e2b] rounded-2xl p-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-[#bababa] mb-3">
                Recent Completed Matches
              </h2>
              {!data.recentGames?.length ? (
                <p className="text-xs text-[#bababa]">No completed games recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {data.recentGames.map((g) => (
                    <div
                      key={g._id}
                      className="p-3 rounded-xl bg-[#211f1c] border border-[#312e2b] flex items-center justify-between text-xs"
                    >
                      <span>
                        <strong>{g.whiteUsername}</strong> vs <strong>{g.blackUsername}</strong>
                      </span>
                      <span className="text-[#81b64c] uppercase font-bold">{g.resultType}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
