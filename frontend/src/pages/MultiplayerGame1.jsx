import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Flag,
  Handshake,
  MessageSquare,
  Send,
  Settings,
  Swords,
  Trophy,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Navbar from '@/components/Navbar';
import ChessBoard from '@/components/chess/ChessBoard';
import { ChessPieceSvg } from '@/components/chess/ChessPieces';
import SettingsModal from '@/components/SettingsModal';
import { api } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { useSocketStore } from '@/store/socketStore';
import { useSettingStore } from '@/store/settingStore';
import { useGameMetaStore, useMessageStore } from '@/store/gameMetaStore';
import { clearLocalRecovery, loadLocalRecovery, useChessStore } from '@/store/chessStore';
import { getCapturedPieces } from '@/utils/chessLogic';
import { playChessSound } from '@/utils/sounds';

export default function MultiplayerGame1() {
  const navigate = useNavigate();
  const authUser = useAuthStore((s) => s.authUser);
  const checkAuth = useAuthStore((s) => s.checkAuth);
  const socket = useSocketStore((s) => s.socket);
  const settings = useSettingStore((s) => s.settings);
  const soundEnabled = settings?.sound ?? true;

  const {
    roomId: metaRoomId,
    playerColor: metaColor,
    whitePlayer,
    blackPlayer,
    opponent,
    gameResult,
    setGameResult,
    clearMatchSession,
  } = useGameMetaStore();

  const {
    gameState,
    history,
    viewIndex,
    notation,
    selectedSquare,
    legalMoves,
    lastMove,
    pendingPromotion,
    gameStatus,
    drawOfferedBy,
    roomId: storeRoomId,
    playerColor: storeColor,
    isResultSaved,
    restoreGame,
    selectSquare,
    attemptDropMove,
    executeLocalMove,
    cancelPromotion,
    applyRemoteMove,
    setViewIndex,
    setDrawOfferedBy,
    markGameOver,
    markResultSaved,
  } = useChessStore();

  const { messages, fetchMessages, sendMessage, appendMessage, clearMessages } = useMessageStore();

  const [activeTab, setActiveTab] = useState('moves');
  const [chatText, setChatText] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const chatEndRef = useRef(null);

  const activeRoomId = storeRoomId || metaRoomId;
  const activeColor = storeColor || metaColor || 'white';

  // Restore saved recovery state on reload if needed
  useEffect(() => {
    if (!activeRoomId) {
      const saved = loadLocalRecovery();
      if (saved?.roomId) {
        restoreGame(saved);
        socket?.emit('joinGameOnReload', { roomId: saved.roomId, userId: authUser?._id });
      }
    } else {
      socket?.emit('joinGame', {
        roomId: activeRoomId,
        userId: authUser?._id,
        preferredColor: activeColor,
        playerInfo: { username: authUser?.username, elo: authUser?.elo },
      });
    }
  }, [activeColor, activeRoomId, authUser?._id, authUser?.elo, authUser?.username, restoreGame, socket]);

  // Fetch room chat history
  useEffect(() => {
    if (activeRoomId) {
      fetchMessages(activeRoomId);
    }
    return () => clearMessages();
  }, [activeRoomId, clearMessages, fetchMessages]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeTab]);

  // Persist completed game to backend once
  const persistCompletedGame = useCallback(
    async ({ winnerColor, resultType }) => {
      if (isResultSaved || !activeRoomId) return;
      markResultSaved();

      const whiteId =
        whitePlayer?._id || (activeColor === 'white' ? authUser?._id : opponent?._id);
      const blackId =
        blackPlayer?._id || (activeColor === 'black' ? authUser?._id : opponent?._id);

      let wonId = null;
      if (winnerColor === 'white') wonId = whiteId;
      else if (winnerColor === 'black') wonId = blackId;

      if (whiteId && blackId) {
        try {
          const { data } = await api.post('/users/game/save', {
            white: whiteId,
            black: blackId,
            won: wonId,
            board: gameState.board,
            turn: gameState.turn,
            moves: history.map((h) => h.fen),
            roomId: activeRoomId,
            notation,
            maxTime: 600,
            resultType,
          });
          setGameResult({
            winnerColor,
            resultType,
            ratings: data?.ratings || null,
          });
          checkAuth();
        } catch {
          setGameResult({ winnerColor, resultType, ratings: null });
        }
      } else {
        setGameResult({ winnerColor, resultType, ratings: null });
      }

      clearLocalRecovery();
    },
    [
      activeColor,
      activeRoomId,
      authUser?._id,
      blackPlayer?._id,
      checkAuth,
      gameState.board,
      gameState.turn,
      history,
      isResultSaved,
      markResultSaved,
      notation,
      opponent?._id,
      setGameResult,
      whitePlayer?._id,
    ]
  );

  // Socket event listeners
  useEffect(() => {
    if (!socket || !activeRoomId) return undefined;

    const onUpdateBoard = (data) => {
      applyRemoteMove(data, soundEnabled);
      if (data?.status?.isGameOver) {
        markGameOver({ status: data.status.status, winner: data.status.winner });
        persistCompletedGame({
          winnerColor: data.status.winner,
          resultType: data.status.status === 'checkmate' ? 'checkmate' : 'draw',
        });
      }
    };

    const onCheckmate = (data) => {
      markGameOver({ status: 'checkmate', winner: data.winnerColor });
      playChessSound('gameEnd', soundEnabled);
      persistCompletedGame({ winnerColor: data.winnerColor, resultType: 'checkmate' });
    };

    const onResigned = (data) => {
      const winnerColor = data.resignedColor === 'white' ? 'black' : 'white';
      markGameOver({ status: 'resign', winner: winnerColor });
      playChessSound('gameEnd', soundEnabled);
      toast(`${data.resignedUsername || 'Opponent'} resigned`);
      persistCompletedGame({ winnerColor, resultType: 'resign' });
    };

    const onDrawRequest = (data) => {
      setDrawOfferedBy('opponent');
      toast(`${data.username || 'Opponent'} offered a draw`);
    };

    const onDrawResult = (data) => {
      if (data.accepted) {
        markGameOver({ status: 'draw', winner: 'draw' });
        playChessSound('gameEnd', soundEnabled);
        toast.success('Game ended in a draw by agreement');
        persistCompletedGame({ winnerColor: 'draw', resultType: 'draw' });
      } else {
        setDrawOfferedBy(null);
        toast('Draw offer declined');
      }
    };

    const onNewMessage = (data) => {
      if (data?.message) appendMessage(data.message);
    };

    socket.on('updateBoard', onUpdateBoard);
    socket.on('updateBoardOnPawnPromotion', onUpdateBoard);
    socket.on('checkmate', onCheckmate);
    socket.on('resigned', onResigned);
    socket.on('newDrawRequest', onDrawRequest);
    socket.on('drawResult', onDrawResult);
    socket.on('newMessage', onNewMessage);

    return () => {
      socket.off('updateBoard', onUpdateBoard);
      socket.off('updateBoardOnPawnPromotion', onUpdateBoard);
      socket.off('checkmate', onCheckmate);
      socket.off('resigned', onResigned);
      socket.off('newDrawRequest', onDrawRequest);
      socket.off('drawResult', onDrawResult);
      socket.off('newMessage', onNewMessage);
    };
  }, [
    activeRoomId,
    appendMessage,
    applyRemoteMove,
    markGameOver,
    persistCompletedGame,
    setDrawOfferedBy,
    socket,
    soundEnabled,
  ]);

  const emitMoveResult = async (result, isPromotionMove = false) => {
    if (!result?.valid || !activeRoomId) return;

    const payload = {
      roomId: activeRoomId,
      fromRow: result.moveMeta.fromRow,
      fromCol: result.moveMeta.fromCol,
      toRow: result.moveMeta.toRow,
      toCol: result.moveMeta.toCol,
      promotion: result.moveMeta.promotion,
      board: result.nextState.board,
      turn: result.nextState.turn,
      notation: [...notation, result.moveMeta.san],
      status: result.status,
    };

    socket?.emit(isPromotionMove ? 'pawnPromotion' : 'movePiece', payload);

    // Sync reconnect snapshot to backend
    api
      .post('/users/game/save-status', {
        roomId: activeRoomId,
        playerColor: activeColor,
        board: result.nextState.board,
        turn: result.nextState.turn,
        notation: payload.notation,
      })
      .catch(() => {});

    if (result.status.isGameOver) {
      if (result.status.status === 'checkmate') {
        socket?.emit('isCheckmated', {
          roomId: activeRoomId,
          winnerColor: result.status.winner,
        });
      }
      persistCompletedGame({
        winnerColor: result.status.winner,
        resultType: result.status.status === 'checkmate' ? 'checkmate' : 'draw',
      });
    }
  };

  const handleSquareClick = (row, col) => {
    const res = selectSquare(row, col);
    if (res?.valid) emitMoveResult(res, false);
  };

  const handleDropPiece = (fromRow, fromCol, toRow, toCol) => {
    const res = attemptDropMove(fromRow, fromCol, toRow, toCol);
    if (res?.valid) emitMoveResult(res, false);
  };

  const handleSelectPromotion = (promoType) => {
    if (!pendingPromotion) return;
    const res = executeLocalMove(
      pendingPromotion.fromRow,
      pendingPromotion.fromCol,
      pendingPromotion.toRow,
      pendingPromotion.toCol,
      promoType,
      soundEnabled
    );
    if (res?.valid) emitMoveResult(res, true);
  };

  const handleResign = () => {
    setConfirmResign(false);
    if (!activeRoomId) return;
    socket?.emit('resign', {
      roomId: activeRoomId,
      resignedColor: activeColor,
      resignedUsername: authUser?.username,
    });
  };

  const handleOfferDraw = () => {
    if (!activeRoomId || gameStatus.isGameOver) return;
    setDrawOfferedBy('me');
    socket?.emit('drawRequest', {
      roomId: activeRoomId,
      from: authUser?._id,
      username: authUser?.username,
    });
    toast.success('Draw offer sent');
  };

  const handleRespondDraw = (accept) => {
    if (!activeRoomId) return;
    socket?.emit('drawAccepted', {
      roomId: activeRoomId,
      accepted: accept,
      acceptedBy: authUser?._id,
    });
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatText.trim() || !activeRoomId || sendingChat) return;
    setSendingChat(true);
    try {
      const savedMsg = await sendMessage(activeRoomId, chatText.trim());
      socket?.emit('hasSendMessage', { roomId: activeRoomId, message: savedMsg });
      setChatText('');
    } catch {
      toast.error('Failed to send message');
    } finally {
      setSendingChat(false);
    }
  };

  // Displayed board state (supports history review)
  const displayedEntry = viewIndex !== null ? history[viewIndex] : null;
  const displayedState = displayedEntry || gameState;
  const displayedLastMove = displayedEntry ? displayedEntry.lastMove : lastMove;
  const currentHistoryPos = viewIndex !== null ? viewIndex : history.length - 1;

  const { capturedByWhite, capturedByBlack, advantage } = useMemo(
    () => getCapturedPieces(displayedState.board),
    [displayedState.board]
  );

  // Pair moves into [1. e4 e5] rows
  const movePairs = useMemo(() => {
    const pairs = [];
    for (let i = 0; i < notation.length; i += 2) {
      pairs.push({
        moveNumber: Math.floor(i / 2) + 1,
        white: notation[i],
        black: notation[i + 1] || '',
        whitePly: i + 1,
        blackPly: i + 2,
      });
    }
    return pairs;
  }, [notation]);

  if (!activeRoomId) {
    return (
      <div className="min-h-screen flex flex-col bg-[#161512]">
        <Navbar />
        <main className="flex-1 flex items-center justify-center p-4">
          <div className="bg-[#262421] border border-[#312e2b] rounded-2xl p-8 max-w-md w-full text-center">
            <Swords className="w-10 h-10 text-[#81b64c] mx-auto mb-3" />
            <h1 className="text-xl font-bold mb-2">No Active Match</h1>
            <p className="text-sm text-[#bababa] mb-5">
              Start random matchmaking or challenge a friend to enter a live board.
            </p>
            <div className="flex gap-2 justify-center">
              <button
                type="button"
                onClick={() => navigate('/game/matchmaking')}
                className="px-4 py-2 rounded-lg bg-[#81b64c] text-[#161512] text-sm font-bold"
              >
                Find Match
              </button>
              <button
                type="button"
                onClick={() => navigate('/menu')}
                className="px-4 py-2 rounded-lg bg-[#211f1c] border border-[#3d3a35] text-sm"
              >
                Menu
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const topPlayer =
    activeColor === 'white'
      ? opponent || blackPlayer || { username: 'Opponent', elo: '---' }
      : opponent || whitePlayer || { username: 'Opponent', elo: '---' };
  const bottomPlayer = authUser || { username: 'You', elo: 400 };
  const topColor = activeColor === 'white' ? 'black' : 'white';
  const topCaptured = topColor === 'white' ? capturedByWhite : capturedByBlack;
  const bottomCaptured = activeColor === 'white' ? capturedByWhite : capturedByBlack;

  return (
    <div className="min-h-screen flex flex-col bg-[#161512]">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-4 py-4 pb-20 lg:pb-6 grid lg:grid-cols-[minmax(0,560px)_1fr] gap-5 items-start">
        {/* Left Column: Players + Board */}
        <div className="space-y-2.5">
          {/* Top Opponent Bar */}
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#262421] border border-[#312e2b]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#211f1c] border border-[#3d3a35] flex items-center justify-center font-bold text-xs shrink-0">
                {(topPlayer.username || 'OP').slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">
                  {topPlayer.username} <span className="text-xs font-normal text-[#bababa]">({topPlayer.elo})</span>
                </p>
                <div className="flex items-center gap-0.5 h-4">
                  {topCaptured.map((p, idx) => (
                    <ChessPieceSvg key={idx} type={p.type} color={p.color} className="w-3.5 h-3.5" />
                  ))}
                  {topColor === 'white' && advantage > 0 && (
                    <span className="text-[10px] text-[#81b64c] font-bold ml-1">+{advantage}</span>
                  )}
                  {topColor === 'black' && advantage < 0 && (
                    <span className="text-[10px] text-[#81b64c] font-bold ml-1">+{Math.abs(advantage)}</span>
                  )}
                </div>
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded text-xs font-bold uppercase ${
                gameState.turn === topColor && !gameStatus.isGameOver
                  ? 'bg-[#81b64c] text-[#161512]'
                  : 'bg-[#211f1c] text-[#bababa]'
              }`}
            >
              {topColor === 'white' ? 'White' : 'Black'}
            </span>
          </div>

          {/* Board */}
          <ChessBoard
            gameState={displayedState}
            playerColor={activeColor}
            selectedSquare={selectedSquare}
            legalMoves={legalMoves}
            lastMove={displayedLastMove}
            pendingPromotion={pendingPromotion}
            interactive={viewIndex === null && !gameStatus.isGameOver}
            onSquareClick={handleSquareClick}
            onDropPiece={handleDropPiece}
            onSelectPromotion={handleSelectPromotion}
            onCancelPromotion={cancelPromotion}
          />

          {/* Bottom Player Bar */}
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#262421] border border-[#312e2b]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[#81b64c]/20 border border-[#81b64c] flex items-center justify-center font-bold text-xs shrink-0">
                {(bottomPlayer.username || 'YO').slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">
                  {bottomPlayer.username}{' '}
                  <span className="text-xs font-normal text-[#bababa]">({bottomPlayer.elo})</span>
                </p>
                <div className="flex items-center gap-0.5 h-4">
                  {bottomCaptured.map((p, idx) => (
                    <ChessPieceSvg key={idx} type={p.type} color={p.color} className="w-3.5 h-3.5" />
                  ))}
                  {activeColor === 'white' && advantage > 0 && (
                    <span className="text-[10px] text-[#81b64c] font-bold ml-1">+{advantage}</span>
                  )}
                  {activeColor === 'black' && advantage < 0 && (
                    <span className="text-[10px] text-[#81b64c] font-bold ml-1">+{Math.abs(advantage)}</span>
                  )}
                </div>
              </div>
            </div>
            <span
              className={`px-2.5 py-1 rounded text-xs font-bold uppercase ${
                gameState.turn === activeColor && !gameStatus.isGameOver
                  ? 'bg-[#81b64c] text-[#161512]'
                  : 'bg-[#211f1c] text-[#bababa]'
              }`}
            >
              {gameState.turn === activeColor && !gameStatus.isGameOver ? 'Your Turn' : activeColor}
            </span>
          </div>
        </div>

        {/* Right Sidebar: Moves / Chat + Controls */}
        <aside className="bg-[#262421] border border-[#312e2b] rounded-2xl flex flex-col h-[520px] lg:h-[640px] overflow-hidden">
          {/* Tabs */}
          <div className="grid grid-cols-2 border-b border-[#312e2b] bg-[#211f1c]">
            <button
              type="button"
              onClick={() => setActiveTab('moves')}
              className={`py-3 text-xs font-bold uppercase tracking-wider transition ${
                activeTab === 'moves'
                  ? 'text-white border-b-2 border-[#81b64c] bg-[#262421]'
                  : 'text-[#bababa] hover:text-white'
              }`}
            >
              Moves ({notation.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className={`py-3 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition ${
                activeTab === 'chat'
                  ? 'text-white border-b-2 border-[#81b64c] bg-[#262421]'
                  : 'text-[#bababa] hover:text-white'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" /> Chat ({messages.length})
            </button>
          </div>

          {/* Draw Offer Banner */}
          {drawOfferedBy === 'opponent' && !gameStatus.isGameOver && (
            <div className="p-3 bg-[#81b64c]/15 border-b border-[#81b64c]/40 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold">Opponent offered a draw</span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => handleRespondDraw(true)}
                  className="px-2.5 py-1 rounded bg-[#81b64c] text-[#161512] text-xs font-bold"
                >
                  Accept
                </button>
                <button
                  type="button"
                  onClick={() => handleRespondDraw(false)}
                  className="px-2.5 py-1 rounded bg-[#211f1c] border border-[#3d3a35] text-xs"
                >
                  Decline
                </button>
              </div>
            </div>
          )}

          {/* Tab Body */}
          {activeTab === 'moves' ? (
            <div className="flex-1 overflow-y-auto p-3">
              {movePairs.length === 0 ? (
                <p className="text-xs text-[#bababa] text-center py-10">
                  No moves played yet. {gameState.turn === activeColor ? 'Your move!' : 'Waiting for White...'}
                </p>
              ) : (
                <div className="space-y-1">
                  {movePairs.map((pair) => (
                    <div key={pair.moveNumber} className="grid grid-cols-[40px_1fr_1fr] gap-1 text-xs">
                      <span className="text-[#bababa] py-1 px-2 font-mono">{pair.moveNumber}.</span>
                      <button
                        type="button"
                        onClick={() => setViewIndex(pair.whitePly)}
                        className={`text-left py-1 px-2 rounded font-mono ${
                          currentHistoryPos === pair.whitePly
                            ? 'bg-[#81b64c] text-[#161512] font-bold'
                            : 'hover:bg-[#211f1c]'
                        }`}
                      >
                        {pair.white}
                      </button>
                      {pair.black ? (
                        <button
                          type="button"
                          onClick={() => setViewIndex(pair.blackPly)}
                          className={`text-left py-1 px-2 rounded font-mono ${
                            currentHistoryPos === pair.blackPly
                              ? 'bg-[#81b64c] text-[#161512] font-bold'
                              : 'hover:bg-[#211f1c]'
                          }`}
                        >
                          {pair.black}
                        </button>
                      ) : (
                        <span />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {messages.length === 0 ? (
                  <p className="text-xs text-[#bababa] text-center py-10">
                    No messages in this room yet. Say hello!
                  </p>
                ) : (
                  messages.map((m, idx) => {
                    const isMine =
                      String(m.senderId?._id || m.senderId) === String(authUser?._id);
                    return (
                      <div
                        key={m._id || idx}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <span className="text-[10px] text-[#bababa] mb-0.5">
                          {isMine ? 'You' : m.senderId?.username || 'Opponent'}
                        </span>
                        <div
                          className={`px-3 py-1.5 rounded-xl text-xs max-w-[82%] break-words ${
                            isMine
                              ? 'bg-[#81b64c] text-[#161512] font-medium'
                              : 'bg-[#211f1c] border border-[#312e2b] text-white'
                          }`}
                        >
                          {m.message}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              <form onSubmit={handleSendChat} className="p-2.5 border-t border-[#312e2b] flex gap-2 bg-[#211f1c]">
                <input
                  type="text"
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Send a message..."
                  className="flex-1 px-3 py-2 rounded-lg bg-[#161512] border border-[#3d3a35] text-xs text-white focus:outline-none focus:border-[#81b64c]"
                />
                <button
                  type="submit"
                  disabled={sendingChat || !chatText.trim()}
                  className="px-3 py-2 rounded-lg bg-[#81b64c] disabled:opacity-50 text-[#161512] font-bold"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          )}

          {/* History Navigation + Action Controls */}
          <div className="p-3 border-t border-[#312e2b] bg-[#211f1c] space-y-2.5">
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                disabled={currentHistoryPos <= 0}
                onClick={() => setViewIndex(0)}
                className="py-2 rounded-lg bg-[#262421] disabled:opacity-40 hover:bg-[#312e2b] flex justify-center"
                aria-label="First position"
              >
                <ChevronsLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={currentHistoryPos <= 0}
                onClick={() => setViewIndex(Math.max(0, currentHistoryPos - 1))}
                className="py-2 rounded-lg bg-[#262421] disabled:opacity-40 hover:bg-[#312e2b] flex justify-center"
                aria-label="Previous move"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={currentHistoryPos >= history.length - 1}
                onClick={() => setViewIndex(currentHistoryPos + 1)}
                className="py-2 rounded-lg bg-[#262421] disabled:opacity-40 hover:bg-[#312e2b] flex justify-center"
                aria-label="Next move"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={currentHistoryPos >= history.length - 1}
                onClick={() => setViewIndex(null)}
                className="py-2 rounded-lg bg-[#262421] disabled:opacity-40 hover:bg-[#312e2b] flex justify-center"
                aria-label="Latest position"
              >
                <ChevronsRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={gameStatus.isGameOver || drawOfferedBy === 'me'}
                onClick={handleOfferDraw}
                className="py-2 rounded-lg bg-[#262421] hover:bg-[#312e2b] disabled:opacity-40 border border-[#3d3a35] text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Handshake className="w-3.5 h-3.5 text-[#81b64c]" /> Draw
              </button>
              <button
                type="button"
                disabled={gameStatus.isGameOver}
                onClick={() => setConfirmResign(true)}
                className="py-2 rounded-lg bg-[#262421] hover:bg-red-900/40 disabled:opacity-40 border border-[#3d3a35] text-xs font-semibold flex items-center justify-center gap-1.5 text-red-300"
              >
                <Flag className="w-3.5 h-3.5" /> Resign
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                className="py-2 rounded-lg bg-[#262421] hover:bg-[#312e2b] border border-[#3d3a35] text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Settings className="w-3.5 h-3.5" /> Theme
              </button>
            </div>
          </div>
        </aside>
      </main>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* Resign Confirmation */}
      {confirmResign && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#262421] border border-[#3d3a35] rounded-xl p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold mb-2">Resign this match?</h3>
            <p className="text-sm text-[#bababa] mb-5">
              Your opponent will be awarded the win and ratings will update.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResign(false)}
                className="px-4 py-2 rounded-md text-sm bg-[#211f1c] border border-[#3d3a35]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResign}
                className="px-4 py-2 rounded-md text-sm font-semibold bg-red-600 text-white"
              >
                Resign
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Result Dialog */}
      {gameStatus.isGameOver && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#262421] border border-[#3d3a35] rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-[#81b64c]/20 text-[#81b64c] flex items-center justify-center mx-auto mb-3">
              <Trophy className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-extrabold mb-1">
              {gameStatus.winner === 'draw'
                ? 'Draw!'
                : gameStatus.winner === activeColor
                ? 'Victory!'
                : 'Defeat'}
            </h2>
            <p className="text-xs uppercase font-bold tracking-wider text-[#bababa] mb-4">
              Ended by {gameResult?.resultType || gameStatus.status}
            </p>

            {gameResult?.ratings && (
              <div className="p-3 rounded-xl bg-[#211f1c] border border-[#312e2b] mb-5 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#bababa]">White Elo</span>
                  <span className="font-bold">
                    {gameResult.ratings.whiteRatingBefore} → {gameResult.ratings.whiteRatingAfter}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#bababa]">Black Elo</span>
                  <span className="font-bold">
                    {gameResult.ratings.blackRatingBefore} → {gameResult.ratings.blackRatingAfter}
                  </span>
                </div>
              </div>
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  clearMatchSession();
                  navigate('/game/matchmaking');
                }}
                className="flex-1 py-2.5 rounded-lg bg-[#81b64c] text-[#161512] font-bold text-sm"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={() => {
                  clearMatchSession();
                  navigate('/menu');
                }}
                className="flex-1 py-2.5 rounded-lg bg-[#211f1c] border border-[#3d3a35] text-sm font-semibold"
              >
                Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
