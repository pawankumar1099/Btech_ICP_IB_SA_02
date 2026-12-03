import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Bot, Loader2, Search, Swords } from 'lucide-react';
import toast from 'react-hot-toast';
import Navbar from '@/components/Navbar';
import { useAuthStore } from '@/store/authStore';
import { useSocketStore } from '@/store/socketStore';
import { useGameMetaStore } from '@/store/gameMetaStore';
import { useChessStore } from '@/store/chessStore';

const STATUS_MESSAGES = [
  'Scanning live queue...',
  'Looking for opponents near your Elo...',
  'Preparing tournament board...',
  'Almost paired — hang tight...',
];

export default function MatchmakingPage() {
  const authUser = useAuthStore((s) => s.authUser);
  const socket = useSocketStore((s) => s.socket);
  const setRoom = useSocketStore((s) => s.setRoom);
  const setPlayerColor = useSocketStore((s) => s.setPlayerColor);
  const setMatchSession = useGameMetaStore((s) => s.setMatchSession);
  const initNewGame = useChessStore((s) => s.initNewGame);
  const navigate = useNavigate();

  const [searching, setSearching] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(300); // 5-minute countdown
  const [statusIndex, setStatusIndex] = useState(0);

  useEffect(() => {
    if (!socket) return undefined;

    const onMatched = (payload) => {
      if (!payload?.roomId) return;
      setSearching(false);
      setRoom(payload.roomId);
      setPlayerColor(payload.color);
      setMatchSession({
        roomId: payload.roomId,
        playerColor: payload.color,
        opponent: payload.opponent,
        whitePlayer: payload.white,
        blackPlayer: payload.black,
        mode: 'rated',
      });
      initNewGame({ roomId: payload.roomId, playerColor: payload.color });
      toast.success(`Match found vs ${payload.opponent?.username || 'Opponent'}!`);
      navigate('/game/multiplayer');
    };

    socket.on('matchFound', onMatched);
    socket.on('startRandomGame', onMatched);

    return () => {
      socket.off('matchFound', onMatched);
      socket.off('startRandomGame', onMatched);
      socket.emit('leaveQueue', { userId: authUser?._id });
    };
  }, [authUser?._id, initNewGame, navigate, setMatchSession, setPlayerColor, setRoom, socket]);

  useEffect(() => {
    if (!searching) return undefined;

    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setSearching(false);
          socket?.emit('leaveQueue', { userId: authUser?._id });
          toast.error('Matchmaking timed out. Please try again.');
          return 300;
        }
        return prev - 1;
      });
    }, 1000);

    const statusRotator = setInterval(() => {
      setStatusIndex((i) => (i + 1) % STATUS_MESSAGES.length);
    }, 3000);

    return () => {
      clearInterval(timer);
      clearInterval(statusRotator);
    };
  }, [authUser?._id, searching, socket]);

  const handleToggleSearch = () => {
    if (!socket) {
      toast.error('Realtime connection is not ready yet.');
      return;
    }

    if (searching) {
      socket.emit('leaveQueue', { userId: authUser._id });
      setSearching(false);
      setSecondsLeft(300);
    } else {
      setSecondsLeft(300);
      setSearching(true);
      socket.emit('joinQueue', {
        userId: authUser._id,
        username: authUser.username,
        elo: authUser.elo,
        profileImg: authUser.profileImg,
      });
    }
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="min-h-screen flex flex-col bg-[#161512]">
      <Navbar />

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-lg bg-[#262421] border border-[#312e2b] rounded-2xl p-7 shadow-2xl">
          <button
            type="button"
            onClick={() => navigate('/menu')}
            className="inline-flex items-center gap-1.5 text-xs text-[#bababa] hover:text-white mb-5"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Menu
          </button>

          <h1 className="text-2xl font-extrabold text-center mb-1">Random Matchmaking</h1>
          <p className="text-xs text-[#bababa] text-center mb-7">
            Rated Rapid Match · Automatic colour assignment
          </p>

          {/* Players VS Row */}
          <div className="grid grid-cols-3 items-center gap-3 p-5 rounded-xl bg-[#211f1c] border border-[#312e2b] mb-6">
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-[#81b64c]/20 border border-[#81b64c] flex items-center justify-center text-lg font-bold mx-auto mb-2">
                {authUser?.username?.slice(0, 2).toUpperCase()}
              </div>
              <p className="text-sm font-bold truncate">{authUser?.username}</p>
              <p className="text-xs text-[#81b64c] font-semibold">{authUser?.elo} Elo</p>
            </div>

            <div className="flex flex-col items-center">
              <span className="w-10 h-10 rounded-full bg-[#262421] border border-[#3d3a35] flex items-center justify-center">
                <Swords className="w-5 h-5 text-[#81b64c]" />
              </span>
              <span className="text-xs font-extrabold text-[#bababa] mt-1">VS</span>
            </div>

            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-[#262421] border border-dashed border-[#3d3a35] flex items-center justify-center mx-auto mb-2">
                {searching ? (
                  <Loader2 className="w-6 h-6 animate-spin text-[#81b64c]" />
                ) : (
                  <Search className="w-5 h-5 text-[#bababa]" />
                )}
              </div>
              <p className="text-sm font-semibold text-[#bababa]">
                {searching ? 'Searching...' : 'Opponent'}
              </p>
              <p className="text-xs text-[#bababa]/70">--- Elo</p>
            </div>
          </div>

          {searching && (
            <div className="text-center mb-5 space-y-1">
              <p className="text-sm font-medium text-[#81b64c]">{STATUS_MESSAGES[statusIndex]}</p>
              <p className="text-xs text-[#bababa] tabular-nums">
                Queue timeout in {mins}:{secs}
              </p>
            </div>
          )}

          <button
            type="button"
            onClick={handleToggleSearch}
            className={`w-full py-3 rounded-xl font-bold text-sm transition ${
              searching
                ? 'bg-red-600/90 hover:bg-red-500 text-white'
                : 'bg-[#81b64c] hover:bg-[#95c95e] text-[#161512]'
            }`}
          >
            {searching ? 'Cancel Search' : 'Start Matchmaking'}
          </button>

          <button
            type="button"
            onClick={() => {
              if (searching) socket?.emit('leaveQueue', { userId: authUser?._id });
              navigate('/ai');
            }}
            className="w-full mt-2.5 py-2.5 rounded-xl bg-[#211f1c] hover:bg-[#312e2b] border border-[#3d3a35] text-xs font-semibold text-[#bababa] hover:text-white flex items-center justify-center gap-2 transition"
          >
            <Bot className="w-4 h-4 text-[#81b64c]" /> No opponent online? Play vs AI instead
          </button>
        </div>
      </main>
    </div>
  );
}
