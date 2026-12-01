import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bot,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Flag,
  Lightbulb,
  Loader2,
  RotateCcw,
  Settings,
  Trophy,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Navbar from '@/components/Navbar';
import ChessBoard from '@/components/chess/ChessBoard';
import { ChessPieceSvg } from '@/components/chess/ChessPieces';
import SettingsModal from '@/components/SettingsModal';
import { api } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { useSettingStore } from '@/store/settingStore';
import { useChessAi } from '@/hooks/useChessAi';
import { AI_LEVELS } from '@/utils/chessAi';
import {
  boardToFen,
  createInitialGameState,
  getCapturedPieces,
  getLegalMovesForSquare,
  makeChessMove,
} from '@/utils/chessLogic';
import { playChessSound } from '@/utils/sounds';

export default function PlayAIPage() {
  const navigate = useNavigate();
  const authUser = useAuthStore((s) => s.authUser);
  const checkAuth = useAuthStore((s) => s.checkAuth);
  const settings = useSettingStore((s) => s.settings);
  const soundEnabled = settings?.sound ?? true;

  const { thinking, computeMove, cancelAll } = useChessAi();

  const [level, setLevel] = useState(3);
  const [chosenSide, setChosenSide] = useState('white'); // white | black | random
  const [playerColor, setPlayerColor] = useState('white');
  const [gameState, setGameState] = useState(() => createInitialGameState());
  const [history, setHistory] = useState(() => [
    { ...createInitialGameState(), lastMove: null, fen: boardToFen(createInitialGameState()) },
  ]);
  const [viewIndex, setViewIndex] = useState(null);
  const [notation, setNotation] = useState([]);
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [lastMove, setLastMove] = useState(null);
  const [pendingPromotion, setPendingPromotion] = useState(null);
  const [gameStatus, setGameStatus] = useState({
    isGameOver: false,
    status: 'active',
    winner: null,
    inCheck: false,
  });
  const [hintMove, setHintMove] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const roomIdRef = useRef(`ai_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const savedRef = useRef(false);

  const aiColor = playerColor === 'white' ? 'black' : 'white';
  const activeLevelInfo = AI_LEVELS.find((l) => l.level === level) || AI_LEVELS[2];

  const persistAiResult = useCallback(
    async ({ winner, resultType, finalBoard, finalTurn, finalHistory, finalNotation }) => {
      if (!authUser?._id || savedRef.current) return;
      savedRef.current = true;
      const outcome = winner === 'draw' ? 'draw' : winner === playerColor ? 'win' : 'loss';

      try {
        await api.post('/users/game/save-ai', {
          playerColor,
          aiLevel: level,
          outcome,
          board: finalBoard,
          turn: finalTurn,
          moves: finalHistory.map((h) => h.fen),
          roomId: roomIdRef.current,
          notation: finalNotation,
          resultType,
        });
        checkAuth();
      } catch {
        // Non-fatal if offline
      }
    },
    [authUser?._id, checkAuth, level, playerColor]
  );

  const startNewGame = useCallback(
    (overrideSide = chosenSide) => {
      cancelAll();
      const resolvedColor =
        overrideSide === 'random' ? (Math.random() < 0.5 ? 'white' : 'black') : overrideSide;
      const fresh = createInitialGameState();

      roomIdRef.current = `ai_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      savedRef.current = false;

      setPlayerColor(resolvedColor);
      setGameState(fresh);
      setHistory([{ ...fresh, lastMove: null, fen: boardToFen(fresh) }]);
      setViewIndex(null);
      setNotation([]);
      setSelectedSquare(null);
      setLegalMoves([]);
      setLastMove(null);
      setPendingPromotion(null);
      setHintMove(null);
      setGameStatus({ isGameOver: false, status: 'active', winner: null, inCheck: false });
    },
    [cancelAll, chosenSide]
  );

  const applyMoveResult = useCallback(
    (res) => {
      if (!res?.valid) return;

      const moveLast = {
        fromRow: res.moveMeta.fromRow,
        fromCol: res.moveMeta.fromCol,
        toRow: res.moveMeta.toRow,
        toCol: res.moveMeta.toCol,
        from: res.moveMeta.from,
        to: res.moveMeta.to,
      };

      const nextHistory = [
        ...history,
        { ...res.nextState, lastMove: moveLast, fen: boardToFen(res.nextState) },
      ];
      const nextNotation = [...notation, res.moveMeta.san];

      setGameState(res.nextState);
      setHistory(nextHistory);
      setViewIndex(null);
      setNotation(nextNotation);
      setSelectedSquare(null);
      setLegalMoves([]);
      setLastMove(moveLast);
      setPendingPromotion(null);
      setHintMove(null);
      setGameStatus(res.status);

      if (res.status.isGameOver) playChessSound('gameEnd', soundEnabled);
      else if (res.status.inCheck) playChessSound('check', soundEnabled);
      else if (res.moveMeta.isCastle) playChessSound('castle', soundEnabled);
      else if (res.moveMeta.isCapture) playChessSound('capture', soundEnabled);
      else playChessSound('move', soundEnabled);

      if (res.status.isGameOver) {
        persistAiResult({
          winner: res.status.winner,
          resultType: res.status.status === 'checkmate' ? 'checkmate' : 'draw',
          finalBoard: res.nextState.board,
          finalTurn: res.nextState.turn,
          finalHistory: nextHistory,
          finalNotation: nextNotation,
        });
      }
    },
    [history, notation, persistAiResult, soundEnabled]
  );

  // Trigger AI move automatically whenever it's AI's turn
  useEffect(() => {
    if (gameStatus.isGameOver || gameState.turn !== aiColor) return undefined;

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const aiResult = await computeMove(gameState, level);
        if (cancelled || !aiResult?.move) return;
        const { fromRow, fromCol, toRow, toCol, promotion } = aiResult.move;
        const moveRes = makeChessMove(gameState, fromRow, fromCol, toRow, toCol, promotion);
        if (moveRes.valid) {
          applyMoveResult(moveRes);
        }
      } catch {
        // Cancelled on new game or unmount
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [aiColor, applyMoveResult, computeMove, gameState, gameStatus.isGameOver, level]);

  const handleSquareClick = (row, col) => {
    if (viewIndex !== null || gameStatus.isGameOver || gameState.turn !== playerColor || thinking) {
      return;
    }

    if (selectedSquare) {
      const target = legalMoves.find((m) => m.toRow === row && m.toCol === col);
      if (target) {
        if (target.isPromotion) {
          setPendingPromotion({
            fromRow: selectedSquare.row,
            fromCol: selectedSquare.col,
            toRow: row,
            toCol: col,
          });
          setSelectedSquare(null);
          setLegalMoves([]);
          return;
        }
        const res = makeChessMove(gameState, selectedSquare.row, selectedSquare.col, row, col);
        applyMoveResult(res);
        return;
      }
    }

    const piece = gameState.board[row]?.[col];
    if (piece && piece.color === playerColor) {
      setSelectedSquare({ row, col });
      setLegalMoves(getLegalMovesForSquare(gameState, row, col));
    } else {
      setSelectedSquare(null);
      setLegalMoves([]);
    }
  };

  const handleDropPiece = (fromRow, fromCol, toRow, toCol) => {
    if (viewIndex !== null || gameStatus.isGameOver || gameState.turn !== playerColor || thinking) {
      return;
    }
    const legal = getLegalMovesForSquare(gameState, fromRow, fromCol);
    const target = legal.find((m) => m.toRow === toRow && m.toCol === toCol);
    if (!target) {
      setSelectedSquare(null);
      setLegalMoves([]);
      return;
    }
    if (target.isPromotion) {
      setPendingPromotion({ fromRow, fromCol, toRow, toCol });
      setSelectedSquare(null);
      setLegalMoves([]);
      return;
    }
    const res = makeChessMove(gameState, fromRow, fromCol, toRow, toCol);
    applyMoveResult(res);
  };

  const handleSelectPromotion = (promoType) => {
    if (!pendingPromotion) return;
    const res = makeChessMove(
      gameState,
      pendingPromotion.fromRow,
      pendingPromotion.fromCol,
      pendingPromotion.toRow,
      pendingPromotion.toCol,
      promoType
    );
    applyMoveResult(res);
  };

  const handleHint = async () => {
    if (gameStatus.isGameOver || gameState.turn !== playerColor || thinking) return;
    try {
      const suggestion = await computeMove(gameState, 5);
      if (suggestion?.move) {
        const { fromRow, fromCol, toRow, toCol } = suggestion.move;
        setHintMove({ fromRow, fromCol, toRow, toCol });
        setSelectedSquare({ row: fromRow, col: fromCol });
        setLegalMoves(getLegalMovesForSquare(gameState, fromRow, fromCol));
        toast.success('Best move highlighted on the board');
      }
    } catch {
      // ignore
    }
  };

  const handleResign = () => {
    if (gameStatus.isGameOver) return;
    cancelAll();
    const winner = aiColor;
    setGameStatus({ isGameOver: true, status: 'resign', winner, inCheck: false });
    playChessSound('gameEnd', soundEnabled);
    persistAiResult({
      winner,
      resultType: 'resign',
      finalBoard: gameState.board,
      finalTurn: gameState.turn,
      finalHistory: history,
      finalNotation: notation,
    });
  };

  const displayedEntry = viewIndex !== null ? history[viewIndex] : null;
  const displayedState = displayedEntry || gameState;
  const displayedLastMove = hintMove || (displayedEntry ? displayedEntry.lastMove : lastMove);
  const currentHistoryPos = viewIndex !== null ? viewIndex : history.length - 1;

  const { capturedByWhite, capturedByBlack, advantage } = useMemo(
    () => getCapturedPieces(displayedState.board),
    [displayedState.board]
  );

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

  const topCaptured = aiColor === 'white' ? capturedByWhite : capturedByBlack;
  const bottomCaptured = playerColor === 'white' ? capturedByWhite : capturedByBlack;

  return (
    <div className="min-h-screen flex flex-col bg-[#161512]">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-3 sm:px-4 py-4 space-y-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate(authUser ? '/menu' : '/')}
            className="inline-flex items-center gap-1.5 text-xs text-[#bababa] hover:text-white"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <span className="text-xs px-2.5 py-1 rounded bg-[#262421] border border-[#312e2b] text-[#bababa]">
            Unrated Solo Mode · Play vs AI
          </span>
        </div>

        <div className="grid lg:grid-cols-[minmax(0,560px)_1fr] gap-5 items-start">
          {/* Left Column: AI Player + Board + User */}
          <div className="space-y-2.5">
            {/* AI Opponent Header */}
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#262421] border border-[#312e2b]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#211f1c] border border-[#3d3a35] flex items-center justify-center text-[#81b64c]">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold flex items-center gap-2">
                    ChessNerds AI · Lv {level} ({activeLevelInfo.name})
                    {thinking && (
                      <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-[#81b64c]/20 text-[#81b64c] font-bold">
                        <Loader2 className="w-3 h-3 animate-spin" /> Thinking...
                      </span>
                    )}
                  </p>
                  <div className="flex items-center gap-0.5 h-4">
                    {topCaptured.map((p, idx) => (
                      <ChessPieceSvg key={idx} type={p.type} color={p.color} className="w-3.5 h-3.5" />
                    ))}
                    {aiColor === 'white' && advantage > 0 && (
                      <span className="text-[10px] text-[#81b64c] font-bold ml-1">+{advantage}</span>
                    )}
                    {aiColor === 'black' && advantage < 0 && (
                      <span className="text-[10px] text-[#81b64c] font-bold ml-1">
                        +{Math.abs(advantage)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <span className="text-xs font-mono text-[#bababa]">{activeLevelInfo.eloLabel}</span>
            </div>

            <ChessBoard
              gameState={displayedState}
              playerColor={playerColor}
              selectedSquare={selectedSquare}
              legalMoves={legalMoves}
              lastMove={displayedLastMove}
              pendingPromotion={pendingPromotion}
              interactive={viewIndex === null && !gameStatus.isGameOver && !thinking}
              onSquareClick={handleSquareClick}
              onDropPiece={handleDropPiece}
              onSelectPromotion={handleSelectPromotion}
              onCancelPromotion={() => setPendingPromotion(null)}
            />

            {/* Human Player Footer */}
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#262421] border border-[#312e2b]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#81b64c]/20 border border-[#81b64c] flex items-center justify-center font-bold text-xs">
                  {(authUser?.username || 'YOU').slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-bold">{authUser?.username || 'Solo Player'}</p>
                  <div className="flex items-center gap-0.5 h-4">
                    {bottomCaptured.map((p, idx) => (
                      <ChessPieceSvg key={idx} type={p.type} color={p.color} className="w-3.5 h-3.5" />
                    ))}
                    {playerColor === 'white' && advantage > 0 && (
                      <span className="text-[10px] text-[#81b64c] font-bold ml-1">+{advantage}</span>
                    )}
                    {playerColor === 'black' && advantage < 0 && (
                      <span className="text-[10px] text-[#81b64c] font-bold ml-1">
                        +{Math.abs(advantage)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded text-xs font-bold uppercase ${
                  gameState.turn === playerColor && !gameStatus.isGameOver
                    ? 'bg-[#81b64c] text-[#161512]'
                    : 'bg-[#211f1c] text-[#bababa]'
                }`}
              >
                {gameState.turn === playerColor && !gameStatus.isGameOver ? 'Your Turn' : playerColor}
              </span>
            </div>
          </div>

          {/* Right Sidebar: AI Settings + Move List + Controls */}
          <aside className="bg-[#262421] border border-[#312e2b] rounded-2xl flex flex-col h-[560px] lg:h-[650px] overflow-hidden">
            {/* AI Config Header */}
            <div className="p-4 border-b border-[#312e2b] bg-[#211f1c] space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#bababa] mb-1.5">
                  <span>AI Strength (Level {level})</span>
                  <span className="text-[#81b64c]">
                    {activeLevelInfo.name} ({activeLevelInfo.eloLabel})
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={6}
                  value={level}
                  onChange={(e) => setLevel(Number(e.target.value))}
                  className="w-full accent-[#81b64c] cursor-pointer"
                />
              </div>

              <div className="flex items-center gap-2">
                <div className="grid grid-cols-3 gap-1 flex-1">
                  {['white', 'black', 'random'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setChosenSide(c);
                        startNewGame(c);
                      }}
                      className={`py-1.5 rounded text-xs font-bold capitalize border transition ${
                        chosenSide === c
                          ? 'bg-[#81b64c]/20 border-[#81b64c] text-white'
                          : 'bg-[#262421] border-[#312e2b] text-[#bababa] hover:text-white'
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => startNewGame(chosenSide)}
                  className="px-3 py-1.5 rounded bg-[#81b64c] hover:bg-[#95c95e] text-[#161512] text-xs font-bold flex items-center gap-1"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> New
                </button>
              </div>
            </div>

            {/* Moves List */}
            <div className="flex-1 overflow-y-auto p-3">
              {movePairs.length === 0 ? (
                <p className="text-xs text-[#bababa] text-center py-10">
                  Play against the Web Worker AI — no friend or matchmaking queue required.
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

            {/* History & Controls */}
            <div className="p-3 border-t border-[#312e2b] bg-[#211f1c] space-y-2.5">
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  disabled={currentHistoryPos <= 0}
                  onClick={() => setViewIndex(0)}
                  className="py-2 rounded-lg bg-[#262421] disabled:opacity-40 hover:bg-[#312e2b] flex justify-center"
                >
                  <ChevronsLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={currentHistoryPos <= 0}
                  onClick={() => setViewIndex(Math.max(0, currentHistoryPos - 1))}
                  className="py-2 rounded-lg bg-[#262421] disabled:opacity-40 hover:bg-[#312e2b] flex justify-center"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={currentHistoryPos >= history.length - 1}
                  onClick={() => setViewIndex(currentHistoryPos + 1)}
                  className="py-2 rounded-lg bg-[#262421] disabled:opacity-40 hover:bg-[#312e2b] flex justify-center"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={currentHistoryPos >= history.length - 1}
                  onClick={() => setViewIndex(null)}
                  className="py-2 rounded-lg bg-[#262421] disabled:opacity-40 hover:bg-[#312e2b] flex justify-center"
                >
                  <ChevronsRight className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={gameStatus.isGameOver || gameState.turn !== playerColor || thinking}
                  onClick={handleHint}
                  className="py-2 rounded-lg bg-[#262421] hover:bg-[#312e2b] disabled:opacity-40 border border-[#3d3a35] text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-[#81b64c]" /> Hint
                </button>
                <button
                  type="button"
                  disabled={gameStatus.isGameOver}
                  onClick={handleResign}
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
        </div>
      </main>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {/* Game Over Modal */}
      {gameStatus.isGameOver && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#262421] border border-[#3d3a35] rounded-2xl p-6 max-w-sm w-full text-center shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-[#81b64c]/20 text-[#81b64c] flex items-center justify-center mx-auto mb-3">
              <Trophy className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-extrabold mb-1">
              {gameStatus.winner === 'draw'
                ? 'Draw!'
                : gameStatus.winner === playerColor
                ? 'You Beat the AI!'
                : 'AI Wins!'}
            </h2>
            <p className="text-xs uppercase font-bold tracking-wider text-[#bababa] mb-5">
              {gameStatus.status} · Unrated vs AI (Level {level})
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => startNewGame(chosenSide)}
                className="flex-1 py-2.5 rounded-lg bg-[#81b64c] text-[#161512] font-bold text-sm"
              >
                Play Again
              </button>
              <button
                type="button"
                onClick={() => navigate(authUser ? '/menu' : '/')}
                className="flex-1 py-2.5 rounded-lg bg-[#211f1c] border border-[#3d3a35] text-sm font-semibold"
              >
                Back
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
