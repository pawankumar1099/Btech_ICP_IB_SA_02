import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  RefreshCw,
  RotateCcw,
  Settings,
  Trophy,
  Users,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import ChessBoard from '@/components/chess/ChessBoard';
import { ChessPieceSvg } from '@/components/chess/ChessPieces';
import SettingsModal from '@/components/SettingsModal';
import { useAuthStore } from '@/store/authStore';
import { useSettingStore } from '@/store/settingStore';
import {
  boardToFen,
  createInitialGameState,
  getCapturedPieces,
  getLegalMovesForSquare,
  makeChessMove,
} from '@/utils/chessLogic';
import { playChessSound } from '@/utils/sounds';

export default function LocalPlayPage() {
  const navigate = useNavigate();
  const authUser = useAuthStore((s) => s.authUser);
  const settings = useSettingStore((s) => s.settings);
  const soundEnabled = settings?.sound ?? true;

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
  const [autoFlip, setAutoFlip] = useState(false);
  const [manualOrientation, setManualOrientation] = useState('white');
  const [settingsOpen, setSettingsOpen] = useState(false);

  const orientation = autoFlip ? gameState.turn : manualOrientation;

  const resetBoard = () => {
    const fresh = createInitialGameState();
    setGameState(fresh);
    setHistory([{ ...fresh, lastMove: null, fen: boardToFen(fresh) }]);
    setViewIndex(null);
    setNotation([]);
    setSelectedSquare(null);
    setLegalMoves([]);
    setLastMove(null);
    setPendingPromotion(null);
    setGameStatus({ isGameOver: false, status: 'active', winner: null, inCheck: false });
  };

  const commitMove = (res) => {
    if (!res?.valid) return;
    const moveLast = {
      fromRow: res.moveMeta.fromRow,
      fromCol: res.moveMeta.fromCol,
      toRow: res.moveMeta.toRow,
      toCol: res.moveMeta.toCol,
      from: res.moveMeta.from,
      to: res.moveMeta.to,
    };
    setGameState(res.nextState);
    setHistory((prev) => [
      ...prev,
      { ...res.nextState, lastMove: moveLast, fen: boardToFen(res.nextState) },
    ]);
    setViewIndex(null);
    setNotation((prev) => [...prev, res.moveMeta.san]);
    setSelectedSquare(null);
    setLegalMoves([]);
    setLastMove(moveLast);
    setPendingPromotion(null);
    setGameStatus(res.status);

    if (res.status.isGameOver) playChessSound('gameEnd', soundEnabled);
    else if (res.status.inCheck) playChessSound('check', soundEnabled);
    else if (res.moveMeta.isCastle) playChessSound('castle', soundEnabled);
    else if (res.moveMeta.isCapture) playChessSound('capture', soundEnabled);
    else playChessSound('move', soundEnabled);
  };

  const handleSquareClick = (row, col) => {
    if (viewIndex !== null || gameStatus.isGameOver) return;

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
        commitMove(makeChessMove(gameState, selectedSquare.row, selectedSquare.col, row, col));
        return;
      }
    }

    const piece = gameState.board[row]?.[col];
    if (piece && piece.color === gameState.turn) {
      setSelectedSquare({ row, col });
      setLegalMoves(getLegalMovesForSquare(gameState, row, col));
    } else {
      setSelectedSquare(null);
      setLegalMoves([]);
    }
  };

  const handleDropPiece = (fromRow, fromCol, toRow, toCol) => {
    if (viewIndex !== null || gameStatus.isGameOver) return;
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
    commitMove(makeChessMove(gameState, fromRow, fromCol, toRow, toCol));
  };

  const displayedEntry = viewIndex !== null ? history[viewIndex] : null;
  const displayedState = displayedEntry || gameState;
  const displayedLastMove = displayedEntry ? displayedEntry.lastMove : lastMove;
  const currentHistoryPos = viewIndex !== null ? viewIndex : history.length - 1;

  const { capturedByWhite, capturedByBlack } = useMemo(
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
          <span className="text-xs px-2.5 py-1 rounded bg-[#262421] border border-[#312e2b] text-[#bababa] flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#81b64c]" /> Pass &amp; Play (Offline Local Board)
          </span>
        </div>

        <div className="grid lg:grid-cols-[minmax(0,560px)_1fr] gap-5 items-start">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#262421] border border-[#312e2b]">
              <span className="text-sm font-bold">Black</span>
              <div className="flex items-center gap-1">
                {capturedByBlack.map((p, idx) => (
                  <ChessPieceSvg key={idx} type={p.type} color={p.color} className="w-3.5 h-3.5" />
                ))}
                <span
                  className={`ml-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    gameState.turn === 'black' && !gameStatus.isGameOver
                      ? 'bg-[#81b64c] text-[#161512]'
                      : 'bg-[#211f1c] text-[#bababa]'
                  }`}
                >
                  {gameState.turn === 'black' && !gameStatus.isGameOver ? 'Turn' : 'Waiting'}
                </span>
              </div>
            </div>

            <ChessBoard
              gameState={displayedState}
              playerColor={orientation}
              selectedSquare={selectedSquare}
              legalMoves={legalMoves}
              lastMove={displayedLastMove}
              pendingPromotion={pendingPromotion}
              interactive={viewIndex === null && !gameStatus.isGameOver}
              onSquareClick={handleSquareClick}
              onDropPiece={handleDropPiece}
              onSelectPromotion={(p) =>
                pendingPromotion &&
                commitMove(
                  makeChessMove(
                    gameState,
                    pendingPromotion.fromRow,
                    pendingPromotion.fromCol,
                    pendingPromotion.toRow,
                    pendingPromotion.toCol,
                    p
                  )
                )
              }
              onCancelPromotion={() => setPendingPromotion(null)}
            />

            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#262421] border border-[#312e2b]">
              <span className="text-sm font-bold">White</span>
              <div className="flex items-center gap-1">
                {capturedByWhite.map((p, idx) => (
                  <ChessPieceSvg key={idx} type={p.type} color={p.color} className="w-3.5 h-3.5" />
                ))}
                <span
                  className={`ml-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    gameState.turn === 'white' && !gameStatus.isGameOver
                      ? 'bg-[#81b64c] text-[#161512]'
                      : 'bg-[#211f1c] text-[#bababa]'
                  }`}
                >
                  {gameState.turn === 'white' && !gameStatus.isGameOver ? 'Turn' : 'Waiting'}
                </span>
              </div>
            </div>
          </div>

          <aside className="bg-[#262421] border border-[#312e2b] rounded-2xl flex flex-col h-[520px] lg:h-[640px] overflow-hidden">
            <div className="p-4 border-b border-[#312e2b] bg-[#211f1c] flex items-center justify-between">
              <div>
                <h1 className="text-sm font-bold uppercase tracking-wider">Pass &amp; Play</h1>
                <p className="text-xs text-[#bababa]">Play both sides locally on one screen</p>
              </div>
              <button
                type="button"
                onClick={resetBoard}
                className="px-3 py-1.5 rounded bg-[#81b64c] text-[#161512] text-xs font-bold flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              {movePairs.length === 0 ? (
                <p className="text-xs text-[#bababa] text-center py-10">
                  Make White&apos;s opening move to begin!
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
                  onClick={() => setManualOrientation((o) => (o === 'white' ? 'black' : 'white'))}
                  className="py-2 rounded-lg bg-[#262421] hover:bg-[#312e2b] border border-[#3d3a35] text-xs font-semibold flex items-center justify-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#81b64c]" /> Flip
                </button>
                <button
                  type="button"
                  onClick={() => setAutoFlip((v) => !v)}
                  className={`py-2 rounded-lg border text-xs font-semibold ${
                    autoFlip
                      ? 'bg-[#81b64c]/20 border-[#81b64c] text-white'
                      : 'bg-[#262421] border-[#3d3a35] text-[#bababa]'
                  }`}
                >
                  Auto-Flip
                </button>
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="py-2 rounded-lg bg-[#262421] hover:bg-[#312e2b] border border-[#3d3a35] text-xs font-semibold flex items-center justify-center gap-1"
                >
                  <Settings className="w-3.5 h-3.5" /> Theme
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      {gameStatus.isGameOver && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#262421] border border-[#3d3a35] rounded-2xl p-6 max-w-sm w-full text-center">
            <Trophy className="w-8 h-8 text-[#81b64c] mx-auto mb-2" />
            <h2 className="text-2xl font-extrabold mb-1">
              {gameStatus.winner === 'draw'
                ? 'Draw!'
                : `${gameStatus.winner === 'white' ? 'White' : 'Black'} Wins!`}
            </h2>
            <p className="text-xs uppercase font-bold text-[#bababa] mb-5">{gameStatus.status}</p>
            <button
              type="button"
              onClick={resetBoard}
              className="w-full py-2.5 rounded-lg bg-[#81b64c] text-[#161512] font-bold text-sm"
            >
              Play Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
