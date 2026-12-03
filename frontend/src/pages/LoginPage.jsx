import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Crown, Eye, EyeOff, Loader2 } from 'lucide-react';
import Navbar from '@/components/Navbar';
import { useAuthStore } from '@/store/authStore';

export default function LoginPage() {
  const login = useAuthStore((s) => s.login);
  const isLoggingIn = useAuthStore((s) => s.isLoggingIn);
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!username.trim() || !password) {
      setErrorMsg('Please enter both username and password.');
      return;
    }

    const res = await login({ username: username.trim(), password });
    if (res.ok) {
      navigate('/menu');
    } else {
      setErrorMsg(res.error || 'Login failed');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#161512]">
      <Navbar />
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#211f1c] border border-[#312e2b] rounded-2xl p-7 shadow-2xl">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-xl bg-[#81b64c]/15 text-[#81b64c] flex items-center justify-center mx-auto mb-3 border border-[#81b64c]/30">
              <Crown className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-bold">Welcome Back</h1>
            <p className="text-sm text-[#bababa] mt-1">Sign in to continue playing on ChessNerds</p>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/40 text-red-300 text-xs">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-username" className="block text-xs font-bold uppercase tracking-wider text-[#bababa] mb-1.5">
                Username or Email
              </label>
              <input
                id="login-username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="grandmaster99"
                autoComplete="username"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#161512] border border-[#3d3a35] text-sm text-white focus:outline-none focus:border-[#81b64c]"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-bold uppercase tracking-wider text-[#bababa] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-lg bg-[#161512] border border-[#3d3a35] text-sm text-white focus:outline-none focus:border-[#81b64c]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#bababa] hover:text-white"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-2.5 rounded-lg bg-[#81b64c] hover:bg-[#95c95e] disabled:opacity-60 text-[#161512] font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              {isLoggingIn && <Loader2 className="w-4 h-4 animate-spin" />}
              {isLoggingIn ? 'Signing in...' : 'Log In'}
            </button>
          </form>

          <p className="text-center text-xs text-[#bababa] mt-5">
            New to ChessNerds?{' '}
            <Link to="/signup" className="text-[#81b64c] font-semibold hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
