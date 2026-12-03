import { Link } from 'react-router-dom';
import { ArrowRight, Bot, Crown, ShieldCheck, Trophy, Users, Zap } from 'lucide-react';
import Navbar from '@/components/Navbar';
import { ChessPieceSvg } from '@/components/chess/ChessPieces';
import { useAuthStore } from '@/store/authStore';

export default function HomePage() {
  const authUser = useAuthStore((s) => s.authUser);

  const features = [
    {
      icon: Zap,
      title: 'Live Matchmaking',
      desc: 'Jump straight into real-time multiplayer matches with instant board sync and live presence.',
    },
    {
      icon: Users,
      title: 'Friends & Challenges',
      desc: 'Search players, build your friends list, send direct game invites, and chat at the board.',
    },
    {
      icon: Trophy,
      title: 'Elo & Leaderboards',
      desc: 'Track rapid wins, losses, draws, rating progression charts, and climb the global ladder.',
    },
    {
      icon: ShieldCheck,
      title: 'Custom Boards & Recovery',
      desc: 'Personalize board themes and piece sets, with mid-game reload recovery built in.',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#161512]">
      <Navbar />

      {/* Hero Section */}
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-[#312e2b]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(129,182,76,0.16),transparent_55%)] pointer-events-none" />
          <div className="max-w-7xl mx-auto px-4 py-16 md:py-24 grid md:grid-cols-2 gap-12 items-center relative">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#262421] border border-[#3d3a35] text-xs font-semibold text-[#81b64c] mb-6">
                <Crown className="w-3.5 h-3.5" /> Real-Time Social Chess Platform
              </div>
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight mb-5">
                Play Chess. <br />
                Challenge Friends. <br />
                <span className="text-[#81b64c]">Climb the Ranks.</span>
              </h1>
              <p className="text-[#bababa] text-base sm:text-lg max-w-xl mb-8 leading-relaxed">
                ChessNerds brings players together with instant Socket.IO matchmaking, direct friend
                challenges, live room chat, Elo leaderboards, and customizable tournament boards.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  to={authUser ? '/menu' : '/login'}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#81b64c] hover:bg-[#95c95e] text-[#161512] font-bold text-base shadow-lg transition"
                >
                  {authUser ? 'Go to Game Menu' : 'Get Started'} <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/ai"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#262421] hover:bg-[#312e2b] border border-[#3d3a35] text-white font-semibold text-base transition"
                >
                  <Bot className="w-4 h-4 text-[#81b64c]" /> Play vs AI
                </Link>
                {!authUser && (
                  <Link
                    to="/signup"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#211f1c] hover:bg-[#262421] border border-[#312e2b] text-[#bababa] hover:text-white font-semibold text-base transition"
                  >
                    Sign Up
                  </Link>
                )}
              </div>
            </div>

            {/* Decorative Chessboard Showcase */}
            <div className="flex justify-center">
              <div className="w-full max-w-[380px] aspect-square rounded-xl overflow-hidden border-4 border-[#312e2b] shadow-2xl grid grid-cols-4 grid-rows-4 bg-[#262421]">
                {[
                  { r: 0, c: 0, piece: { type: 'r', color: 'black' } },
                  { r: 0, c: 1, piece: { type: 'n', color: 'black' } },
                  { r: 0, c: 2, piece: { type: 'b', color: 'black' } },
                  { r: 0, c: 3, piece: { type: 'q', color: 'black' } },
                  { r: 1, c: 0, piece: { type: 'p', color: 'black' } },
                  { r: 1, c: 1, piece: null },
                  { r: 1, c: 2, piece: { type: 'p', color: 'black' } },
                  { r: 1, c: 3, piece: { type: 'p', color: 'black' } },
                  { r: 2, c: 0, piece: null },
                  { r: 2, c: 1, piece: { type: 'p', color: 'white' } },
                  { r: 2, c: 2, piece: { type: 'n', color: 'white' } },
                  { r: 2, c: 3, piece: null },
                  { r: 3, c: 0, piece: { type: 'r', color: 'white' } },
                  { r: 3, c: 1, piece: { type: 'q', color: 'white' } },
                  { r: 3, c: 2, piece: { type: 'b', color: 'white' } },
                  { r: 3, c: 3, piece: { type: 'k', color: 'white' } },
                ].map((cell, idx) => {
                  const isLight = (cell.r + cell.c) % 2 === 0;
                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-center p-2"
                      style={{ backgroundColor: isLight ? '#eeeed2' : '#769656' }}
                    >
                      {cell.piece && (
                        <ChessPieceSvg
                          type={cell.piece.type}
                          color={cell.piece.color}
                          className="w-full h-full"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="max-w-7xl mx-auto px-4 py-14">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="p-5 rounded-xl bg-[#262421] border border-[#312e2b] hover:border-[#3d3a35] transition"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#81b64c]/15 text-[#81b64c] flex items-center justify-center mb-3">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-base mb-1.5">{f.title}</h3>
                  <p className="text-sm text-[#bababa] leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#312e2b] bg-[#211f1c] py-6 px-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#bababa]">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-[#81b64c]" />
            <span>ChessNerds © {new Date().getFullYear()} — All rights reserved.</span>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/login" className="hover:text-white transition">
              Sign In
            </Link>
            <Link to="/signup" className="hover:text-white transition">
              Register
            </Link>
            <a href="#top" className="hover:text-white transition">
              Back to top
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
