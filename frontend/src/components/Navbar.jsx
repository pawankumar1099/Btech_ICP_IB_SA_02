import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bot, Crown, LogOut, Menu, Settings, Trophy, Users, X, Home, User, Shield } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useNotificationStore } from '@/store/socialStore';
import SettingsModal from './SettingsModal';

export default function Navbar() {
  const authUser = useAuthStore((s) => s.authUser);
  const logout = useAuthStore((s) => s.logout);
  const notifications = useNotificationStore((s) => s.notifications);
  const challenges = useNotificationStore((s) => s.challenges);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const unreadCount = (notifications?.length || 0) + (challenges?.length || 0);
  const isAdmin = authUser?.username?.toLowerCase() === 'admin';

  const navItems = authUser
    ? [
        { to: '/menu', label: 'Menu', icon: Home },
        { to: '/ai', label: 'Play AI', icon: Bot },
        { to: '/friends/invite', label: 'Friends', icon: Users, badge: unreadCount },
        { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
        { to: '/profile', label: 'Profile', icon: User },
        ...(isAdmin ? [{ to: '/admin', label: 'Admin', icon: Shield }] : []),
      ]
    : [
        { to: '/', label: 'Home', icon: Home },
        { to: '/ai', label: 'Play AI', icon: Bot },
        { to: '/login', label: 'Log In', icon: User },
        { to: '/signup', label: 'Sign Up', icon: Crown },
      ];

  const handleLogout = async () => {
    const ok = await logout();
    setConfirmLogout(false);
    setMobileOpen(false);
    if (ok) navigate('/');
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#211f1c]/95 backdrop-blur border-b border-[#312e2b]">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link to={authUser ? '/menu' : '/'} className="flex items-center gap-2 font-bold text-lg tracking-tight">
            <span className="w-8 h-8 rounded-md bg-[#81b64c] text-[#161512] flex items-center justify-center shadow">
              <Crown className="w-5 h-5" />
            </span>
            <span>
              Chess<span className="text-[#81b64c]">Nerds</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`relative px-3 py-1.5 rounded-md text-sm font-medium flex items-center gap-1.5 transition ${
                    active
                      ? 'bg-[#262421] text-white border border-[#3d3a35]'
                      : 'text-[#bababa] hover:text-white hover:bg-[#262421]/60'
                  }`}
                >
                  <Icon className="w-4 h-4 text-[#81b64c]" />
                  {item.label}
                  {item.badge > 0 && (
                    <span className="ml-1 px-1.5 py-0.2 text-[10px] font-bold rounded-full bg-[#81b64c] text-[#161512]">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}

            {authUser && (
              <>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="p-2 rounded-md text-[#bababa] hover:text-white hover:bg-[#262421] transition"
                  aria-label="Board & Sound Settings"
                >
                  <Settings className="w-4 h-4" />
                </button>
                <div className="ml-2 pl-2 border-l border-[#312e2b] flex items-center gap-2">
                  <span className="text-xs px-2 py-1 rounded bg-[#262421] border border-[#312e2b] text-[#bababa]">
                    <strong className="text-white">{authUser.username}</strong> · {authUser.elo}
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmLogout(true)}
                    className="p-2 rounded-md text-[#bababa] hover:text-red-400 hover:bg-[#262421] transition"
                    aria-label="Logout"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </>
            )}
          </nav>

          {/* Mobile Hamburger */}
          <button
            type="button"
            className="md:hidden p-2 rounded-md text-[#bababa] hover:text-white hover:bg-[#262421]"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden border-t border-[#312e2b] bg-[#211f1c] px-4 py-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between px-3 py-2 rounded-md text-sm text-[#bababa] hover:text-white hover:bg-[#262421]"
                >
                  <span className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-[#81b64c]" />
                    {item.label}
                  </span>
                  {item.badge > 0 && (
                    <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-[#81b64c] text-[#161512]">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
            {authUser && (
              <div className="pt-2 border-t border-[#312e2b] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setSettingsOpen(true);
                  }}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-[#bababa] hover:text-white"
                >
                  <Settings className="w-4 h-4" /> Settings
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmLogout(true)}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:text-red-300"
                >
                  <LogOut className="w-4 h-4" /> Logout
                </button>
              </div>
            )}
          </div>
        )}
      </header>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* Logout Confirmation Dialog */}
      {confirmLogout && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#262421] border border-[#3d3a35] rounded-xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-lg font-bold mb-2">Log out of ChessNerds?</h3>
            <p className="text-sm text-[#bababa] mb-5">
              You will be signed out of this device and returned to the home page.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmLogout(false)}
                className="px-4 py-2 rounded-md text-sm bg-[#211f1c] border border-[#3d3a35] text-[#bababa] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="px-4 py-2 rounded-md text-sm font-semibold bg-red-600 hover:bg-red-500 text-white"
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
