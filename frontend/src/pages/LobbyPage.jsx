import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Check, Clock, Settings, Swords, X } from 'lucide-react';
import toast from 'react-hot-toast';
import Navbar from '@/components/Navbar';
import SettingsModal from '@/components/SettingsModal';
import { useAuthStore } from '@/store/authStore';
import { useSocketStore } from '@/store/socketStore';
import { useGameMetaStore } from '@/store/gameMetaStore';
import { useChessStore } from '@/store/chessStore';

export default function LobbyPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const authUser = useAuthStore((s) => s.authUser);
  const socket = useSocketStore((s) => s.socket);
  const setRoom = useSocketStore((s) => s.setRoom);
  const setPlayerColor = useSocketStore((s) => s.setPlayerColor);
  const matchSession = useGameMetaStore();
  const initNewGame = useChessStore((s) => s.initNewGame);

  const roomId = searchParams.get('roomId') || matchSession.roomId || `lobby_${authUser?._id}`;
  const [mode, setMode] = useState(matchSession.mode || 'rated');
  const [ready, setReady] = useState(false);
  const [players, setPlayers] = useState([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);

  useEffect(() => {
    if (!socket || !authUser?._id || !roomId) return undefined;

    socket.emit('joinGame', {
      roomId,
      userId: authUser._id,
      mode,
      playerInfo: {
        username: authUser.username,
        elo: authUser.elo,
        profileImg: authUser.profileImg,
      },
    });

    const onAssignColor = (data) => {
      if (data?.color) setPlayerColor(data.color);
      if (data?.players) setPlayers(data.players);
      setRoom(roomId);
    };

    const onStatusChange = (data) => {
      if (data?.players) setPlayers(data.players);
      if (data?.mode) setMode(data.mode);
    };

    const onStartGame = (data) => {
      const white = data.white;
      const black = data.black;
      const myColor = String(white?._id) === String(authUser._id) ? 'white' : 'black';
      const opp = myColor === 'white' ? black : white;

      setPlayerColor(myColor);
      setRoom(roomId);
      matchSession.setMatchSession({
        roomId,
        playerColor: myColor,
        mode: data.mode || mode,
        whitePlayer: white,
        blackPlayer: black,
        opponent: opp,
      });
      initNewGame({ roomId, playerColor: myColor });
      toast.success('Both players in room! Starting game...');
      navigate('/game/multiplayer');
    };

    socket.on('assignColor', onAssignColor);
    socket.on('statusChange', onStatusChange);
    socket.on('startGame', onStartGame);

    return () => {
      socket.off('assignColor', onAssignColor);
      socket.off('statusChange', onStatusChange);
      socket.off('startGame', onStartGame);
    };
  }, [authUser, initNewGame, matchSession, mode, navigate, roomId, setPlayerColor, setRoom, socket]);

  const toggleReady = () => {
    const nextReady = !ready;
    setReady(nextReady);
    socket?.emit('readyStatus', {
      roomId,
      userId: authUser._id,
      ready: nextReady,
      mode,
    });
  };

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    socket?.emit('readyStatus', {
      roomId,
      userId: authUser._id,
      ready,
      mode: nextMode,
    });
  };

  const opponentSlot = players.find((p) => String(p.userId) !== String(authUser?._id));

  return (
    <div className="min-h-screen flex flex-col bg-[#161512]">
      <Navbar />

      <main className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-xl bg-[#262421] border border-[#312e2b] rounded-2xl p-7 shadow-2xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-extrabold">Match Lobby</h1>
              <p className="text-xs text-[#bababa]">Room ID: {roomId}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="p-2 rounded-lg bg-[#211f1c] border border-[#3d3a35] text-[#bababa] hover:text-white"
                aria-label="Board Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmExit(true)}
                className="p-2 rounded-lg bg-[#211f1c] border border-[#3d3a35] text-[#bababa] hover:text-red-400"
                aria-label="Leave Lobby"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Players VS */}
          <div className="grid grid-cols-3 items-center gap-3 p-5 rounded-xl bg-[#211f1c] border border-[#312e2b] mb-6">
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-[#81b64c]/20 border border-[#81b64c] flex items-center justify-center font-bold mx-auto mb-2">
                {authUser?.username?.slice(0, 2).toUpperCase()}
              </div>
              <p className="text-sm font-bold truncate">{authUser?.username}</p>
              <p className="text-xs text-[#81b64c]">{authUser?.elo} Elo</p>
              <span className="inline-block mt-1 text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-[#262421] text-[#bababa]">
                {ready ? 'Ready' : 'Joined'}
              </span>
            </div>

            <div className="flex flex-col items-center">
              <Swords className="w-6 h-6 text-[#81b64c]" />
              <span className="text-xs font-extrabold text-[#bababa] mt-1">VS</span>
            </div>

            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-[#262421] border border-[#3d3a35] flex items-center justify-center font-bold mx-auto mb-2">
                {opponentSlot?.info?.username
                  ? opponentSlot.info.username.slice(0, 2).toUpperCase()
                  : '?'}
              </div>
              <p className="text-sm font-bold truncate">
                {opponentSlot?.info?.username || matchSession.opponent?.username || 'Waiting...'}
              </p>
              <p className="text-xs text-[#bababa]">
                {opponentSlot?.info?.elo || matchSession.opponent?.elo || '---'} Elo
              </p>
              <span className="inline-block mt-1 text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-[#262421] text-[#bababa]">
                {opponentSlot ? (opponentSlot.ready ? 'Ready' : 'Joined') : 'Pending'}
              </span>
            </div>
          </div>

          {/* Match Settings */}
          <div className="space-y-4 mb-6">
            <div>
              <span className="block text-xs font-bold uppercase tracking-wider text-[#bababa] mb-1.5">
                Match Mode
              </span>
              <div className="grid grid-cols-2 gap-2">
                {['rated', 'casual'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleModeChange(m)}
                    className={`py-2 rounded-lg text-xs font-bold uppercase border transition ${
                      mode === m
                        ? 'bg-[#81b64c]/20 border-[#81b64c] text-white'
                        : 'bg-[#211f1c] border-[#312e2b] text-[#bababa]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* Explicitly disabled time control per ARCHITECTURE.md Section 12 */}
            <div className="p-3 rounded-lg bg-[#211f1c] border border-[#312e2b] opacity-65 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs text-[#bababa]">
                <Clock className="w-4 h-4" />
                <span>Custom Time Control</span>
              </div>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#312e2b] text-[#bababa]">
                UNDER DEVELOPMENT
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleReady}
            className={`w-full py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition ${
              ready
                ? 'bg-[#211f1c] border border-[#81b64c] text-[#81b64c]'
                : 'bg-[#81b64c] hover:bg-[#95c95e] text-[#161512]'
            }`}
          >
            <Check className="w-4 h-4" />
            {ready ? 'Ready! Waiting for opponent...' : 'Mark Ready'}
          </button>
        </div>
      </main>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {confirmExit && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#262421] border border-[#3d3a35] rounded-xl p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold mb-2">Leave Lobby?</h3>
            <p className="text-sm text-[#bababa] mb-5">
              You will exit this room and return to the game menu.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmExit(false)}
                className="px-4 py-2 rounded-md text-sm bg-[#211f1c] border border-[#3d3a35] text-[#bababa]"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="px-4 py-2 rounded-md text-sm font-semibold bg-red-600 text-white"
              >
                Leave
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
