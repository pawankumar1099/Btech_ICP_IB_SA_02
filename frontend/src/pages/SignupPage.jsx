import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import Navbar from '@/components/Navbar';
import { ChessPieceSvg } from '@/components/chess/ChessPieces';
import { useAuthStore } from '@/store/authStore';

export default function SignupPage() {
  const signup = useAuthStore((s) => s.signup);
  const isSigningUp = useAuthStore((s) => s.isSigningUp);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: '',
    email: '',
    gender: 'male',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (form.username.trim().length < 3) {
      setErrorMsg('Username must be at least 3 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    const res = await signup({
      username: form.username.trim(),
      email: form.email.trim(),
      gender: form.gender,
      password: form.password,
    });

    if (res.ok) {
      navigate('/menu');
    } else {
      setErrorMsg(res.error || 'Signup failed');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#161512]">
      <Navbar />
      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#211f1c] border border-[#312e2b] rounded-2xl p-7 shadow-2xl">
          <div className="text-center mb-6">
            <div className="w-12 h-12 rounded-xl bg-[#81b64c]/15 flex items-center justify-center mx-auto mb-3 border border-[#81b64c]/30">
              <ChessPieceSvg type="r" color="white" className="w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold">Join ChessNerds</h1>
            <p className="text-sm text-[#bababa] mt-1">Create your account and start at 400 Elo</p>
          </div>

          {errorMsg && (
            <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/40 text-red-300 text-xs">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="signup-username" className="block text-xs font-bold uppercase tracking-wider text-[#bababa] mb-1.5">
                Username
              </label>
              <input
                id="signup-username"
                type="text"
                value={form.username}
                onChange={(e) => setForm({ ...form, username: e.target.value })}
                placeholder="knightrider"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#161512] border border-[#3d3a35] text-sm text-white focus:outline-none focus:border-[#81b64c]"
              />
            </div>

            <div>
              <label htmlFor="signup-email" className="block text-xs font-bold uppercase tracking-wider text-[#bababa] mb-1.5">
                Email
              </label>
              <input
                id="signup-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="player@example.com"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#161512] border border-[#3d3a35] text-sm text-white focus:outline-none focus:border-[#81b64c]"
              />
            </div>

            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-[#bababa] mb-1.5">
                Gender
              </span>
              <div className="grid grid-cols-3 gap-2">
                {['male', 'female', 'other'].map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setForm({ ...form, gender: g })}
                    className={`py-2 rounded-lg text-xs font-semibold capitalize border transition ${
                      form.gender === g
                        ? 'bg-[#81b64c]/20 border-[#81b64c] text-white'
                        : 'bg-[#161512] border-[#3d3a35] text-[#bababa] hover:text-white'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="signup-password" className="block text-xs font-bold uppercase tracking-wider text-[#bababa] mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="At least 6 characters"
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
              disabled={isSigningUp}
              className="w-full py-2.5 rounded-lg bg-[#81b64c] hover:bg-[#95c95e] disabled:opacity-60 text-[#161512] font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              {isSigningUp && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSigningUp ? 'Creating account...' : 'Sign Up'}
            </button>
          </form>

          <p className="text-center text-xs text-[#bababa] mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-[#81b64c] font-semibold hover:underline">
              Log In
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
